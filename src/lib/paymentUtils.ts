/**
 * Single source of truth for rental down-payment (DP 50%) and staged settlement calculations.
 */

export const MIN_DP_PERCENT = 50;
export const MIN_DP_RATE = 0.5;

export type BookingPaymentStatus = 'unpaid' | 'verifying' | 'dp_paid' | 'paid';

export interface BookingPaymentSummary {
  totalAmount: number;
  minDpAmount: number;
  paidAmount: number;
  remainingAmount: number;
  isPaid: boolean;
  isDpPaid: boolean;
  isVerifying: boolean;
  status: BookingPaymentStatus;
}

export function getBookingPaymentSummary(booking: any): BookingPaymentSummary {
  const totalAmount = Math.max(0, Math.round(Number(booking?.amount) || 0));
  const minDpAmount = Math.round(totalAmount * MIN_DP_RATE);
  const rawStatus = String(booking?.paymentStatus || 'unpaid');
  const rawPaid = Math.max(0, Math.round(Number(booking?.paidAmount) || 0));

  const isExplicitPaid = rawStatus === 'paid' || booking?.status === 'paid';
  const paidAmount = isExplicitPaid
    ? Math.max(rawPaid, totalAmount)
    : totalAmount > 0
      ? Math.min(rawPaid, totalAmount)
      : rawPaid;

  const remainingAmount = Math.max(0, totalAmount - paidAmount);
  const isPaid = isExplicitPaid || (totalAmount > 0 && remainingAmount === 0);
  const isVerifying = !isPaid && rawStatus === 'verifying';
  const isDpPaid = !isPaid && (rawStatus === 'dp_paid' || paidAmount > 0);

  const status: BookingPaymentStatus = isPaid
    ? 'paid'
    : isVerifying
      ? 'verifying'
      : isDpPaid
        ? 'dp_paid'
        : 'unpaid';

  return {
    totalAmount,
    minDpAmount,
    paidAmount,
    remainingAmount,
    isPaid,
    isDpPaid,
    isVerifying,
    status,
  };
}

export function getPaymentStatusLabel(status?: string): string {
  switch (status) {
    case 'paid':
      return 'Lunas';
    case 'dp_paid':
      return 'DP Masuk';
    case 'verifying':
      return 'Verifikasi Bukti';
    default:
      return 'Belum Bayar';
  }
}
