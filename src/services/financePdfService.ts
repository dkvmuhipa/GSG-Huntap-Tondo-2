import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { terbilang } from './contractService';
import { generateVerificationQRDataURL, getDocumentVerificationUrl } from '../lib/qrcode';
import { getTransparentPNG } from '../lib/cloudinary';
import { auth } from '../lib/firebase';
import { getLocalDateISO, formatWitaDate, formatWitaDateTime, formatWitaTodayLong } from '../lib/dateUtils';
import { buildPdfFilename, applyPdfMetadata } from '../lib/filenameUtils';
import { displayCategory } from '../lib/financeUtils';
import { DEFAULT_CONTACT_EMAIL } from '../lib/brand';
export { displayCategory };

export interface BuildFinanceReportParams {
  config: any;
  admins: any[];
  adminProfile?: any;
  allTransactions: any[];
  filteredReportTransactions: any[];
  filterMode: 'monthly' | 'annual' | 'custom';
  activeMonth: string;
  activeYear: string;
  customStartDate?: string;
  customEndDate?: string;
  totalIncome?: number;
  totalExpense?: number;
  totalDevFund: number;
  totalOps: number;
}

interface ResolvedKwitansiDetails {
  partyLabel: string;
  partyText: string;
  purposeText: string;
  dateLabel: string;
  dateText: string;
}

