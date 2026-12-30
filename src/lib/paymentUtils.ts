import { getLocalDateISO, parseLocalDate } from './dateUtils';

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

export interface CancellationRefundCalculation {
  daysBeforeEvent: number;
  paidAmount: number;
  refundRate: number;
  refundAmount: number;
  forfeitedAmount: number;
  policyLabel: string;
}

/**
 * Calculates cancellation refund recommendation per Pasal 3 of the rental contract:
 * - >= H-7: 50% refund of amount paid
 * - < H-3: 0% refund (forfeited)
 * - H-3 to H-6: 0% default (admin discretion)
 */
export function calculateCancellationRefund(
  booking: any,
  cancelDateISO: string = getLocalDateISO()
): CancellationRefundCalculation {
  const { paidAmount } = getBookingPaymentSummary(booking);
  const cancelDate = parseLocalDate(cancelDateISO);
  const eventDate = booking?.startDate ? parseLocalDate(booking.startDate) : cancelDate;
  const daysBeforeEvent = Math.round(
    (eventDate.getTime() - cancelDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (paidAmount <= 0) {
    return {
      daysBeforeEvent,
      paidAmount: 0,
      refundRate: 0,
      refundAmount: 0,
      forfeitedAmount: 0,
      policyLabel: 'Belum ada pembayaran masuk',
    };
  }

  if (daysBeforeEvent >= 7) {
    const refundAmount = Math.round(paidAmount * 0.5);
    return {
      daysBeforeEvent,
      paidAmount,
      refundRate: 0.5,
      refundAmount,
      forfeitedAmount: paidAmount - refundAmount,
      policyLabel: 'Pembatalan ≥ H-7 (Refund 50% dari dana masuk)',
    };
  }

  if (daysBeforeEvent < 3) {
    return {
      daysBeforeEvent,
      paidAmount,
      refundRate: 0,
      refundAmount: 0,
      forfeitedAmount: paidAmount,
      policyLabel: 'Pembatalan < H-3 (DP/pembayaran hangus sesuai Pasal 3)',
    };
  }

  return {
    daysBeforeEvent,
    paidAmount,
    refundRate: 0,
    refundAmount: 0,
    forfeitedAmount: paidAmount,
    policyLabel: 'Pembatalan H-3 s.d. H-6 (Sesuai kebijakan pengurus)',
  };
}

export interface OverdueDpBooking {
  booking: any;
  daysSinceApproved: number;
}

function toTimestampDateISO(val: any): string | null {
  if (!val) return null;
  if (typeof val === 'string') return getLocalDateISO(parseLocalDate(val));
  if (typeof val?.toDate === 'function') return getLocalDateISO(val.toDate());
  if (typeof val?.seconds === 'number') return getLocalDateISO(new Date(val.seconds * 1000));
  if (val instanceof Date) return getLocalDateISO(val);
  return null;
}

/**
 * Finds approved, unpaid, non-blackout bookings that have exceeded the Pasal 3 DP window (default 3 days).
 */
export function getOverdueDpBookings(
  bookings: any[],
  todayISO: string = getLocalDateISO(),
  maxDays: number = 3
): OverdueDpBooking[] {
  const today = parseLocalDate(todayISO);
  const result: OverdueDpBooking[] = [];

  for (const booking of bookings || []) {
    if (!booking || booking.isBlackout) continue;
    if (booking.status !== 'approved') continue;
    if (booking.startDate && booking.startDate < todayISO) continue;
    const summary = getBookingPaymentSummary(booking);
    if (summary.status !== 'unpaid' || summary.paidAmount > 0) continue;

    const refISO = toTimestampDateISO(booking.approvedAt) || toTimestampDateISO(booking.createdAt);
    if (!refISO) continue;
    const daysSinceApproved = Math.round(
      (today.getTime() - parseLocalDate(refISO).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSinceApproved >= maxDays) {
      result.push({ booking, daysSinceApproved });
    }
  }

  return result.sort((a, b) => b.daysSinceApproved - a.daysSinceApproved);
}
