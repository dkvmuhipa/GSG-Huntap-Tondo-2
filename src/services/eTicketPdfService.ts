import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generateVerificationQRDataURL, getDocumentVerificationUrl } from '../lib/qrcode';
import { getLocalDateISO } from '../lib/dateUtils';
import { buildPdfFilename, applyPdfMetadata } from '../lib/filenameUtils';
import { DEFAULT_ADMIN_WA_PHONE } from '../lib/whatsapp';
import { drawOfficialLetterhead } from './pdfLetterhead';

export interface ETicketPdfParams {
  bookingRefCode: string;
  submittedBookingId?: string;
  customerName: string;
  organizerType: string;
  organizerName?: string;
  phone: string;
  packageName: string;
  purpose: string;
  startDate: string;
  startTime: string;
  endTime: string;
  guests?: string;
  layout: {
    template: string;
    tableQuantity: number;
    chairQuantity: number;
  };
  grandTotal: number;
  contactPhone?: string;
}

export async function downloadBookingETicketPdf(params: ETicketPdfParams): Promise<void> {
  const {
    bookingRefCode,
    submittedBookingId,
    customerName,
    organizerType,
    organizerName,
    phone,
    packageName,
    purpose,
    startDate,
    startTime,
    endTime,
    guests,
    layout,
    grandTotal,
    contactPhone,
  } = params;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const margin = 15;

  const letterheadBottomY = drawOfficialLetterhead(doc, {
    margin,
    config: { contactPhone },
    docTitle: 'BUKTI PENGAJUAN SEWA GEDUNG (E-TICKET)',
    docSubtitle: `Dicetak: ${new Date().toLocaleString('id-ID')}`,
    rightBadge: {
      label: 'KODE REFERENSI',
      value: `#${bookingRefCode}`,
    },
  });

  autoTable(doc, {
    startY: Math.max(52, letterheadBottomY + 4),
    margin: { left: margin, right: margin },
    head: [['Informasi Permohonan Sewa', 'Detail Tercatat']],
    body: [
      ['Kode Pengajuan', `#${bookingRefCode}`],
      ['Nama Pemohon', customerName || '-'],
      ['Kategori / Instansi', `${organizerType} - ${organizerName || customerName}`],
      ['Nomor WhatsApp (Pelacakan)', phone || '-'],
      ['Paket Fasilitas', packageName || '-'],
      ['Tujuan Kegiatan', purpose || '-'],
      ['Tanggal & Waktu Acara', `${startDate} (${startTime} - ${endTime} WITA)`],
      [
        'Estimasi Tamu & Denah',
        `${guests || '-'} Orang | Denah ${layout.template.toUpperCase()} (${layout.chairQuantity} Kursi, ${layout.tableQuantity} Meja)`,
      ],
      ['Status Saat Ini', 'PENDING (Menunggu Verifikasi & Pembayaran DP)'],
      ['Total Estimasi Biaya', `Rp ${grandTotal.toLocaleString('id-ID')}`],
      ['Minimal Uang Muka (DP 50%)', `Rp ${Math.ceil(grandTotal * 0.5).toLocaleString('id-ID')}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 10 },
    bodyStyles: { fontSize: 9.5, cellPadding: 3.5 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 65, fillColor: [248, 250, 252] },
      1: { cellWidth: 'auto' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 12;

  if (submittedBookingId) {
    const verifyUrl = getDocumentVerificationUrl(submittedBookingId, 'booking');
    const qrDataUrl = await generateVerificationQRDataURL(verifyUrl);
    doc.addImage(qrDataUrl, 'PNG', margin, finalY, 32, 32);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Verifikasi Digital & Pelacakan Status:', margin + 37, finalY + 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      '1. Scan QR Code di samping untuk memverifikasi keaslian pengajuan secara real-time.\n' +
        '2. Anda juga dapat mengecek status & mengunggah bukti transfer melalui menu "Lacak Booking"\n' +
        `   di website menggunakan Nomor WhatsApp (${phone}) atau Kode #${bookingRefCode}.\n` +
        `3. Konfirmasi WA Admin Resmi: ${contactPhone || DEFAULT_ADMIN_WA_PHONE}`,
      margin + 37,
      finalY + 14
    );
  }

  const filename = buildPdfFilename([
    'E-Tiket',
    bookingRefCode,
    customerName || 'Warga',
    startDate || getLocalDateISO(),
  ]);
  applyPdfMetadata(doc, filename, `E-Tiket Reservasi ${bookingRefCode}`);
  doc.save(filename);
}