function formatKwitansiDate(rawDate: unknown): string {
  const raw = typeof rawDate === 'string' ? rawDate.trim() : '';
  if (!raw) return '-';
  return formatWitaDate(raw, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function resolveKwitansiDetails(tx: any): ResolvedKwitansiDetails {
  const isExpense = tx?.type === 'expense';
  const partyLabel = isExpense ? 'Dibayarkan Kepada' : 'Diterima Dari';

  const rawSource = String(tx?.source || '').trim();
  const rawOrg = String(tx?.organizerName || '').trim();
  const rawNotes = String(tx?.notes || '').trim();

  let partyText = '';
  let purposeText = '';

  const sewaMatch = rawSource.match(/^sewa:\s*(.+?)\s*\(([^()]+)\)\s*$/i);
  if (sewaMatch) {
    const eventName = sewaMatch[1].trim();
    const customerName = sewaMatch[2].trim();
    partyText =
      rawOrg && rawOrg.toLowerCase() !== customerName.toLowerCase()
        ? `${customerName} — ${rawOrg}`
        : customerName;
    const notesSuffix =
      rawNotes && rawNotes.toLowerCase() !== eventName.toLowerCase() ? ` (${rawNotes})` : '';
    purposeText = `Sewa Gedung Serbaguna — ${eventName}${notesSuffix}`;
  } else {
    partyText =
      rawOrg && rawOrg.toLowerCase() !== rawSource.toLowerCase()
        ? `${rawSource || '-'} — ${rawOrg}`
        : rawSource || '-';
    const catLabel = displayCategory(tx?.category || 'umum');
    purposeText = isExpense
      ? rawNotes
        ? `${catLabel} — ${rawNotes}`
        : `Pengeluaran ${catLabel}`
      : rawNotes || `Pembayaran ${catLabel}`;
  }

  let dateLabel = 'Tanggal Transaksi';
  let dateText = '-';
  if (tx?.eventDate) {
    dateLabel = 'Tanggal Kegiatan';
    dateText = formatKwitansiDate(tx.eventDate);
  } else {
    if (tx?.category === 'sewa') {
      dateLabel = 'Tanggal Kegiatan';
    }
    dateText = formatKwitansiDate(tx?.date);
  }

  return { partyLabel, partyText, purposeText, dateLabel, dateText };
}

export const buildKwitansiDoc = async (
  tx: any,
  config: any
): Promise<{ doc: jsPDF; filename: string }> => {
  const bendaharaSig = config?.reportBendaharaSignature ? await getTransparentPNG(config.reportBendaharaSignature) : null;
  const financeSig = config?.reportFinanceSignature ? await getTransparentPNG(config.reportFinanceSignature) : null;
  const stampImg = config?.reportStamp ? await getTransparentPNG(config.reportStamp) : null;

  const details = resolveKwitansiDetails(tx);
  const absAmount = Math.abs(Number(tx?.amount) || 0);
  const terbilangText = `# ${terbilang(absAmount).trim() || 'Nol'} Rupiah #`;

  // Measure wrapped text blocks first so footer and pageHeight never collide with long text
  const measureDoc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [210, 135] });
  const valueX = 48;
  const maxValWidth = 150;
  const startY = 35;
  const lineH = 4.5;

  measureDoc.setFont('helvetica', 'bold');
  measureDoc.setFontSize(9);
  const partyLines: string[] = measureDoc.splitTextToSize(details.partyText, maxValWidth);

  measureDoc.setFont('helvetica', 'italic');
  measureDoc.setFontSize(8.5);
  const terbilangLines: string[] = measureDoc.splitTextToSize(terbilangText, 146);

  measureDoc.setFont('helvetica', 'normal');
  measureDoc.setFontSize(8.8);
  const purposeLines: string[] = measureDoc.splitTextToSize(details.purposeText, maxValWidth);

  const partyBlockH = Math.max(1, partyLines.length) * lineH + 6.5;
  const terbilangBoxH = Math.max(8.5, terbilangLines.length * 4.3 + 4);
  const terbilangBlockH = terbilangBoxH + 4.5;
  const purposeBlockH = Math.max(1, purposeLines.length) * lineH + 6.5;
  const dateBlockH = 10;

  const contentBottomY = startY + partyBlockH + terbilangBlockH + purposeBlockH + dateBlockH;
  const footerTopY = Math.max(contentBottomY + 4, 82);
  const pageHeight = Math.max(135, Math.ceil(footerTopY + 48));

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [210, pageHeight],
  });

  // Cohesive Modern Blue Palette
  const primaryColor: [number, number, number] = [30, 64, 175];    // Royal Blue (Matches Brand Blue)
  const accentColor: [number, number, number] = [29, 78, 216];     // Deep Blue
  const textDark: [number, number, number] = [15, 23, 42];        // Slate-900 (High-Contrast Primary Text)
  const textMuted: [number, number, number] = [71, 85, 105];       // Slate-600 (Captions and Labels)
  const borderLight: [number, number, number] = [191, 219, 254];  // Blue-200 (Thin Card Borders)
  const bgLight: [number, number, number] = [239, 246, 255];      // Blue-50 (Clean Card Background)

  // --- 0. BACKGROUND & WATERMARK ---
  doc.setTextColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.setFontSize(38);
  doc.setFont('helvetica', 'bold');
  doc.text('OFFICIAL RECEIPT', 35, Math.round(pageHeight * 0.56), { angle: 12 });

  // Outer card frame & left accent strip
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.4);
  doc.rect(5, 5, 200, pageHeight - 10, 'S');

  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(5, 5, 3.5, pageHeight - 10, 'F');

  // APP LOGO (Replicating logo.svg with brand blue)
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.roundedRect(14, 10, 15, 15, 2.5, 2.5, 'F');

  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.5);
  doc.line(17, 22.5, 17, 14);
  doc.line(17, 14, 22.5, 14);
  doc.line(22.5, 14, 22.5, 22.5);
  doc.line(22.5, 17, 26, 17);
  doc.line(26, 17, 26, 22.5);
  doc.setLineWidth(0.6);
  doc.line(16, 22.5, 27, 22.5);
  doc.setLineWidth(0.4);
  doc.line(19, 16, 21, 16);
  doc.line(19, 18, 21, 18);
  doc.line(19, 20, 21, 20);

  // Title next to logo
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('GEDUNG SERBAGUNA HUNTAP TONDO 2', 32, 15);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text('Pusat Kegiatan Warga Huntap Tondo 2, Palu - Sulawesi Tengah', 32, 19);
  doc.text(`Website: gsght2.vercel.app | Email: ${config?.contactEmail?.trim() || DEFAULT_CONTACT_EMAIL}`, 32, 23);

  // Voucher Badge (Top Right)
  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.roundedRect(150, 10, 50, 16, 2, 2, 'F');
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.roundedRect(150, 10, 50, 16, 2, 2, 'S');

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('KWITANSI', 155, 15.5);

  doc.setFontSize(6.8);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text(`REF: ${tx.receiptNo || 'KW-' + String(tx.id || '').substring(0, 8).toUpperCase()}`, 155, 21.5);

  // Header Divider line
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.4);
  doc.line(14, 29, 200, 29);

  // --- 2. CONTENT AREA (Dynamic Flow Layout) ---
  const labelX = 14;

  // Row 1: Diterima Dari / Dibayarkan Kepada
  doc.setFontSize(8.5);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.setFont('helvetica', 'normal');
  doc.text(details.partyLabel, labelX, startY + 3.8);
  doc.text(':', valueX - 3, startY + 3.8);

  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(partyLines, valueX, startY + 3.8);

  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.25);
  doc.line(valueX, startY + partyBlockH - 2.2, 200, startY + partyBlockH - 2.2);

  // Row 2: Uang Sejumlah (Terbilang box — eliminates duplicate Rp nominal row)
  const row2Y = startY + partyBlockH;
  doc.setFontSize(8.5);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.setFont('helvetica', 'normal');
  doc.text('Uang Sejumlah', labelX, row2Y + 5);
  doc.text(':', valueX - 3, row2Y + 5);

  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.roundedRect(valueX, row2Y, 152, terbilangBoxH, 1.5, 1.5, 'F');
  doc.roundedRect(valueX, row2Y, 152, terbilangBoxH, 1.5, 1.5, 'S');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text(terbilangLines, valueX + 3, row2Y + 5.2);

  // Row 3: Untuk Keperluan
  const row3Y = row2Y + terbilangBlockH;
  doc.setFontSize(8.5);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.setFont('helvetica', 'normal');
  doc.text('Untuk Keperluan', labelX, row3Y + 3.8);
  doc.text(':', valueX - 3, row3Y + 3.8);

  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.text(purposeLines, valueX, row3Y + 3.8);

  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.25);
  doc.line(valueX, row3Y + purposeBlockH - 2.2, 200, row3Y + purposeBlockH - 2.2);

  // Row 4: Tanggal Kegiatan / Transaksi
  const row4Y = row3Y + purposeBlockH;
  doc.setFontSize(8.5);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.setFont('helvetica', 'normal');
  doc.text(details.dateLabel, labelX, row4Y + 3.8);
  doc.text(':', valueX - 3, row4Y + 3.8);

  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(details.dateText, valueX, row4Y + 3.8);

  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setLineWidth(0.25);
  doc.line(valueX, row4Y + 6, 200, row4Y + 6);

  // --- 3. FOOTER (LEFT: NOMINAL + QR, RIGHT: SIGNATURES + STAMP) ---
  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.roundedRect(14, footerTopY, 82, 18, 2, 2, 'F');
  doc.roundedRect(14, footerTopY, 82, 18, 2, 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text('NOMINAL TRANSAKSI / AMOUNT PAID:', 18, footerTopY + 5);

  doc.setFontSize(14);
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text(`Rp ${absAmount.toLocaleString('id-ID')},-`, 18, footerTopY + 13.5);

  // --- SIGNATURES SECTION ---
  const todayStr = formatWitaTodayLong();
  const leftSigX = 127;
  const rightSigX = 175;
  const sigMode = config?.receiptSignatureMode || 'both';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text(`Palu, ${todayStr}`, rightSigX, footerTopY + 3, { align: 'center' });

  const renderSigBlock = (opts: {
    x: number;
    line1: string;
    line2: string;
    sigImg: string | null;
    name: string;
    roleCaption: string;
    includeStamp: boolean;
  }) => {
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(opts.line1, opts.x, footerTopY + 8.5, { align: 'center' });
    doc.text(opts.line2, opts.x, footerTopY + 12, { align: 'center' });

    if (opts.sigImg) {
      try {
        doc.addImage(opts.sigImg, 'PNG', opts.x - 15, footerTopY + 13.5, 30, 11.5);
      } catch (e) {
        console.error('Failed to add signature to receipt:', e);
      }
    }

    if (opts.includeStamp) {
      if (stampImg) {
        try {
          doc.addImage(stampImg, 'PNG', opts.x - 24, footerTopY + 12.5, 16, 16);
        } catch (e) {
          console.error('Failed to add stamp to receipt:', e);
        }
      } else {
        doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.setLineWidth(0.15);
        doc.setLineDashPattern([1.5, 1], 0);
        doc.circle(opts.x - 16, footerTopY + 20.5, 5.5);
        doc.setFontSize(4.5);
        doc.text('STEMPEL', opts.x - 16, footerTopY + 21, { align: 'center' });
        doc.setLineDashPattern([], 0);
      }
    }

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text(opts.name, opts.x, footerTopY + 29, { align: 'center' });
    doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    doc.setLineWidth(0.3);
    doc.line(opts.x - 18, footerTopY + 30.8, opts.x + 18, footerTopY + 30.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text(opts.roleCaption, opts.x, footerTopY + 34.5, { align: 'center' });
  };

  const financeName = config?.reportFinanceName || 'Keuangan';
  const bendaharaName = config?.reportBendaharaName || 'Bendahara';

  if (sigMode === 'both') {
    renderSigBlock({
      x: leftSigX,
      line1: 'Dibuat Oleh,',
      line2: 'Administrasi Keuangan',
      sigImg: financeSig,
      name: financeName,
      roleCaption: 'ADMINISTRASI KEUANGAN',
      includeStamp: false,
    });
    renderSigBlock({
      x: rightSigX,
      line1: 'Mengetahui / Penerima,',
      line2: 'Bendahara Gedung,',
      sigImg: bendaharaSig,
      name: bendaharaName,
      roleCaption: 'BENDAHARA & PENGELOLA',
      includeStamp: true,
    });
  } else if (sigMode === 'finance') {
    renderSigBlock({
      x: rightSigX,
      line1: 'Dibuat / Penerima,',
      line2: 'Administrasi Keuangan',
      sigImg: financeSig,
      name: financeName,
      roleCaption: 'ADMINISTRASI KEUANGAN GEDUNG',
      includeStamp: true,
    });
  } else {
    renderSigBlock({
      x: rightSigX,
      line1: 'Penerima / Mengetahui,',
      line2: 'Bendahara',
      sigImg: bendaharaSig,
      name: bendaharaName,
      roleCaption: 'BENDAHARA & PENGELOLA',
      includeStamp: true,
    });
  }

  // Official Verification QR Code (below Nominal box on the left)
  try {
    const qrUrl = getDocumentVerificationUrl(tx.id, 'receipt');
    const qrImg = await generateVerificationQRDataURL(qrUrl);
    doc.addImage(qrImg, 'PNG', 14, footerTopY + 22, 14, 14);
    doc.setFontSize(5.8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('VERIFIKASI RESMI DOKUMEN', 30.5, footerTopY + 26.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text('Pindai QR Code untuk cek keabsahan kwitansi', 30.5, footerTopY + 30.2);
    doc.text('secara langsung pada database GSG.', 30.5, footerTopY + 33.4);
  } catch (e) {
    console.error('Gagal menambahkan QR code verifikasi ke kwitansi:', e);
  }

  // Bottom banner bar decoration inside border card
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(5, pageHeight - 9, 200, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Kwitansi resmi ini diterbitkan secara elektronik dan merupakan bukti transaksi pembayaran yang sah.', 105, pageHeight - 6.2, { align: 'center' });

  const refNo = tx.receiptNo
    ? String(tx.receiptNo)
    : tx.id
      ? String(tx.id).slice(0, 8).toUpperCase()
      : 'KWT';
  const txDate = typeof tx.date === 'string' && tx.date.trim() ? tx.date.trim() : getLocalDateISO();
  const filename = buildPdfFilename(['Kwitansi', refNo, tx.source || 'Transaksi', txDate]);
  applyPdfMetadata(doc, filename, `Kwitansi Resmi ${refNo}`);
  return { doc, filename };
};

export const buildFinanceReportDoc = async (
  params: BuildFinanceReportParams
): Promise<{ doc: jsPDF; filename: string }> => {
  const {
    config,
    admins,
    adminProfile,
    allTransactions,
    filteredReportTransactions,
    filterMode,
    activeMonth,
    activeYear,
    customStartDate,
    customEndDate,
    totalDevFund,
    totalOps
  } = params;

  const bendaharaSig = config?.reportBendaharaSignature ? await getTransparentPNG(config.reportBendaharaSignature) : null;
  const financeSig = config?.reportFinanceSignature ? await getTransparentPNG(config.reportFinanceSignature) : null;
  const stampImg = config?.reportStamp ? await getTransparentPNG(config.reportStamp) : null;

  const doc = new jsPDF();
  const generationDate = formatWitaDateTime(new Date(), 'long');

  // Page margin configuration
  const margin = 15;
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // --- PDF GENERATION CORE ---
  const drawHeader = (pageNumber: number) => {
    const isFirst = pageNumber === 1;
    const headerHeight = isFirst ? 45 : 25;

    // Header background
    doc.setFillColor(30, 64, 175); // primary blue
    doc.rect(0, 0, pageWidth, headerHeight, 'F');
    
    doc.setTextColor(255, 255, 255);
    
    if (isFirst) {
      // Full Header (Page 1)
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('LAPORAN MANAJEMEN KEUANGAN', margin, 18);
      doc.text('GEDUNG SERBAGUNA HUNTAP TONDO 2', margin, 26);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(226, 232, 240);
      doc.text('KOTA PALU, SULAWESI TENGAH', margin, 33);

      if (filterMode === 'monthly' && activeMonth !== 'all') {
        const [year, month] = activeMonth.split('-');
        const mDate = new Date(parseInt(year), parseInt(month) - 1);
        const monthName = mDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text(`PERIODE: ${monthName.toUpperCase()}`, margin, 40);
      } else if (filterMode === 'annual') {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text(`PERIODE: TAHUN ${activeYear}`, margin, 40);
      } else if (filterMode === 'custom') {
        const startLabel = customStartDate ? formatWitaDate(customStartDate, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Awal';
        const endLabel = customEndDate ? formatWitaDate(customEndDate, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Sekarang';
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.text(`PERIODE: ${startLabel.toUpperCase()} S.D. ${endLabel.toUpperCase()}`, margin, 40);
      }

      // Metadata Right (Page 1 Only)
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.text('INFORMASI LAPORAN:', pageWidth - margin, 18, { align: 'right' });
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(226, 232, 240);
      doc.text(`Waktu Cetak: ${generationDate}`, pageWidth - margin, 24, { align: 'right' });
      
      const roleMap: Record<string, string> = {
        owner: 'Pengelola', admin: 'Administrator', editor: 'Editor', bendahara: 'Bendahara', finance: 'Admin Keuangan'
      };
      const currentRole = adminProfile?.role ? (roleMap[adminProfile.role] || adminProfile.role) : '';
      const authorName = config?.reportAuthorName || 
                        (adminProfile?.displayName ? `${adminProfile.displayName}${currentRole ? ` (${currentRole})` : ''}` : null) || 
                        auth.currentUser?.displayName || 'Administrator';
      doc.text(`Oleh: ${authorName}`, pageWidth - margin, 32, { align: 'right' });
    } else {
      // Minimal Header (Page 2+)
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('LAPORAN KEUANGAN - GEDUNG SERBAGUNA HUNTAP TONDO 2', margin, 12);
      
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(226, 232, 240);
      doc.text(`Halaman ${pageNumber} | Dicetak: ${generationDate}`, margin, 18);
    }
  };

  const drawFooter = (pageNumber: number) => {
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text('Laporan Rahasia - Penggunaan Internal Pengurus Gedung Serbaguna Huntap Tondo 2', margin, pageHeight - 10);
    doc.text(`Halaman ${pageNumber}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
  };

  // Initial Header
  drawHeader(1);

  // 1. Determine if the report has a filtered period
  const isFilteredPeriod = (filterMode === 'monthly' && activeMonth !== 'all') || 
                           (filterMode === 'annual') || 
                           (filterMode === 'custom' && (!!customStartDate || !!customEndDate));

  // 2. Cutoff transactions for period-ending balances (ops, devFund, total)
  const txsUpToCutoff = allTransactions.filter(t => {
    if (!t.date) return false;
    if (filterMode === 'monthly' && activeMonth !== 'all') {
      return t.date.slice(0, 7) <= activeMonth;
    }
    if (filterMode === 'annual') {
      return t.date.slice(0, 4) <= activeYear;
    }
    if (filterMode === 'custom' && customEndDate) {
      return t.date <= customEndDate;
    }
    return true;
  });

  const periodOps = isFilteredPeriod 
    ? txsUpToCutoff.reduce((acc, curr) => acc + (Number(curr.ops) || 0), 0)
    : totalOps;
  const periodDevFund = isFilteredPeriod
    ? txsUpToCutoff.reduce((acc, curr) => acc + (Number(curr.devFund) || 0), 0)
    : totalDevFund;
  const periodTotalBalance = periodOps + periodDevFund;

  // Title and label for Section 1
  let section1Title = 'I. RINGKASAN SISA UANG GEDUNG SEKARANG';
  let totalLabel = 'TOTAL UANG GEDUNG SEKARANG';

  if (filterMode === 'monthly' && activeMonth !== 'all') {
    const [year, month] = activeMonth.split('-');
    const monthName = new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    section1Title = `I. RINGKASAN SISA UANG (PER AKHIR ${monthName.toUpperCase()})`;
    totalLabel = `TOTAL UANG PER AKHIR ${monthName.toUpperCase()}`;
  } else if (filterMode === 'annual') {
    section1Title = `I. RINGKASAN SISA UANG (PER AKHIR TAHUN ${activeYear})`;
    totalLabel = `TOTAL UANG PER AKHIR TAHUN ${activeYear}`;
  } else if (filterMode === 'custom' && customEndDate) {
    const endLabel = formatWitaDate(customEndDate, { day: 'numeric', month: 'short', year: 'numeric' });
    section1Title = `I. RINGKASAN SISA UANG (PER ${endLabel.toUpperCase()})`;
    totalLabel = `TOTAL UANG PER ${endLabel.toUpperCase()}`;
  }

  // Section 1: Ringkasan Saldo
  doc.setTextColor(30, 64, 175);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(section1Title, margin, 62);

  // Actual share of the remaining balance (not initial allocation rate, since expenses deduct from Operasional)
  const canShowShare = periodTotalBalance > 0 && periodOps >= 0 && periodDevFund >= 0;
  const opsSharePct = canShowShare ? Math.round((periodOps / periodTotalBalance) * 100) : null;
  const devSharePct = canShowShare && opsSharePct !== null ? 100 - opsSharePct : null;

  autoTable(doc, {
    startY: 68,
    margin: { left: margin, right: margin, bottom: 20 },
    head: [['Pembagian dari Total Uang Gedung', 'Porsi Aktual', 'Jumlah Saldo']],
    body: [
      ['Tabungan Gedung (Disimpan)', devSharePct !== null ? `${devSharePct}%` : '-', `Rp ${Math.floor(periodDevFund).toLocaleString('id-ID')}`],
      ['Uang Operasional (Siap Pakai)', opsSharePct !== null ? `${opsSharePct}%` : '-', `Rp ${Math.floor(periodOps).toLocaleString('id-ID')}`],
      [{ content: totalLabel, styles: { fontStyle: 'bold', fillColor: [30, 64, 175], textColor: 255 } }, { content: canShowShare ? '100%' : '-', styles: { fontStyle: 'bold', halign: 'center', fillColor: [30, 64, 175], textColor: 255 } }, { content: `Rp ${Math.floor(periodTotalBalance).toLocaleString('id-ID')}`, styles: { fontStyle: 'bold', fillColor: [30, 64, 175], textColor: 255 } }]
    ],
    headStyles: { fillColor: [71, 85, 105], textColor: 255, fontSize: 10, halign: 'center', fontStyle: 'bold' },
    styles: { fontSize: 10, cellPadding: 5 } ,
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 30, halign: 'center' },
      2: { cellWidth: 50, halign: 'right', fontStyle: 'bold' }
    },
    theme: 'grid',
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawHeader(data.pageNumber);
      }
      drawFooter(data.pageNumber);
    }
  });

  // 2-color proportional bar showing both pockets belong to ONE total pot
  let afterSummaryY = (doc as any).lastAutoTable.finalY + 4;
  if (canShowShare && devSharePct !== null && opsSharePct !== null) {
    const barW = pageWidth - margin * 2;
    const barH = 4;
    const devW = Math.max(0, Math.min(barW, (periodDevFund / periodTotalBalance) * barW));
    doc.setFillColor(191, 219, 254); // Blue-200 (Uang Operasional)
    doc.rect(margin, afterSummaryY, barW, barH, 'F');
    if (devW > 0) {
      doc.setFillColor(30, 64, 175); // Primary blue (Tabungan Gedung)
      doc.rect(margin, afterSummaryY, devW, barH, 'F');
    }
    afterSummaryY += 7;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 64, 175);
    doc.rect(margin, afterSummaryY - 2.2, 2.5, 2.5, 'F');
    doc.text(`Tabungan Gedung (${devSharePct}%)`, margin + 4, afterSummaryY);
    doc.setFillColor(147, 197, 253);
    doc.rect(margin + 52, afterSummaryY - 2.2, 2.5, 2.5, 'F');
    doc.setTextColor(51, 65, 85);
    doc.text(`Uang Operasional (${opsSharePct}%)  =  100% Total Uang Gedung`, margin + 56, afterSummaryY);
    afterSummaryY += 5;
  }

  const noteY = afterSummaryY + 1;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(100);
  const noteText = isFilteredPeriod
    ? '* Menampilkan sisa uang gabungan per akhir periode. Tabungan Gedung disimpan untuk renovasi; Uang Operasional dipakai untuk listrik, air, dan kebersihan.'
    : '* Tabungan Gedung disimpan untuk renovasi; Uang Operasional dipakai untuk listrik, air, dan kebersihan. Keduanya bagian dari Total Uang di atas.';
  doc.text(noteText, margin, noteY, { maxWidth: pageWidth - margin * 2 });

  // Section 2: Rincian Transaksi
  const txStartY = noteY + 11; 
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('II. RINCIAN TRANSAKSI AKTIVITAS', margin, txStartY);

  // Sort transactions by date ascending (Oldest to Newest) - Chronological order
  const sortedTransactions = [...filteredReportTransactions].sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    if (dateA !== dateB) return dateA - dateB; 
    return String(a.id || '').localeCompare(String(b.id || ''));
  });

  const tableData = sortedTransactions.length > 0 
    ? sortedTransactions.map((t, index) => [
        index + 1,
        t.date.split('-').reverse().join('/'), 
        t.source,
        displayCategory(t.category),
        t.paymentMethod === 'cash' ? 'TUNAI' : t.paymentMethod === 'qris' ? 'QRIS' : 'TRANSFER',
        { content: t.type === 'income' ? 'MASUK' : t.type === 'reallocation' ? 'REALLOKASI' : 'KELUAR', styles: { textColor: t.type === 'income' ? [5, 150, 105] : t.type === 'reallocation' ? [217, 119, 6] : [220, 38, 38] } },
        `Rp ${Math.abs(t.amount || 0).toLocaleString('id-ID')}`
      ])
    : [
        [
          { 
            content: 'Tidak ada aktivitas transaksi pada periode ini (Laporan Nihil)', 
            colSpan: 7, 
            styles: { halign: 'center', fontStyle: 'italic', textColor: [100, 116, 139], minCellHeight: 12 } 
          }
        ]
      ];

  autoTable(doc, {
    startY: txStartY + 5,
    margin: { left: margin, right: margin, bottom: 25, top: 35 },
    head: [['No', 'Tanggal', 'Uraian Transaksi', 'Kategori', 'Metode', 'Status Arus', 'Nominal']],
    body: tableData,
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9, halign: 'center', fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 251, 253] },
    styles: { fontSize: 8, cellPadding: 2, valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 22, halign: 'center' },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      6: { cellWidth: 35, halign: 'right', fontStyle: 'bold' }
    },
    theme: 'grid',
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawHeader(data.pageNumber);
      }
      drawFooter(data.pageNumber);
    }
  });

  // --- REKAPITULASI ARUS KAS ---
  const recapY = (doc as any).lastAutoTable.finalY + 12;
  
  // Safety check for page capacity
  let finalRecapY = recapY;
  if (finalRecapY > pageHeight - 75) {
    doc.addPage();
    drawHeader(doc.getNumberOfPages());
    drawFooter(doc.getNumberOfPages());
    finalRecapY = 35; // Adjusted to be below the minimal header
  }

  doc.setFillColor(248, 250, 252); // soft slate background
  doc.rect(margin, finalRecapY - 5, pageWidth - (margin * 2), 48, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, finalRecapY - 5, pageWidth - (margin * 2), 48, 'D');

  doc.setTextColor(30, 64, 175);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  
  let recapTitle = 'III. REKAPITULASI SALDO PERIODE';
  if (filterMode === 'monthly' && activeMonth !== 'all') {
    const [year, month] = activeMonth.split('-');
    const monthName = new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    recapTitle += ` (${monthName.toUpperCase()})`;
  } else if (filterMode === 'annual') {
    recapTitle += ` (TAHUN ${activeYear})`;
  } else if (filterMode === 'custom') {
    const startLabel = customStartDate ? formatWitaDate(customStartDate, { day: 'numeric', month: 'short' }) : 'Awal';
    const endLabel = customEndDate ? formatWitaDate(customEndDate, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Sekarang';
    recapTitle += ` (${startLabel.toUpperCase()} - ${endLabel.toUpperCase()})`;
  }
  doc.text(recapTitle, margin + 5, finalRecapY + 2);

  const periodTxs = allTransactions.filter(t => {
    if (!t.date) return false;
    if (filterMode === 'monthly') {
      return activeMonth === 'all' || t.date.startsWith(activeMonth);
    } else if (filterMode === 'annual') {
      return t.date.startsWith(activeYear);
    } else if (filterMode === 'custom') {
      const afterStart = customStartDate ? t.date >= customStartDate : true;
      const beforeEnd = customEndDate ? t.date <= customEndDate : true;
      return afterStart && beforeEnd;
    }
    return true;
  });

  const periodIncome = periodTxs.filter(t => t.type === 'income').reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const periodExpense = periodTxs.filter(t => t.type === 'expense').reduce((acc, curr) => acc + Math.abs(Number(curr.amount) || 0), 0);
  
  // Initial balance (Balance before the period start)
  const allTxsSorted = [...allTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  let initialBalance = 0;
  if (filterMode === 'monthly' && activeMonth !== 'all') {
    initialBalance = allTxsSorted
      .filter(t => t.date && t.date < activeMonth + '-01')
      .reduce((acc, curr) => {
        if (curr.type === 'income') return acc + (Number(curr.amount) || 0);
        if (curr.type === 'expense') return acc - Math.abs(Number(curr.amount) || 0);
        return acc;
      }, 0);
  } else if (filterMode === 'annual') {
    initialBalance = allTxsSorted
      .filter(t => t.date && t.date < activeYear + '-01-01')
      .reduce((acc, curr) => {
        if (curr.type === 'income') return acc + (Number(curr.amount) || 0);
        if (curr.type === 'expense') return acc - Math.abs(Number(curr.amount) || 0);
        return acc;
      }, 0);
  } else if (filterMode === 'custom' && customStartDate) {
    initialBalance = allTxsSorted
      .filter(t => t.date && t.date < customStartDate)
      .reduce((acc, curr) => {
        if (curr.type === 'income') return acc + (Number(curr.amount) || 0);
        if (curr.type === 'expense') return acc - Math.abs(Number(curr.amount) || 0);
        return acc;
      }, 0);
  }

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.text('Uang Awal (Sisa periode sebelumnya)', margin + 5, finalRecapY + 12);
  doc.text(`Rp ${Math.floor(initialBalance).toLocaleString('id-ID')}`, pageWidth - margin - 5, finalRecapY + 12, { align: 'right' });

  doc.text('(+) Uang Masuk Periode Ini', margin + 5, finalRecapY + 20);
  doc.setTextColor(5, 150, 105);
  doc.text(`Rp ${Math.floor(periodIncome).toLocaleString('id-ID')}`, pageWidth - margin - 5, finalRecapY + 20, { align: 'right' });

  doc.setTextColor(71, 85, 105);
  doc.text('(-) Uang Keluar Periode Ini', margin + 5, finalRecapY + 28);
  doc.setTextColor(220, 38, 38);
  doc.text(`Rp ${Math.floor(periodExpense).toLocaleString('id-ID')}`, pageWidth - margin - 5, finalRecapY + 28, { align: 'right' });

  doc.setFillColor(30, 64, 175);
  doc.rect(margin + 2, finalRecapY + 34, pageWidth - (margin * 2) - 4, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('SISA UANG AKHIR PERIODE', margin + 5, finalRecapY + 40.5);
  const finalBalance = isFilteredPeriod ? (initialBalance + periodIncome - periodExpense) : (totalDevFund + totalOps);
  doc.text(`Rp ${Math.floor(finalBalance).toLocaleString('id-ID')}`, pageWidth - margin - 5, finalRecapY + 40.5, { align: 'right' });

  // Section 3: Signature Area
  const finalY = finalRecapY + 55;
  
  let sigY = finalY;
  if (sigY > pageHeight - 60) {
    doc.addPage();
    drawHeader(doc.getNumberOfPages());
    drawFooter(doc.getNumberOfPages());
    sigY = 35; // Adjusted to be below the minimal header
  }

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  const sigDate = `Palu, ${formatWitaTodayLong()}`;
  const signBlockWidth = 60;
  
  // Right Block: Bendahara
  const rightSigX = pageWidth - margin - (signBlockWidth / 2);
  
  // Find designated personnel from admins list
  const financeStaff = admins.find(a => a.role === 'finance') || admins.find(a => a.role === 'bendahara');
  const bendaharaStaff = admins.find(a => a.role === 'bendahara') || admins.find(a => a.role === 'owner') || admins.find(a => a.role === 'admin');
  
  const financeName = config?.reportFinanceName || financeStaff?.displayName || auth.currentUser?.displayName || '( ................................. )';
  const bendaharaName = config?.reportBendaharaName || bendaharaStaff?.displayName || '( ................................. )';

  doc.text(sigDate, rightSigX, sigY, { align: 'center' });
  doc.text('Mengetahui / Menyetujui,', rightSigX, sigY + 5, { align: 'center' });
  
  // Draw Bendahara Digital Signature
  if (bendaharaSig) {
    try {
      doc.addImage(bendaharaSig, 'PNG', rightSigX - 15, sigY + 8, 30, 16);
    } catch (e) {
      console.error("Failed to add Bendahara digital signature:", e);
    }
  }

  // Draw Stamp if available
  if (stampImg) {
    try {
      doc.addImage(stampImg, 'PNG', rightSigX - 22, sigY + 6, 24, 24);
    } catch (e) {
      console.error("Failed to add stamp to report:", e);
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42); // Black/Dark Slate
  doc.text(bendaharaName, rightSigX, sigY + 35, { align: 'center' });
  
  doc.setTextColor(30, 64, 175); // Blue for position title
  doc.text('Bendahara', rightSigX, sigY + 40, { align: 'center' });

  // Left Block: Administrasi Keuangan
  const leftSigX = margin + (signBlockWidth / 2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text('Dibuat Oleh,', leftSigX, sigY + 5, { align: 'center' });
  
  // Draw Finance Digital Signature
  if (financeSig) {
    try {
      doc.addImage(financeSig, 'PNG', leftSigX - 15, sigY + 8, 30, 16);
    } catch (e) {
      console.error("Failed to add Finance digital signature:", e);
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42); // Black/Dark Slate
  doc.text(financeName, leftSigX, sigY + 35, { align: 'center' });
  
  doc.setTextColor(30, 64, 175); // Blue for position title
  doc.text('Administrasi Keuangan', leftSigX, sigY + 40, { align: 'center' });
  
  // Bottom Caption
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.setFont('helvetica', 'italic');
  doc.text('Tanda Tangan & Cap Stempel Resmi', pageWidth / 2, sigY + 50, { align: 'center' });

  let periodLabel = 'Semua_Waktu';
  if (filterMode === 'monthly') {
    periodLabel = activeMonth === 'all' ? 'Semua_Bulan' : 
      new Date(parseInt(activeMonth.split('-')[0]), parseInt(activeMonth.split('-')[1]) - 1)
        .toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }).replace(/\s+/g, '_');
  } else if (filterMode === 'annual') {
    periodLabel = `Tahun_${activeYear}`;
  } else if (filterMode === 'custom') {
    const s = customStartDate ? customStartDate.replace(/-/g, '') : 'Awal';
    const e = customEndDate ? customEndDate.replace(/-/g, '') : 'Sekarang';
    periodLabel = `Rentang_${s}_sd_${e}`;
  }

  const suffix = sortedTransactions.length === 0 ? 'Nihil' : '';
  const filename = buildPdfFilename(['Laporan-Keuangan', periodLabel, suffix, getLocalDateISO()]);
  applyPdfMetadata(doc, filename, `Laporan Keuangan GSG (${periodLabel.replace(/[_-]+/g, ' ')})`);
  return { doc, filename };
};
