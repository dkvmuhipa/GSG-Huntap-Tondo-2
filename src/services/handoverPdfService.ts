import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getTransparentPNG } from '../lib/cloudinary';
import { getLocalDateISO, formatWitaDate, formatWitaDateTime, formatWitaTodayLong } from '../lib/dateUtils';
import { buildPdfFilename, applyPdfMetadata } from '../lib/filenameUtils';
import type { HandoverReport } from '../components/admin/booking/HandoverChecklistModal';

async function loadPhotoAsDataUrl(url: string): Promise<{ dataUrl: string; format: 'JPEG' | 'PNG' } | null> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return null;
    const blob = await res.blob();
    const format: 'JPEG' | 'PNG' = blob.type.includes('png') ? 'PNG' : 'JPEG';
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return dataUrl ? { dataUrl, format } : null;
  } catch {
    return null;
  }
}

export async function buildHandoverReportDoc(
  booking: any,
  report: HandoverReport,
  config: any
): Promise<{ doc: jsPDF; filename: string }> {
  const [stampImg, bendaharaSig, loadedPhotos] = await Promise.all([
    config?.reportStamp ? getTransparentPNG(config.reportStamp) : Promise.resolve(null),
    config?.reportBendaharaSignature ? getTransparentPNG(config.reportBendaharaSignature) : Promise.resolve(null),
    Promise.all((report.photoUrls || []).slice(0, 2).map((u) => loadPhotoAsDataUrl(u))),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;

  const primary: [number, number, number] = [30, 64, 175];
  const ink: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [71, 85, 105];
  const border: [number, number, number] = [203, 213, 225];

  // Header bar
  doc.setFillColor(primary[0], primary[1], primary[2]);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('BERITA ACARA SERAH TERIMA & CEK GEDUNG (H+1)', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(219, 234, 254);
  doc.text('GEDUNG SERBAGUNA HUNTAP TONDO 2 — KOTA PALU, SULAWESI TENGAH', margin, 21);
  doc.setFontSize(8);
  const refCode = booking.bookingCode || (booking.id ? String(booking.id).slice(0, 8).toUpperCase() : 'H1');
  doc.text(`No. Registrasi: #${refCode}  |  Dicetak: ${formatWitaDateTime(new Date(), 'long')}`, margin, 28);

  // Booking info summary
  let curY = 42;
  doc.setTextColor(ink[0], ink[1], ink[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('I. DATA PENGGUNAAN GEDUNG', margin, curY);
  curY += 4;

  const eventDateLabel = booking.startDate
    ? formatWitaDate(booking.startDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '-';

  autoTable(doc, {
    startY: curY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: ink },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 52, fillColor: [248, 250, 252] },
      1: { cellWidth: 'auto' },
    },
    body: [
      ['Nama Pemohon / Penyewa', String(booking.customerName || '-')],
      ['Penyelenggara', String(booking.organizerName || booking.organization || booking.organizerType || 'Perorangan')],
      ['Nama Kegiatan / Acara', String(booking.purpose || '-')],
      ['Tanggal Pelaksanaan', `${eventDateLabel} (${booking.startTime || '08:00'} - ${booking.endTime || '17:00'} WITA)`],
      ['Waktu Pemeriksaan H+1', report.checkedAt ? formatWitaDateTime(report.checkedAt, 'long') : formatWitaDateTime(new Date(), 'long')],
      ['Petugas Pemeriksa', String(report.checkedBy || 'Pengurus GSG')],
    ],
  });

  curY = ((doc as any).lastAutoTable?.finalY || curY + 45) + 8;

  // Checklist table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(ink[0], ink[1], ink[2]);
  doc.text('II. HASIL PEMERIKSAAN KONDISI GEDUNG & INVENTARIS', margin, curY);
  curY += 4;

  const rows: Array<[string, string, string]> = [
    [
      '1',
      'Kebersihan seluruh aula, teras, dan toilet (batas H+1 pagi)',
      report.cleanlinessOk ? 'TERPENUHI (OK)' : 'PERLU PERHATIAN',
    ],
    [
      '2',
      'Listrik, lampu, AC/kipas angin, dan keran air sudah dimatikan',
      report.utilitiesOff ? 'TERPENUHI (OK)' : 'PERLU PERHATIAN',
    ],
    [
      '3',
      'Jumlah kursi, meja, dinding, dan inventaris gedung utuh tanpa kerusakan',
      report.inventoryIntact ? 'TERPENUHI (OK)' : 'PERLU PERHATIAN',
    ],
    [
      '4',
      'Kunci gedung dan gerbang telah dikembalikan kepada pengurus',
      report.keysReturned ? 'TERPENUHI (OK)' : 'PERLU PERHATIAN',
    ],
  ];

  autoTable(doc, {
    startY: curY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [['No', 'Aspek Pemeriksaan', 'Status']],
    body: rows,
    headStyles: { fillColor: primary, textColor: 255, fontSize: 9, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3.5, textColor: ink },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 42, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 2) {
        const ok = String(data.cell.raw || '').includes('TERPENUHI');
        data.cell.styles.textColor = ok ? [21, 128, 61] : [180, 83, 9];
        data.cell.styles.fillColor = ok ? [240, 253, 244] : [255, 251, 235];
      }
    },
  });

  curY = ((doc as any).lastAutoTable?.finalY || curY + 45) + 8;

  // Notes section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(ink[0], ink[1], ink[2]);
  doc.text('III. CATATAN KONDISI / TEMUAN / GANTI RUGI', margin, curY);
  curY += 3.5;

  const notesText = report.notes?.trim()
    ? report.notes.trim()
    : 'Tidak ada kerusakan atau catatan khusus. Gedung dan seluruh inventaris diterima dalam keadaan baik.';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const noteLines: string[] = doc.splitTextToSize(notesText, pageWidth - margin * 2 - 8);
  const noteBoxH = Math.max(14, noteLines.length * 4.8 + 6);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(border[0], border[1], border[2]);
  doc.roundedRect(margin, curY, pageWidth - margin * 2, noteBoxH, 2, 2, 'FD');
  doc.setTextColor(ink[0], ink[1], ink[2]);
  doc.text(noteLines, margin + 4, curY + 5.5);
  curY += noteBoxH + 8;

  // Optional condition photos
  const validPhotos = loadedPhotos.filter((p): p is { dataUrl: string; format: 'JPEG' | 'PNG' } => Boolean(p));
  if (validPhotos.length > 0) {
    if (curY > 205) {
      doc.addPage();
      curY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(ink[0], ink[1], ink[2]);
    doc.text('IV. DOKUMENTASI FOTO KONDISI', margin, curY);
    curY += 4;

    const photoW = 82;
    const photoH = 48;
    validPhotos.forEach((photo, idx) => {
      const x = margin + idx * (photoW + 10);
      doc.setDrawColor(border[0], border[1], border[2]);
      doc.rect(x, curY, photoW, photoH, 'S');
      try {
        doc.addImage(photo.dataUrl, photo.format, x + 1, curY + 1, photoW - 2, photoH - 2);
      } catch {
        // Ignore individual photo render failure
      }
    });
    curY += photoH + 10;
  }

  // Signatures block
  if (curY > 235) {
    doc.addPage();
    curY = 24;
  }

  const leftX = margin + 38;
  const rightX = pageWidth - margin - 38;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(ink[0], ink[1], ink[2]);
  doc.text(`Palu, ${formatWitaTodayLong()}`, rightX, curY, { align: 'center' });

  const sigTitleY = curY + 6;
  doc.setFont('helvetica', 'bold');
  doc.text('PIHAK KEDUA (PENYEWA)', leftX, sigTitleY, { align: 'center' });
  doc.text('PETUGAS / PENGELOLA GSG', rightX, sigTitleY, { align: 'center' });

  if (bendaharaSig) {
    try {
      doc.addImage(bendaharaSig, 'PNG', rightX - 15, sigTitleY + 3, 30, 14);
    } catch {
      // Ignore signature error
    }
  }
  if (stampImg) {
    try {
      doc.addImage(stampImg, 'PNG', rightX - 24, sigTitleY + 2, 16, 16);
    } catch {
      // Ignore stamp error
    }
  }

  const lineY = sigTitleY + 22;
  doc.setDrawColor(border[0], border[1], border[2]);
  doc.line(leftX - 28, lineY, leftX + 28, lineY);
  doc.line(rightX - 28, lineY, rightX + 28, lineY);

  doc.setFontSize(8.5);
  doc.text(String(booking.customerName || 'PENYEWA').toUpperCase(), leftX, lineY + 5, { align: 'center' });
  doc.text(String(report.checkedBy || config?.reportBendaharaName || 'PENGELOLA GSG').toUpperCase(), rightX, lineY + 5, { align: 'center' });

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text(
    'Dokumen Berita Acara H+1 ini diterbitkan secara elektronik oleh Sistem Informasi GSG Huntap Tondo 2.',
    pageWidth / 2,
    289,
    { align: 'center' }
  );

  const filename = buildPdfFilename([
    'Berita-Acara-H1',
    refCode,
    booking.customerName || 'Penyewa',
    booking.startDate || getLocalDateISO(),
  ]);
  applyPdfMetadata(doc, filename, `Berita Acara Cek Gedung H+1 - ${booking.customerName || refCode}`);
  return { doc, filename };
}

export async function downloadHandoverReportPdf(
  booking: any,
  report: HandoverReport,
  config: any
): Promise<void> {
  const { doc, filename } = await buildHandoverReportDoc(booking, report, config);
  doc.save(filename);
}
