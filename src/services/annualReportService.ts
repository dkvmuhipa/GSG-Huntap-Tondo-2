import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getTransparentPNG } from '../lib/cloudinary';
import { generateVerificationQRDataURL, getDocumentVerificationUrl } from '../lib/qrcode';
import { terbilang } from './contractService';
import { getLocalDateISO } from '../lib/dateUtils';
import { displayCategory } from '../lib/financeUtils';
import { buildPdfFilename, applyPdfMetadata } from '../lib/filenameUtils';

export interface AnnualReportOptions {
  year: string;
  transactions: any[];
  bookings: any[];
  config: any;
  adminProfile?: any;
}

export async function buildAnnualReportDoc({
  year,
  transactions,
  bookings,
  config,
  adminProfile
}: AnnualReportOptions): Promise<{ doc: jsPDF; filename: string }> {
  const bendaharaSig = config?.reportBendaharaSignature ? await getTransparentPNG(config.reportBendaharaSignature) : null;
  const financeSig = config?.reportFinanceSignature ? await getTransparentPNG(config.reportFinanceSignature) : null;
  const stampImg = config?.reportStamp ? await getTransparentPNG(config.reportStamp) : null;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.width;   // 210mm
  const pageHeight = doc.internal.pageSize.height; // 297mm
  const margin = 14;
  const contentWidth = pageWidth - (margin * 2);

  const primaryBlue: [number, number, number] = [30, 64, 175];   // Brand Navy Blue
  const slateDark: [number, number, number] = [15, 23, 42];      // Slate 900
  const slateMuted: [number, number, number] = [71, 85, 105];    // Slate 600
  const emeraldGreen: [number, number, number] = [5, 150, 105];  // Emerald 600
  const roseRed: [number, number, number] = [220, 38, 38];       // Rose 600
  const bgCardLight: [number, number, number] = [248, 250, 252]; // Slate 50
  const borderLight: [number, number, number] = [226, 232, 240]; // Slate 200

  // --- DATA CALCULATIONS ---
  const VALID_EVENT_STATUSES = ['approved', 'dp_paid', 'confirmed', 'completed'];
  const yearTxs = transactions.filter(t => t.date && t.date.startsWith(year));
  const yearBookings = bookings.filter(b =>
    !b.isBlackout &&
    b.startDate &&
    b.startDate.startsWith(year) &&
    VALID_EVENT_STATUSES.includes(b.status)
  );

  // Initial balance before 1st January of `year`
  const initialBalance = transactions
    .filter(t => t.date && t.date < `${year}-01-01`)
    .reduce((acc, curr) => {
      if (curr.type === 'income') return acc + (Number(curr.amount) || 0);
      if (curr.type === 'expense') return acc - Math.abs(Number(curr.amount) || 0);
      return acc;
    }, 0);

  const totalIncome = yearTxs
    .filter(t => t.type === 'income')
    .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const totalExpense = yearTxs
    .filter(t => t.type === 'expense')
    .reduce((acc, curr) => acc + Math.abs(Number(curr.amount) || 0), 0);

  const netCashflow = totalIncome - totalExpense;
  const endingBalance = initialBalance + netCashflow;

  const devFundRate = config?.devFundRate ?? 0.2;
  const totalDevFundGrowth = yearTxs.reduce((acc, curr) => acc + (Number(curr.devFund) || 0), 0);

  // Accumulation up to end of selected closing year so balance always reconciles
  const txsUpToYearEnd = transactions.filter(t => t.date && t.date <= `${year}-12-31`);
  const allTimeDevFund = txsUpToYearEnd.reduce((acc, curr) => acc + (Number(curr.devFund) || 0), 0);
  const allTimeOps = txsUpToYearEnd.reduce((acc, curr) => acc + (Number(curr.ops) || 0), 0);
  const pocketSum = allTimeDevFund + allTimeOps;

  // 12 Months Breakdown
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  let cumulativeMonthlyBalance = initialBalance;
  let busiestMonthName = '-';
  let maxMonthEvents = -1;

  const monthlyBreakdown = monthNames.map((mName, idx) => {
    const monthIndexStr = String(idx + 1).padStart(2, '0');
    const monthKey = `${year}-${monthIndexStr}`;

    const mEvents = yearBookings.filter(b => b.startDate.startsWith(monthKey)).length;
    const mIncome = yearTxs
      .filter(t => t.date.startsWith(monthKey) && t.type === 'income')
      .reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
    const mRentIncomeCount = yearTxs.filter(
      t => t.date.startsWith(monthKey) && t.type === 'income' && (t.category === 'sewa' || /sewa/i.test(String(t.source || '')))
    ).length;
    const mExpense = yearTxs
      .filter(t => t.date.startsWith(monthKey) && t.type === 'expense')
      .reduce((acc, c) => acc + Math.abs(Number(c.amount) || 0), 0);
    const mNet = mIncome - mExpense;
    cumulativeMonthlyBalance += mNet;

    if (mEvents > maxMonthEvents && mEvents > 0) {
      maxMonthEvents = mEvents;
      busiestMonthName = `${mName} (${mEvents} Acara)`;
    }

    return {
      monthNumber: idx + 1,
      monthName: mName,
      eventsCount: mEvents,
      hasUnlinkedRentIncome: mEvents === 0 && mRentIncomeCount > 0,
      income: mIncome,
      expense: mExpense,
      net: mNet,
      balance: cumulativeMonthlyBalance
    };
  });

  const unlinkedRentMonthsCount = monthlyBreakdown.filter(m => m.hasUnlinkedRentIncome).length;

  if (maxMonthEvents <= 0 && yearBookings.length > 0) {
    busiestMonthName = `${yearBookings.length} Total Acara`;
  }

  // Expense Categories — single source of truth via displayCategory() + real transaction notes
  const categoryGroups: Record<string, { label: string; total: number; count: number; items: string[] }> = {};
  yearTxs.filter(t => t.type === 'expense').forEach(t => {
    const label = displayCategory(t.category || 'umum');
    if (!categoryGroups[label]) {
      categoryGroups[label] = { label, total: 0, count: 0, items: [] };
    }
    categoryGroups[label].total += Math.abs(Number(t.amount) || 0);
    categoryGroups[label].count += 1;
    const itemName = String(t.source || t.note || '').trim();
    if (itemName && !categoryGroups[label].items.some(existing => existing.toLowerCase() === itemName.toLowerCase())) {
      categoryGroups[label].items.push(itemName);
    }
  });

  const sortedCategories = Object.values(categoryGroups).sort((a, b) => b.total - a.total);

  const generationDate = new Date().toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // ==========================================
  // PAGE 1: EXECUTIVE DASHBOARD & 12-MONTH TABLE
  // ==========================================

  // --- HEADER BANNER ---
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.rect(0, 0, pageWidth, 45, 'F');

  // Decorative Accent Bar
  doc.setFillColor(245, 158, 11); // Amber gold accent
  doc.rect(0, 44, pageWidth, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('LAPORAN TUTUP BUKU TAHUNAN', margin, 15);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(226, 232, 240);
  doc.text('GEDUNG SERBAGUNA HUNTAP TONDO 2', margin, 22);
  
  doc.setFontSize(8.2);
  doc.setTextColor(254, 240, 138); // Yellow 200
  doc.setFont('helvetica', 'bold');
  doc.text(`TAHUN ANGGARAN: ${year} (1 JANUARI - 31 DESEMBER ${year})`, margin, 30);

  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(226, 232, 240);
  doc.text('Kota Palu, Sulawesi Tengah | Dokumen Resmi Terverifikasi Sistem', margin, 37);

  // Right Header Metadata (clearly separated from left column)
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'bold');
  doc.text('INFORMASI TUTUP BUKU', pageWidth - margin, 15, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(226, 232, 240);
  doc.text(`Diterbitkan: ${generationDate}`, pageWidth - margin, 21.5, { align: 'right' });
  
  const authorName = config?.reportAuthorName || 
                    (adminProfile?.displayName ? `${adminProfile.displayName}` : null) || 
                    'Pengurus & Bendahara GSG';
  doc.text(`Disusun Oleh: ${authorName}`, pageWidth - margin, 27.5, { align: 'right' });
  doc.text(`Ref: TB-${year}-${new Date().getTime().toString().slice(-6)}`, pageWidth - margin, 33.5, { align: 'right' });

  // --- SECTION 1: VISUAL MATH EQUATION (3 MAIN CARDS: MASUK - KELUAR = SISA) ---
  const startCardY = 51;
  const opGap = 7; // room for "−" and "=" operators between cards
  const cardWidth = (contentWidth - (2 * opGap)) / 3; // 3 equal cards (~56mm each)
  const cardHeight = 22;

  const kpis = [
    {
      title: 'UANG MASUK',
      value: `Rp ${Math.round(totalIncome).toLocaleString('id-ID')}`,
      subtitle: `${yearBookings.length} acara sewa & donasi`,
      color: emeraldGreen
    },
    {
      title: 'UANG KELUAR',
      value: `Rp ${Math.round(totalExpense).toLocaleString('id-ID')}`,
      subtitle: 'Listrik, air, kebersihan, servis',
      color: roseRed
    },
    {
      title: netCashflow >= 0 ? 'SISA UANG' : 'KEKURANGAN UANG',
      value: `Rp ${Math.round(netCashflow).toLocaleString('id-ID')}`,
      subtitle: 'Masuk dikurangi keluar',
      color: netCashflow >= 0 ? primaryBlue : roseRed
    }
  ];

  kpis.forEach((kpi, idx) => {
    const cx = margin + (idx * (cardWidth + opGap));
    doc.setFillColor(bgCardLight[0], bgCardLight[1], bgCardLight[2]);
    doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, startCardY, cardWidth, cardHeight, 2, 2, 'FD');

    // Accent top strip
    doc.setFillColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.roundedRect(cx, startCardY, cardWidth, 1.8, 1, 1, 'F');

    // Title
    doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
    doc.setFontSize(6.6);
    doc.setFont('helvetica', 'bold');
    doc.text(kpi.title, cx + 3.5, startCardY + 6.5, { maxWidth: cardWidth - 7 });

    // Value
    doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(kpi.value, cx + 3.5, startCardY + 13.8, { maxWidth: cardWidth - 7 });

    // Subtitle
    doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
    doc.setFontSize(6.0);
    doc.setFont('helvetica', 'normal');
    doc.text(kpi.subtitle, cx + 3.5, startCardY + 18.8, { maxWidth: cardWidth - 7 });

    // Visual operator (ASCII '-' and '=' for reliable jsPDF Helvetica rendering)
    if (idx < 2) {
      const opX = cx + cardWidth + (opGap / 2);
      doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(idx === 0 ? '-' : '=', opX, startCardY + 13.5, { align: 'center' });
    }
  });

  // --- SECTION 2: CONNECTED 2-COLOR PROPORTIONAL BAR (1 UANG = 2 KANTONG) ---
  const stripY = startCardY + cardHeight + 3.5;
  const canDrawPocketBar = pocketSum > 0 && allTimeDevFund >= 0 && allTimeOps >= 0;
  const devSharePct = canDrawPocketBar ? Math.round((allTimeDevFund / pocketSum) * 100) : 0;
  const opsSharePct = canDrawPocketBar ? 100 - devSharePct : 0;
  const stripH = canDrawPocketBar ? 26 : 19.5;

  doc.setFillColor(239, 246, 255); // Blue-50
  doc.setDrawColor(191, 219, 254); // Blue-200
  doc.roundedRect(margin, stripY, contentWidth, stripH, 2, 2, 'FD');

  // Top line: explain clearly that both pockets sit inside the SAME total cash
  doc.setFontSize(6.8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  const pocketHeader = initialBalance !== 0
    ? `Uang Awal Rp ${Math.round(initialBalance).toLocaleString('id-ID')} + hasil ${year} = Total Uang Sekarang Rp ${Math.round(endingBalance).toLocaleString('id-ID')} (dibagi 2 kantong):`
    : endingBalance >= 0
      ? `Isi dari Sisa Uang Rp ${Math.round(endingBalance).toLocaleString('id-ID')} di atas (1 uang dibagi 2 kantong, bukan tambahan):`
      : `Kekurangan Uang Rp ${Math.round(endingBalance).toLocaleString('id-ID')} di atas terdiri dari 2 kantong:`;
  doc.text(pocketHeader, margin + 3.5, stripY + 5.0, { maxWidth: contentWidth - 7 });

  let cursorY = stripY + 8.0;
  if (canDrawPocketBar) {
    const barX = margin + 3.5;
    const barW = contentWidth - 7;
    const barH = 3.6;
    const devW = Math.max(0, Math.min(barW, (allTimeDevFund / pocketSum) * barW));

    doc.setFillColor(147, 197, 253); // Blue-300 (Uang Operasional)
    doc.rect(barX, cursorY, barW, barH, 'F');
    if (devW > 0) {
      doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]); // Blue-800 (Tabungan Gedung)
      doc.rect(barX, cursorY, devW, barH, 'F');
    }
    cursorY += 8.0;

    // Color-keyed pocket legend (left: Tabungan, right: Operasional)
    doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.rect(barX, cursorY - 2.3, 2.5, 2.5, 'F');
    doc.setFontSize(7.1);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
    doc.text(`Tabungan Gedung (disimpan, ${devSharePct}%): Rp ${Math.round(allTimeDevFund).toLocaleString('id-ID')}`, barX + 3.8, cursorY);

    doc.setFillColor(147, 197, 253);
    doc.rect(barX + 86, cursorY - 2.3, 2.5, 2.5, 'F');
    doc.text(`Uang Operasional (dipakai, ${opsSharePct}%): Rp ${Math.round(allTimeOps).toLocaleString('id-ID')}`, barX + 89.8, cursorY);
    cursorY += 5.4;
  } else {
    doc.setFontSize(7.3);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(allTimeOps < 0 || allTimeDevFund < 0 ? roseRed[0] : slateDark[0], allTimeOps < 0 || allTimeDevFund < 0 ? roseRed[1] : slateDark[1], allTimeOps < 0 || allTimeDevFund < 0 ? roseRed[2] : slateDark[2]);
    doc.text(
      `Tabungan Gedung (disimpan): Rp ${Math.round(allTimeDevFund).toLocaleString('id-ID')}   |   Uang Operasional (dipakai): Rp ${Math.round(allTimeOps).toLocaleString('id-ID')}`,
      margin + 3.5,
      stripY + 10.6
    );
    cursorY = stripY + 15.8;
  }

  // Bottom line: concise building utilization summary
  doc.setFontSize(6.3);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  const avgMonthlyIncome = Math.round(totalIncome / 12);
  const highlightText = `Ringkasan ${year}:  ${yearBookings.length} Acara (data booking)   |   Bulan Teramai: ${busiestMonthName}   |   Rata-rata Masuk: Rp ${avgMonthlyIncome.toLocaleString('id-ID')}/bln   |   Uang Awal: Rp ${Math.round(initialBalance).toLocaleString('id-ID')}`;
  doc.text(highlightText, margin + 3.5, cursorY);

  // --- SECTION 3: 12-MONTH RECAPITULATION TABLE ---
  const tableTitleY = stripY + stripH + 6.5;
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.text('I. CATATAN UANG MASUK & KELUAR PER BULAN', margin, tableTitleY);

  const tableBody = monthlyBreakdown.map(item => [
    item.monthNumber,
    item.monthName,
    item.eventsCount > 0 ? `${item.eventsCount} Acara` : (item.hasUnlinkedRentIncome ? 'Manual*' : '-'),
    `Rp ${Math.round(item.income).toLocaleString('id-ID')}`,
    `Rp ${Math.round(item.expense).toLocaleString('id-ID')}`,
    {
      content: `Rp ${Math.round(item.net).toLocaleString('id-ID')}`,
      styles: {
        textColor: item.net > 0 ? emeraldGreen : item.net < 0 ? roseRed : slateMuted,
        fontStyle: 'bold'
      }
    },
    `Rp ${Math.round(item.balance).toLocaleString('id-ID')}`
  ]);

  // Total Summary Row (colSpan: 2 prevents vertical wrapping of "TOTAL")
  tableBody.push([
    { content: `TOTAL ${year}`, colSpan: 2, styles: { fontStyle: 'bold', halign: 'left', fillColor: [30, 64, 175], textColor: [255, 255, 255] } },
    { content: `${yearBookings.length} Acara`, styles: { fontStyle: 'bold', halign: 'center', fillColor: [30, 64, 175], textColor: [255, 255, 255] } },
    { content: `Rp ${Math.round(totalIncome).toLocaleString('id-ID')}`, styles: { fontStyle: 'bold', halign: 'right', fillColor: [30, 64, 175], textColor: [255, 255, 255] } },
    { content: `Rp ${Math.round(totalExpense).toLocaleString('id-ID')}`, styles: { fontStyle: 'bold', halign: 'right', fillColor: [30, 64, 175], textColor: [255, 255, 255] } },
    { content: `Rp ${Math.round(netCashflow).toLocaleString('id-ID')}`, styles: { fontStyle: 'bold', halign: 'right', fillColor: [30, 64, 175], textColor: [255, 255, 255] } },
    { content: `Rp ${Math.round(endingBalance).toLocaleString('id-ID')}`, styles: { fontStyle: 'bold', halign: 'right', fillColor: [30, 64, 175], textColor: [255, 255, 255] } }
  ] as any);

  autoTable(doc, {
    startY: tableTitleY + 4,
    margin: { left: margin, right: margin },
    head: [['No', 'Bulan', 'Jumlah Acara', 'Uang Masuk (Rp)', 'Uang Keluar (Rp)', 'Selisih', 'Total Sisa Uang']],
    body: tableBody as any,
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: 255,
      fontSize: 7.8,
      halign: 'center',
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [250, 251, 253]
    },
    styles: {
      fontSize: 7.6,
      cellPadding: 2.7,
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 25, fontStyle: 'bold' },
      2: { cellWidth: 21, halign: 'center' },
      3: { cellWidth: 31, halign: 'right' },
      4: { cellWidth: 31, halign: 'right' },
      5: { cellWidth: 32, halign: 'right' },
      6: { cellWidth: 31, halign: 'right', fontStyle: 'bold' }
    },
    theme: 'grid'
  });

  if (unlinkedRentMonthsCount > 0) {
    const noteY = (doc as any).lastAutoTable.finalY + 5;
    doc.setFontSize(6.6);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
    doc.text(
      `* Manual: ada uang masuk sewa yang dicatat langsung di buku kas (bukan dari data booking / atau acara berlangsung di bulan berbeda).`,
      margin,
      noteY,
      { maxWidth: contentWidth }
    );
  }

  // Footer on Page 1
  doc.setFontSize(7);
  doc.setTextColor(150);
  doc.text('Laporan Pertanggungjawaban Tahunan Pengurus GSG Huntap Tondo 2 - Halaman 1 dari 2', margin, pageHeight - 8);
  doc.text(`Waktu Cetak: ${generationDate}`, pageWidth - margin, pageHeight - 8, { align: 'right' });

  // ==========================================
  // PAGE 2: EXPENSE ANALYSIS, SIGNATURES & QR
  // ==========================================
  doc.addPage();

  // Minimal Page 2 Header
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.rect(0, 0, pageWidth, 20, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`LAPORAN PERTANGGUNGJAWABAN TUTUP BUKU TAHUN ${year} (BAGIAN II)`, margin, 11);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(226, 232, 240);
  doc.text('Rincian Pengeluaran, Sisa Uang Akhir Tahun & Tanda Tangan Pengurus', margin, 16);
  doc.text(`Halaman 2 dari 2`, pageWidth - margin, 14, { align: 'right' });

  // --- SECTION 4: EXPENSE CATEGORY COMPOSITION ---
  const expStartY = 28;
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.text('II. RINCIAN PENGELUARAN GEDUNG', margin, expStartY);

  const expTableRows = sortedCategories.length > 0
    ? sortedCategories.map((group, idx) => {
        const pct = totalExpense > 0 ? (group.total / totalExpense) * 100 : 0;
        const previewItems = group.items.slice(0, 3).join(', ');
        const extraCount = group.items.length - 3;
        const realDescription = previewItems
          ? `${previewItems}${extraCount > 0 ? `, +${extraCount} lainnya` : ''} (${group.count} transaksi)`
          : `${group.count} transaksi tercatat`;
        return [
          idx + 1,
          group.label,
          `Rp ${Math.round(group.total).toLocaleString('id-ID')}`,
          `${pct.toFixed(1)}%`,
          realDescription
        ];
      })
    : [
        [{ content: 'Tidak ada catatan transaksi pengeluaran pada tahun ini (Nihil)', colSpan: 5, styles: { halign: 'center', fontStyle: 'italic', textColor: [100, 116, 139] } }]
      ];

  // Add total expense row (colSpan: 2 prevents vertical wrapping of "TOTAL")
  if (sortedCategories.length > 0) {
    expTableRows.push([
      { content: 'TOTAL PENGELUARAN SETAHUN', colSpan: 2, styles: { fontStyle: 'bold', halign: 'left', fillColor: [241, 245, 249] } },
      { content: `Rp ${Math.round(totalExpense).toLocaleString('id-ID')}`, styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249], textColor: roseRed } },
      { content: '100.0%', styles: { fontStyle: 'bold', halign: 'center', fillColor: [241, 245, 249] } },
      { content: 'Diambil dari uang kas gedung', styles: { fontStyle: 'italic', fillColor: [241, 245, 249], textColor: [100, 116, 139] } }
    ] as any);
  }

  autoTable(doc, {
    startY: expStartY + 4,
    margin: { left: margin, right: margin },
    head: [['No', 'Keperluan Pengeluaran', 'Jumlah (Rp)', 'Persen (%)', 'Keterangan']],
    body: expTableRows as any,
    headStyles: {
      fillColor: [71, 85, 105],
      textColor: 255,
      fontSize: 7.8,
      halign: 'center',
      fontStyle: 'bold'
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 55, fontStyle: 'bold' },
      2: { cellWidth: 32, halign: 'right' },
      3: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 'auto' }
    },
    theme: 'grid'
  });

  // --- SECTION 5: FINAL CASH POSITION RECAPITULATION CARD ---
  const balanceCardY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.text('III. SISA UANG AKHIR TAHUN & PEMBAGIANNYA', margin, balanceCardY);

  const cardBoxY = balanceCardY + 4;
  const dividerX = margin + (contentWidth / 2); // 105mm (exact center)
  const leftValX = dividerX - 5;
  const rightBoxX = dividerX + 5;
  const rightValX = pageWidth - margin - 5;

  doc.setFillColor(bgCardLight[0], bgCardLight[1], bgCardLight[2]);
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.roundedRect(margin, cardBoxY, contentWidth, 42, 2, 2, 'FD');

  // Left Column: Ringkasan Hitungan
  doc.setFontSize(7.6);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
  doc.text('RINGKASAN HITUNGAN:', margin + 5, cardBoxY + 7);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  doc.text(`Uang Awal (1 Jan ${year})`, margin + 5, cardBoxY + 14);
  doc.text(`Rp ${Math.round(initialBalance).toLocaleString('id-ID')}`, leftValX, cardBoxY + 14, { align: 'right' });

  doc.text(`(+) Uang Masuk ${year}`, margin + 5, cardBoxY + 20);
  doc.setTextColor(emeraldGreen[0], emeraldGreen[1], emeraldGreen[2]);
  doc.text(`+ Rp ${Math.round(totalIncome).toLocaleString('id-ID')}`, leftValX, cardBoxY + 20, { align: 'right' });

  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  doc.text(`(-) Uang Keluar ${year}`, margin + 5, cardBoxY + 26);
  doc.setTextColor(roseRed[0], roseRed[1], roseRed[2]);
  doc.text(`- Rp ${Math.round(totalExpense).toLocaleString('id-ID')}`, leftValX, cardBoxY + 26, { align: 'right' });

  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.line(margin + 5, cardBoxY + 29.5, leftValX, cardBoxY + 29.5);

  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(`Sisa Uang (31 Des ${year})`, margin + 5, cardBoxY + 35.5);
  doc.text(`Rp ${Math.round(endingBalance).toLocaleString('id-ID')}`, leftValX, cardBoxY + 35.5, { align: 'right' });

  // Vertical Center Divider
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.line(dividerX, cardBoxY + 5, dividerX, cardBoxY + 37);

  // Right Column: Pembagian dari Sisa Uang (akurat: tidak tulis 90% karena biaya dipotong dari operasional)
  doc.setFontSize(7.6);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
  doc.text('PEMBAGIAN SISA UANG:', rightBoxX, cardBoxY + 7);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  doc.text(canDrawPocketBar ? `1. Tabungan Gedung (${devSharePct}%)` : `1. Tabungan Gedung (disimpan)`, rightBoxX, cardBoxY + 14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.text(`Rp ${Math.round(allTimeDevFund).toLocaleString('id-ID')}`, rightValX, cardBoxY + 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  doc.text(canDrawPocketBar ? `2. Uang Operasional (${opsSharePct}%)` : `2. Uang Operasional (dipakai)`, rightBoxX, cardBoxY + 20);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
  doc.text(`Rp ${Math.round(allTimeOps).toLocaleString('id-ID')}`, rightValX, cardBoxY + 20, { align: 'right' });

  if (canDrawPocketBar) {
    const miniW = rightValX - rightBoxX;
    const miniDevW = Math.max(0, Math.min(miniW, (allTimeDevFund / pocketSum) * miniW));
    doc.setFillColor(147, 197, 253); // Blue-300
    doc.rect(rightBoxX, cardBoxY + 23.2, miniW, 2.5, 'F');
    if (miniDevW > 0) {
      doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
      doc.rect(rightBoxX, cardBoxY + 23.2, miniDevW, 2.5, 'F');
    }
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.2);
    doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
    doc.text(`(${Math.round(devFundRate * 100)}% sewa masuk Tabungan; biaya diambil dr Operasional)`, rightBoxX, cardBoxY + 25.5);
  }

  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.line(rightBoxX, cardBoxY + 29.5, rightValX, cardBoxY + 29.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.text('Total Pembagian', rightBoxX, cardBoxY + 35.5);
  doc.text(`Rp ${Math.round(pocketSum).toLocaleString('id-ID')}`, rightValX, cardBoxY + 35.5, { align: 'right' });

  // Terbilang Banner (auto-wrapped so large values never overflow)
  const terbilangY = cardBoxY + 45.5;
  const spText = `TERBILANG SISA UANG: ${terbilang(Math.abs(Math.round(endingBalance))).toUpperCase()} RUPIAH`;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.0);
  const spLines = doc.splitTextToSize(spText, contentWidth - 8) as string[];
  const terbilangH = Math.max(8, spLines.length * 4 + 3.5);
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(margin, terbilangY, contentWidth, terbilangH, 1.5, 1.5, 'FD');
  doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
  doc.text(spLines, margin + 4, terbilangY + 5.0);

  // --- SECTION 6: OFFICIAL SIGNATURES & VERIFICATION QR ---
  const sigY = terbilangY + terbilangH + 14;
  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const closingDateStr = `Palu, 31 Desember ${year}`;

  const leftSigX = margin + 35;
  const rightSigX = pageWidth - margin - 35;

  // Personnel Names
  const financeName = config?.reportFinanceName || 'Administrasi Keuangan';
  const bendaharaName = config?.reportBendaharaName || 'Bendahara Pengelola';

  doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
  doc.setFontSize(8.2);
  doc.setFont('helvetica', 'normal');

  // Left Signature: Keuangan
  doc.text('Dibuat & Diverifikasi Oleh,', leftSigX, sigY, { align: 'center' });
  doc.text('Administrasi Keuangan Gedung', leftSigX, sigY + 4.5, { align: 'center' });

  if (financeSig) {
    try {
      doc.addImage(financeSig, 'PNG', leftSigX - 15, sigY + 7, 30, 15);
    } catch (e) {
      console.error('Failed to add finance signature:', e);
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  doc.text(financeName, leftSigX, sigY + 28, { align: 'center' });
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.3);
  doc.line(leftSigX - 22, sigY + 29.5, leftSigX + 22, sigY + 29.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  doc.text('PENGELOLA KEUANGAN', leftSigX, sigY + 33.5, { align: 'center' });

  // Right Signature: Bendahara
  doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
  doc.setFontSize(8.2);
  doc.setFont('helvetica', 'normal');
  doc.text(closingDateStr, rightSigX, sigY - 5, { align: 'center' });
  doc.text('Mengetahui & Menyetujui,', rightSigX, sigY, { align: 'center' });
  doc.text('Bendahara & Pengurus Gedung', rightSigX, sigY + 4.5, { align: 'center' });

  // Stamp positioned cleanly below the title text, beside the signature
  if (stampImg) {
    try {
      doc.addImage(stampImg, 'PNG', rightSigX - 24, sigY + 6.5, 18, 18);
    } catch (e) {
      console.error('Failed to add stamp:', e);
    }
  }

  if (bendaharaSig) {
    try {
      doc.addImage(bendaharaSig, 'PNG', rightSigX - 15, sigY + 7, 30, 15);
    } catch (e) {
      console.error('Failed to add bendahara signature:', e);
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
  doc.text(bendaharaName, rightSigX, sigY + 28, { align: 'center' });
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.3);
  doc.line(rightSigX - 22, sigY + 29.5, rightSigX + 22, sigY + 29.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  doc.text('BENDAHARA & PENGURUS GSG', rightSigX, sigY + 33.5, { align: 'center' });

  // Center QR Code for Verification
  try {
    const qrUrl = getDocumentVerificationUrl(`TUTUP_BUKU_${year}`, 'receipt');
    const qrImg = await generateVerificationQRDataURL(qrUrl);
    const qrX = (pageWidth / 2) - 8;
    const qrY = sigY + 5;
    doc.addImage(qrImg, 'PNG', qrX, qrY, 16, 16);

    doc.setFontSize(6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text('VERIFIKASI DIGITAL RESMI', pageWidth / 2, qrY + 19, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
    doc.text('Pindai QR untuk verifikasi keabsahan laporan', pageWidth / 2, qrY + 22, { align: 'center' });
  } catch (e) {
    console.error('Failed to generate verification QR code:', e);
  }

  // Bottom Notice + Page 2 Footer
  const noticeY = pageHeight - 19;
  doc.setFillColor(bgCardLight[0], bgCardLight[1], bgCardLight[2]);
  doc.rect(margin, noticeY - 3, contentWidth, 7, 'F');
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
  doc.text('Laporan Tahunan ini diterbitkan secara elektronik dan sah sebagai transparansi bersama warga Huntap Tondo 2.', pageWidth / 2, noticeY + 1.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(150);
  doc.text('Laporan Tutup Buku Tahunan GSG Huntap Tondo 2 - Halaman 2 dari 2', margin, pageHeight - 8);
  doc.text(`Waktu Cetak: ${generationDate}`, pageWidth - margin, pageHeight - 8, { align: 'right' });

  const filename = buildPdfFilename(['Laporan-Tahunan', year, getLocalDateISO()]);
  applyPdfMetadata(doc, filename, `Laporan Tutup Buku Tahunan ${year}`);
  return { doc, filename };
}
