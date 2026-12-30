import { PROFESSIONAL_SIGN_CODE_REGEX } from './db';
import { getBookingPaymentSummary, MIN_DP_PERCENT } from './paymentUtils';
import { formatWitaDate, formatWitaTodayLong } from './dateUtils';

/**
 * WhatsApp Generator & Automation Utility for GSG Huntap Tondo 2
 */

export function formatWhatsAppPhoneNumber(phone: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    return `62${cleaned.slice(1)}`;
  }
  if (cleaned.startsWith('62')) {
    return cleaned;
  }
  return `62${cleaned}`;
}

export const DEFAULT_ADMIN_WA_PHONE = '+62 823-4449-7475';

export function formatWaNumber(rawPhone?: string): string {
  return formatWhatsAppPhoneNumber(rawPhone || '') || formatWhatsAppPhoneNumber(DEFAULT_ADMIN_WA_PHONE);
}

export function createWhatsAppUrl(phone: string, text: string): string {
  const formattedPhone = formatWhatsAppPhoneNumber(phone);
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}`;
}

export function generateRescheduleMessage(
  booking: any,
  oldStartDate: string,
  newStartDate: string,
  newEndDate?: string,
  reason?: string
): string {
  const customerName = booking.customerName || 'Bapak/Ibu';
  const oldFmt = oldStartDate
    ? formatWitaDate(oldStartDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '-';
  const newStartFmt = newStartDate
    ? formatWitaDate(newStartDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '-';
  const dateLine =
    newEndDate && newEndDate !== newStartDate
      ? `${newStartFmt} s.d. ${formatWitaDate(newEndDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`
      : newStartFmt;

  return `*PEMBERITAHUAN PERUBAHAN JADWAL (RESCHEDULE)*
*Gedung Serbaguna Huntap Tondo 2*
----------------------------------------
Yth. *${customerName}*,

Perubahan jadwal reservasi Anda telah *BERHASIL DIPROSES* dan tercatat pada kalender resmi pengurus:

📋 *Rincian Perubahan:*
• No. Registrasi: #${booking.id?.substring(0, 8).toUpperCase()}
• Keperluan: ${booking.purpose || 'Acara'}
• Jadwal Lama: ~${oldFmt}~
• *Jadwal Baru: ${dateLine}*${reason?.trim() ? `\n• Catatan: ${reason.trim()}` : ''}

Status pembayaran dan dokumen Anda tetap berlaku mengikuti jadwal baru ini. Terima kasih atas konfirmasinya.

Salam hangat,
*Pengurus Gedung Serbaguna Huntap Tondo 2*`;
}

export function generateBookingApprovalMessage(booking: any, config?: any): string {
  const customerName = booking.customerName || 'Bapak/Ibu';
  const purpose = booking.purpose || 'Acara Warga';
  const dateStr = booking.startDate 
    ? formatWitaDate(booking.startDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '-';
  const totalAmount = Number(booking.amount || 0).toLocaleString('id-ID');
  const contactName = config?.reportBendaharaName || 'Pengurus GSG';

  return `*KONFIRMASI PERSETUJUAN RESERVASI GEDUNG*
*Gedung Serbaguna Huntap Tondo 2*
----------------------------------------
Yth. *${customerName}*,

Permohonan sewa Gedung Serbaguna Huntap Tondo 2 telah *DISETUJUI* oleh pengurus.

📋 *Rincian Reservasi:*
• No. Registrasi: #${booking.id?.substring(0, 8).toUpperCase()}
• Keperluan: ${purpose}
• Tanggal Pelaksanaan: *${dateStr}*
• Paket / Fasilitas: ${booking.packageTitle || booking.packageName || 'Paket Standar'}
• Total Biaya Sewa: *Rp ${totalAmount}*
• Minimal Uang Muka (DP ${MIN_DP_PERCENT}%): *Rp ${getBookingPaymentSummary(booking).minDpAmount.toLocaleString('id-ID')}*
• Status Pembayaran: *${(() => {
    const p = getBookingPaymentSummary(booking);
    if (p.isPaid) return 'LUNAS';
    if (p.isDpPaid) return `DP MASUK (Sisa Rp ${p.remainingAmount.toLocaleString('id-ID')})`;
    return `MENUNGGU DP MIN. ${MIN_DP_PERCENT}%`;
  })()}*

Silakan simpan konfirmasi ini sebagai bukti reservasi resmi Anda. Untuk informasi teknis atau koordinasi kebersihan/tata ruang, silakan hubungi pengurus.

Terima kasih,
*Pengurus GSG Huntap Tondo 2*
_${contactName}_`;
}

export function generatePaymentReminderMessage(booking: any, config?: any): string {
  const customerName = booking.customerName || 'Bapak/Ibu';
  const dateStr = booking.startDate 
    ? formatWitaDate(booking.startDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '-';
  const pay = getBookingPaymentSummary(booking);
  const totalAmount = pay.totalAmount.toLocaleString('id-ID');
  const bankAccount =
    config?.bankAccountInfo?.trim() ||
    (config?.bankAccountNumber
      ? `${config?.bankName || 'Bank'} ${config.bankAccountNumber}${config?.bankAccountName ? ` a.n. ${config.bankAccountName}` : ''}`
      : 'Hubungi pengurus untuk nomor rekening resmi');
  const billLine = pay.isDpPaid
    ? `💰 *Sudah Masuk (DP):* Rp ${pay.paidAmount.toLocaleString('id-ID')}\n💳 *Sisa Pelunasan:* *Rp ${pay.remainingAmount.toLocaleString('id-ID')}*`
    : `💰 *Total Biaya Sewa:* Rp ${totalAmount}\n💳 *Minimal DP (${MIN_DP_PERCENT}%):* *Rp ${pay.minDpAmount.toLocaleString('id-ID')}*`;

  return `*PENGINGAT PEMBAYARAN SEWA GEDUNG*
*Gedung Serbaguna Huntap Tondo 2*
----------------------------------------
Halo *${customerName}*,

Semoga sehat selalu. Kami menginformasikan perihal jadwal acara Anda di GSG Huntap Tondo 2:

📅 *Tanggal Acara:* ${dateStr}
🎯 *Keperluan:* ${booking.purpose || '-'}
${billLine}

Pembayaran dapat disalurkan melalui transfer ke rekening resmi pengurus:
🏦 *${bankAccount}*

Mohon kirimkan bukti transfer setelah pembayaran dilakukan agar status reservasi Anda dapat segera diperbarui.

Terima kasih atas kerja samanya,
*Administrasi Keuangan GSG Huntap Tondo 2*`;
}

export function generatePaymentReceiptMessage(booking: any, config?: any): string {
  const customerName = booking.customerName || 'Bapak/Ibu';
  const pay = getBookingPaymentSummary(booking);
  const totalAmount = pay.totalAmount.toLocaleString('id-ID');
  const paidAmount = pay.paidAmount.toLocaleString('id-ID');
  const remainingAmount = pay.remainingAmount.toLocaleString('id-ID');
  const dateStr = booking.startDate 
    ? formatWitaDate(booking.startDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '-';
  const todayStr = formatWitaTodayLong();

  if (pay.isDpPaid) {
    return `*TANDA TERIMA UANG MUKA (DP)*
*Gedung Serbaguna Huntap Tondo 2*
----------------------------------------
Yth. *${customerName}*,

Pembayaran Uang Muka (DP) sewa Gedung Serbaguna Huntap Tondo 2 telah *KAMI TERIMA & DIVERIFIKASI*.

🧾 *Rincian Pembayaran:*
• No. Registrasi: #${booking.id?.substring(0, 8).toUpperCase()}
• Tanggal Catat: ${todayStr}
• Tanggal Acara: *${dateStr}*
• Total Biaya Sewa: Rp ${totalAmount}
• DP Diterima: *Rp ${paidAmount}*
• Sisa Pelunasan: *Rp ${remainingAmount}*
• Status: *DP DITERIMA (JADWAL TERKUNCI)*

Mohon selesaikan sisa pelunasan sebelum hari pelaksanaan acara. Terima kasih atas kepercayaan Anda.

Salam hangat,
*Bendahara & Pengurus GSG Huntap Tondo 2*`;
  }

  return `*BUKTI PEMBAYARAN SEWA RESMI*
*Gedung Serbaguna Huntap Tondo 2*
----------------------------------------
Yth. *${customerName}*,

Pembayaran sewa Gedung Serbaguna Huntap Tondo 2 telah *KAMI TERIMA & DIVERIFIKASI*.

🧾 *Tanda Terima Digital:*
• No. Registrasi: #${booking.id?.substring(0, 8).toUpperCase()}
• Tanggal Bayar: ${todayStr}
• Tanggal Acara: *${dateStr}*
• Jumlah Pembayaran: *Rp ${totalAmount}*
• Status: *LUNAS (SAH)*

Jadwal Anda telah terkunci 100% di sistem kalender pengurus. Terima kasih telah mempercayakan acara Anda di Gedung Serbaguna Huntap Tondo 2.

Salam hangat,
*Bendahara & Pengurus GSG Huntap Tondo 2*`;
}

export function generateHMinus1ReminderMessage(booking: any, config?: any): string {
  const customerName = booking.customerName || 'Bapak/Ibu';
  const purpose = booking.purpose || 'Acara';
  const dateStr = booking.startDate 
    ? formatWitaDate(booking.startDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : 'Besok';
  const contactName = config?.reportBendaharaName || 'Pengurus GSG Huntap Tondo 2';
  const contactPhone = config?.contactPhone || DEFAULT_ADMIN_WA_PHONE;
  const pay = getBookingPaymentSummary(booking);
  const paymentStatusText = pay.isPaid
    ? 'LUNAS (SAH) ✅'
    : pay.isDpPaid
      ? `DP MASUK · SISA PELUNASAN Rp ${pay.remainingAmount.toLocaleString('id-ID')} ⚠️`
      : `BELUM LUNAS (Rp ${pay.totalAmount.toLocaleString('id-ID')}) ⚠️`;

  return `🔔 *PENGINGAT H-1 PELAKSANAAN ACARA*
*Gedung Serbaguna Huntap Tondo 2*
----------------------------------------
Yth. *${customerName}*,

Mengingatkan kembali bahwa jadwal penggunaan Gedung Serbaguna Huntap Tondo 2 untuk acara Anda adalah *BESOK*:

📋 *Detail Acara:*
• Keperluan: *${purpose}*
• Tanggal: *${dateStr}*
• Waktu: ${booking.startTime || '08:00'} - ${booking.endTime || 'Selesai'} WITA
• Paket: ${booking.packageTitle || booking.packageName || 'Standar'}
• Status Pembayaran: *${paymentStatusText}*

🔑 *Instruksi Serah Terima & Ketertiban:*
1. Serah terima kunci dan pengecekan kelistrikan dapat dilakukan mulai pagi hari via pengurus.
2. Dilarang merusak dinding/fasilitas dan harap menjaga kebersihan selama & setelah acara.
3. Narahubung Pengurus Lapangan: *${contactName}* (${contactPhone}).

Semoga acara Anda besok berjalan lancar, tertib, dan berkah.

Terima kasih,
*Pengurus GSG Huntap Tondo 2*`;
}

export function getContractSignUrl(bookingId: string, signToken: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://gsg-huntap-tondo-2.web.app';
  const cleanToken = (signToken || '').trim().toUpperCase();
  if (PROFESSIONAL_SIGN_CODE_REGEX.test(cleanToken)) {
    return `${origin}/ttd/${encodeURIComponent(cleanToken)}`;
  }
  return `${origin}/sign/${encodeURIComponent(bookingId)}?token=${encodeURIComponent(signToken)}`;
}

export function generateContractSignMessage(
  booking: any,
  signUrl: string,
  config?: any
): string {
  const customerName = booking.customerName || 'Bapak/Ibu';
  const purpose = booking.purpose || 'Acara Warga';
  const dateStr = booking.startDate
    ? formatWitaDate(booking.startDate, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';
  const packageDisplay =
    booking.receiptItemDescription?.trim() ||
    booking.packageTitle ||
    booking.packageName ||
    config?.receiptDefaultPackageName ||
    'Paket Standar';
  const totalAmount = Number(booking.amount || 0).toLocaleString('id-ID');
  const contactName = config?.reportBendaharaName || 'Pengurus GSG Huntap Tondo 2';

  return `✍️ *PERSETUJUAN & TANDA TANGAN DIGITAL KONTRAK SEWA*
*Gedung Serbaguna Huntap Tondo 2*
----------------------------------------
Yth. *${customerName}*,

Mohon kesediaannya untuk membaca dan menandatangani secara elektronik *Surat Perjanjian Sewa-Menyewa Fasilitas Gedung* berikut:

📋 *Ringkasan Perjanjian:*
• Keperluan: *${purpose}*
• Paket: ${packageDisplay}
• Tanggal Acara: *${dateStr}*
• Total Biaya Sewa: *Rp ${totalAmount}*

🔗 *Tautan Tanda Tangan Elektronik:*
${signUrl}

🔒 *Petunjuk Singkat:*
1. Buka tautan di atas melalui browser HP Anda.
2. Masukkan *4 digit terakhir nomor WhatsApp* yang terdaftar sebagai verifikasi keamanan.
3. Coretkan tanda tangan di kotak kanvas lalu klik *Setujui & Tandatangani*.
4. Setelah selesai, PDF Surat Perjanjian bertanda tangan lengkap kedua pihak dapat langsung diunduh.

Terima kasih atas kerja samanya,
*${contactName}*`;
}

