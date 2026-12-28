import { formatWitaDate, getLocalDateISO, getLocalMonthKey } from './dateUtils';
import { getBookingPaymentSummary, BookingPaymentSummary } from './paymentUtils';

export interface RecurringExpenseTemplate {
  id: string;
  title: string;
  category: string;
  amount: number;
  expenseSource: 'ops' | 'dev';
}

export interface BankReconciliationRecord {
  bankBalance: number;
  bookBalance: number;
  diff: number;
  reconciledAt: string;
  note?: string;
}

export interface PendingReceivableItem {
  booking: any;
  summary: BookingPaymentSummary;
}

export const DEFAULT_RECURRING_EXPENSES: RecurringExpenseTemplate[] = [
  {
    id: 'rec_listrik',
    title: 'Listrik PLN / Token',
    category: 'listrik',
    amount: 200000,
    expenseSource: 'ops',
  },
  {
    id: 'rec_kebersihan',
    title: 'Kebersihan Gedung',
    category: 'kebersihan',
    amount: 150000,
    expenseSource: 'ops',
  },
  {
    id: 'rec_keamanan',
    title: 'Keamanan Lingkungan',
    category: 'kebersihan',
    amount: 100000,
    expenseSource: 'ops',
  },
  {
    id: 'rec_air',
    title: 'Air / PDAM',
    category: 'listrik',
    amount: 50000,
    expenseSource: 'ops',
  },
];

export function resolveRecurringTemplates(configRecurring: unknown): RecurringExpenseTemplate[] {
  if (Array.isArray(configRecurring)) {
    return configRecurring;
  }
  return DEFAULT_RECURRING_EXPENSES;
}

export function findRecurringMatchInMonth(
  template: RecurringExpenseTemplate,
  transactions: any[],
  monthKey: string = getLocalMonthKey()
): any | null {
  const titleNeedle = template.title.trim().toLowerCase();
  return (
    transactions.find((tx) => {
      if (tx?.type !== 'expense') return false;
      if (!String(tx?.date || '').startsWith(monthKey)) return false;
      if (tx?.recurringId && tx.recurringId === template.id) return true;
      if (titleNeedle && String(tx?.source || '').toLowerCase().includes(titleNeedle)) return true;
      return false;
    }) || null
  );
}

export function getPendingReceivables(bookings: any[]): {
  items: PendingReceivableItem[];
  totalRemaining: number;
} {
  const activeStatuses = new Set(['approved', 'dp_paid', 'paid']);
  const items: PendingReceivableItem[] = [];

  for (const booking of bookings || []) {
    if (!booking || !activeStatuses.has(String(booking.status || ''))) continue;
    const summary = getBookingPaymentSummary(booking);
    if (!summary.isPaid && summary.remainingAmount > 0) {
      items.push({ booking, summary });
    }
  }

  items.sort((a, b) => String(a.booking.startDate || '').localeCompare(String(b.booking.startDate || '')));
  const totalRemaining = items.reduce((sum, item) => sum + item.summary.remainingAmount, 0);

  return { items, totalRemaining };
}

export interface WhatsAppFinanceSummaryInput {
  totalOps: number;
  totalDevFund: number;
  receivablesTotal: number;
  receivablesCount: number;
  recurringPaidCount: number;
  recurringTotalCount: number;
  lastReconciliation?: BankReconciliationRecord | null;
  upcomingBookings: Array<{ startDate?: string; customerName?: string; purpose?: string }>;
  dateISO?: string;
}

export function buildWhatsAppFinanceSummary(input: WhatsAppFinanceSummaryInput): string {
  const dateISO = input.dateISO || getLocalDateISO();
  const dateLabel = formatWitaDate(dateISO, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const totalCash = Math.round(input.totalOps + input.totalDevFund);
  const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;

  const lines = [
    `*RINGKASAN KAS GSG HUNTAP TONDO 2*`,
    `Per ${dateLabel} (WITA)`,
    ``,
    `• *Total Saldo Buku*: ${fmt(totalCash)}`,
    `  - Dana Operasional: ${fmt(input.totalOps)}`,
    `  - Dana Cadangan: ${fmt(input.totalDevFund)}`,
    `• *Piutang Sewa Belum Lunas*: ${fmt(input.receivablesTotal)} (${input.receivablesCount} booking)`,
    `• *Tagihan Rutin Bulan Ini*: ${input.recurringPaidCount}/${input.recurringTotalCount} terbayar`,
  ];

  if (input.lastReconciliation?.reconciledAt) {
    const recStatus =
      input.lastReconciliation.diff === 0
        ? 'Klop'
        : `Selisih ${fmt(Math.abs(input.lastReconciliation.diff))}`;
    lines.push(
      `• *Cek Saldo Bank Terakhir*: ${formatWitaDate(input.lastReconciliation.reconciledAt, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })} (${recStatus})`
    );
  }

  if (input.upcomingBookings.length > 0) {
    lines.push(``, `*Jadwal Sewa Terdekat:*`);
    for (const b of input.upcomingBookings.slice(0, 3)) {
      const bDate = b.startDate
        ? formatWitaDate(b.startDate, { day: 'numeric', month: 'short' })
        : '-';
      lines.push(`- ${bDate}: ${b.customerName || 'Warga'} (${b.purpose || 'Acara'})`);
    }
  }

  lines.push(``, `_Dikirim dari Dashboard Pengurus GSG Huntap Tondo 2_`);
  return lines.join('\n');
}
