import { formatWitaDate, getLocalDateISO, getLocalMonthKey } from './dateUtils';
import { getBookingPaymentSummary, BookingPaymentSummary } from './paymentUtils';

export interface AutoCategoryRule {
  category: string;
  label: string;
  keywords: string[];
}

export const AUTO_CATEGORIES: AutoCategoryRule[] = [
  {
    category: 'listrik',
    label: 'Listrik',
    keywords: ['listrik', 'pln', 'token', 'pdam', 'air ', 'pam', 'pulsa '],
  },
  {
    category: 'sewa',
    label: 'Sewa Gedung',
    keywords: ['sewa ', 'sewa_gedung', 'booking', 'dp ', 'pelunasan', 'resepsi', 'wedding', 'nikah', 'wisuda', 'acara', 'gedung', 'down payment'],
  },
  {
    category: 'iuran',
    label: 'Sumbangan',
    keywords: ['iuran', 'sumbangan', 'donasi', 'sedekah', 'infak', 'zakat', 'celengan', 'asrama', 'bantuan'],
  },
  {
    category: 'kebersihan',
    label: 'Kebersihan & Keamanan',
    keywords: ['sapu', 'pel ', 'kemoceng', 'kebersihan', 'keamanan', 'satpam', 'ronda', 'makam', 'poskamling', 'tong sampah', 'sabun', 'detergen', 'wipol', 'pembersih', 'tisue', 'tisu', 'cleaning'],
  },
  {
    category: 'perbaikan',
    label: 'Perbaikan',
    keywords: ['cat ', 'renov', 'perbaikan', 'bocor', 'atap', 'genteng', 'tembok', 'semen', 'servis', 'service', 'kunci', 'engsel', 'tukang', 'las ', 'pipa', 'keramik', 'pintu', 'jendela', 'batu', 'pasir', 'gagang'],
  },
  {
    category: 'peralatan',
    label: 'Peralatan',
    keywords: ['meja', 'kursi', 'sound', 'proyektor', 'ac ', 'kipas', 'peralatan', 'lampu', 'kabel', 'piring', 'gelas', 'mic ', 'speaker', 'infocus', 'baterai', 'steker', 'colokan', 'terminal', 'perkakas', 'mesin'],
  },
];

const CATEGORY_LABELS: Record<string, string> = {
  sewa: 'Sewa Gedung',
  iuran: 'Sumbangan',
  listrik: 'Listrik',
  perbaikan: 'Perbaikan',
  peralatan: 'Peralatan',
  kebersihan: 'Kebersihan & Keamanan',
  keamanan: 'Kebersihan & Keamanan',
  umum: 'Lainnya',
};

export function displayCategory(cat?: string): string {
  if (!cat) return 'Lainnya';
  return CATEGORY_LABELS[cat] || cat;
}

export function formatRupiahInput(value: string): string {
  const clean = String(value || '').replace(/\D/g, '');
  if (!clean) return '';
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseRupiahInput(value: string): number {
  const clean = String(value || '').replace(/\D/g, '');
  return Number(clean) || 0;
}

export function generateUniqueReceiptNo(
  dateStr: string,
  txsList: Array<{ id?: string; receiptNo?: string }>,
  excludeId?: string | null
): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  const fallbackMonth = getLocalMonthKey().split('-');
  const year = parts[0] || fallbackMonth[0];
  const month = parts[1] || fallbackMonth[1];

  let seq = 1;
  let receiptNo = '';
  while (true) {
    receiptNo = `KW/${year}/${month}/${String(seq).padStart(3, '0')}`;
    const exists = txsList.some((t) => t.receiptNo === receiptNo && t.id !== excludeId);
    if (!exists) return receiptNo;
    seq++;
  }
}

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
    if (!booking || booking.isBlackout || !activeStatuses.has(String(booking.status || ''))) continue;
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
    `• *Total Uang Gedung Sekarang*: ${fmt(totalCash)}`,
    `  - Tabungan Gedung (disimpan): ${fmt(input.totalDevFund)}`,
    `  - Uang Operasional (siap pakai): ${fmt(input.totalOps)}`,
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

export const VALID_EVENT_STATUSES = ['approved', 'dp_paid', 'confirmed', 'completed'] as const;

export interface AnnualEventCounts {
  totalEvents: number;
  byMonth: number[]; // index 0 = Januari, index 11 = Desember
}

function normalizeEventKeyName(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\b(dp|uang muka|panjar|pelunasan|lunas|sisa|sewa|gedung|paket|serbaguna|pembayaran|bayar|cicilan|tahap\s*\d+)\b/gi, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function isRentIncomeTx(tx: any): boolean {
  if (!tx || tx.type !== 'income') return false;
  const cat = String(tx.category || '').toLowerCase();
  const src = String(tx.source || '');
  return cat === 'sewa' || /\bsewa\b/i.test(src);
}

/**
 * Counts events for a given year from both valid bookings and unlinked manual
 * rent income transactions (deduplicating DP/pelunasan & matching bookings).
 * Prioritizes `tx.eventDate` over `tx.date` for month placement and respects
 * explicit `tx.countAsEvent === false`.
 */
export function countAnnualEvents(
  year: string,
  bookings: any[],
  transactions: any[]
): AnnualEventCounts {
  const byMonth = Array(12).fill(0) as number[];
  const bookingKeys = new Set<string>();
  const bookingDates = new Set<string>();

  for (const b of bookings || []) {
    if (b?.isBlackout || !b?.startDate || !VALID_EVENT_STATUSES.includes(b.status)) continue;
    const startStr = String(b.startDate);
    if (!startStr.startsWith(year)) continue;
    const monthIdx = parseInt(startStr.slice(5, 7), 10) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      byMonth[monthIdx] += 1;
    }
    const d = startStr.slice(0, 10);
    bookingDates.add(d);
    const normCustomer = normalizeEventKeyName(b.customerName || '');
    const normPurpose = normalizeEventKeyName(b.purpose || '');
    if (normCustomer) bookingKeys.add(`${d}|${normCustomer}`);
    if (normPurpose) bookingKeys.add(`${d}|${normPurpose}`);
  }

  const seenManualKeys = new Set<string>();

  for (const t of transactions || []) {
    if (!isRentIncomeTx(t)) continue;
    if (t.countAsEvent === false) continue;
    if (t.bookingId && String(t.bookingId).trim() !== '') continue;

    const refDateRaw = String(t.eventDate || t.date || '').trim();
    if (!refDateRaw.startsWith(year)) continue;
    const refDate = refDateRaw.slice(0, 10);
    const monthIdx = parseInt(refDate.slice(5, 7), 10) - 1;
    if (monthIdx < 0 || monthIdx >= 12) continue;

    const normSrc = normalizeEventKeyName(t.source || '');

    // Explicitly flagged as a separate event by admin
    if (t.countAsEvent === true) {
      const explicitKey = `explicit|${t.id || `${refDate}|${normSrc}`}`;
      if (!seenManualKeys.has(explicitKey)) {
        seenManualKeys.add(explicitKey);
        byMonth[monthIdx] += 1;
      }
      continue;
    }

    // Legacy / auto-detected: skip if a valid booking already exists on same date & matching name/purpose
    if (bookingDates.has(refDate) && normSrc) {
      let matchesBooking = false;
      for (const bk of bookingKeys) {
        if (!bk.startsWith(`${refDate}|`)) continue;
        const bkName = bk.slice(refDate.length + 1);
        if (bkName && (normSrc.includes(bkName) || bkName.includes(normSrc))) {
          matchesBooking = true;
          break;
        }
      }
      if (matchesBooking) continue;
    }

    // Deduplicate DP + pelunasan entries sharing same date & normalized source
    const manualKey = normSrc ? `${refDate}|${normSrc}` : `id|${t.id || refDate}`;
    if (seenManualKeys.has(manualKey)) continue;
    seenManualKeys.add(manualKey);
    byMonth[monthIdx] += 1;
  }

  const totalEvents = byMonth.reduce((sum, n) => sum + n, 0);
  return { totalEvents, byMonth };
}
