import assert from 'node:assert/strict';
import {
  getLocalDateISO,
  getOffsetLocalDateISO,
  parseLocalDate,
  formatWitaDate,
  formatWitaDateTime,
  isDateRangeOverlap,
} from '../src/lib/dateUtils';
import { PROFESSIONAL_SIGN_CODE_REGEX, generateSignToken } from '../src/lib/db';
import { resolveKwitansiDetails } from '../src/services/financePdfService';
import {
  toPublicScheduleDoc,
  getPublicScheduleDocId,
  buildBookingLookupKeys,
} from '../src/lib/publicSchedule';
import { isAllowedOrigin } from '../src/lib/apiSecurity';
import {
  getBookingPaymentSummary,
  calculateCancellationRefund,
  getOverdueDpBookings,
  MIN_DP_PERCENT,
} from '../src/lib/paymentUtils';
import {
  DEFAULT_RECURRING_EXPENSES,
  displayCategory,
  findRecurringMatchInMonth,
  formatRupiahInput,
  generateUniqueReceiptNo,
  getPendingReceivables,
  parseRupiahInput,
  buildWhatsAppFinanceSummary,
  countAnnualEvents,
} from '../src/lib/financeUtils';
import { buildBackupPayload } from '../src/lib/backupUtils';
import { buildPdfFilename } from '../src/lib/filenameUtils';

// 1. WITA (GMT+8) boundary: 17:30 UTC on Dec 15 is 01:30 WITA on Dec 16
const utcEvening = new Date('2026-12-15T17:30:00.000Z');
assert.equal(getLocalDateISO(utcEvening), '2026-12-16');
assert.equal(getOffsetLocalDateISO(-1, utcEvening), '2026-12-15');
assert.ok(formatWitaDateTime(utcEvening, 'short').includes('01.30') || formatWitaDateTime(utcEvening, 'short').includes('01:30'));
assert.ok(formatWitaDateTime(utcEvening, 'short').endsWith('WITA'));

const parsedLocal = parseLocalDate('2026-12-26');
assert.equal(parsedLocal.getFullYear(), 2026);
assert.equal(parsedLocal.getMonth(), 11);
assert.equal(parsedLocal.getDate(), 26);

const dateOnlyFmt = formatWitaDate('2026-12-26');
assert.ok(dateOnlyFmt.includes('26') && dateOnlyFmt.includes('2026'));
const utcRolloverFmt = formatWitaDate('2026-12-15T17:30:00.000Z');
assert.ok(utcRolloverFmt.includes('16') && utcRolloverFmt.includes('2026'));

// 2. E-sign short code format & year anchoring
const code = generateSignToken('2027-02-10');
assert.match(code, PROFESSIONAL_SIGN_CODE_REGEX);
assert.ok(code.startsWith('GSG-2027-'));
assert.equal(code.length, 17);

// 3. Kwitansi payer & purpose extraction
const kw = resolveKwitansiDetails({
  type: 'income',
  source: 'Sewa: NIGHT RIDE (ADITYA)',
  organizerName: 'Beat Palu',
  notes: 'NIGHT RIDE',
  category: 'sewa',
  date: '2026-12-26',
});
assert.equal(kw.partyLabel, 'Diterima Dari');
assert.equal(kw.partyText, 'ADITYA — Beat Palu');
assert.equal(kw.purposeText, 'Sewa Gedung Serbaguna — NIGHT RIDE');
assert.equal(kw.dateLabel, 'Tanggal Kegiatan');

// 4. Public schedule PII stripping & private masking
const publicView: Record<string, unknown> = {
  ...toPublicScheduleDoc({
    id: 'booking-123456',
    startDate: '2026-12-26',
    status: 'approved',
    isPublic: true,
    purpose: 'Resepsi Warga',
    customerName: 'Budi Santoso',
    phone: '081234567890',
    amount: 500000,
    selectedInventory: { chair: 50, table: 5 },
    paymentProofUrl: 'https://example.com/proof.jpg',
    tenantSignatureDataUrl: 'data:image/png;base64,abc',
    signToken: 'GSG-2026-AAAAAAAA',
    hMinus1RemindedAt: '2026-12-25T08:00:00.000Z',
    handoverReport: { cleanlinessOk: true, notes: 'Aman', photoUrls: ['https://example.com/p1.jpg'] },
  }),
};
assert.equal(publicView.purpose, 'Resepsi Warga');
assert.equal('phone' in publicView, false);
assert.equal('paymentProofUrl' in publicView, false);
assert.equal('tenantSignatureDataUrl' in publicView, false);
assert.equal('signToken' in publicView, false);
assert.equal('amount' in publicView, false);
assert.equal('hMinus1RemindedAt' in publicView, false);
assert.equal('handoverReport' in publicView, false);
assert.deepEqual(publicView.selectedInventory, { chair: 50, table: 5 });

const privateView = toPublicScheduleDoc({
  startDate: '2026-12-27',
  isPublic: false,
  purpose: 'Acara Rahasia',
  customerName: 'Siti',
  organizerName: 'Keluarga Besar',
});
assert.equal(privateView.purpose, 'Acara Warga (Privat)');
assert.equal(privateView.customerName, 'Warga Huntap 2');
assert.equal(privateView.organizerName, '');

// 5. API Origin allowlist guard (strict allowlist + explicit Vercel host)
assert.equal(isAllowedOrigin('https://gsght2.vercel.app', null, { isProd: true }), true);
assert.equal(
  isAllowedOrigin('https://my-preview-deploy.vercel.app', null, {
    isProd: true,
    vercelHost: 'my-preview-deploy.vercel.app',
  }),
  true
);
assert.equal(isAllowedOrigin('https://gsght2-spoofed.vercel.app', null, { isProd: true }), false);
assert.equal(isAllowedOrigin('https://evil-attacker.com', null, { isProd: true }), false);
assert.equal(isAllowedOrigin(null, null, { isProd: true }), false);
assert.equal(isAllowedOrigin('http://localhost:5173', null, { isProd: false }), true);
assert.equal(isAllowedOrigin('http://localhost:5173', null, { isProd: true }), false);

// 6. Staged payment & minimal DP 50% calculations
assert.equal(MIN_DP_PERCENT, 50);
const unpaidPay = getBookingPaymentSummary({ amount: 500000, paymentStatus: 'unpaid' });
assert.equal(unpaidPay.minDpAmount, 250000);
assert.equal(unpaidPay.paidAmount, 0);
assert.equal(unpaidPay.remainingAmount, 500000);
assert.equal(unpaidPay.isPaid, false);
assert.equal(unpaidPay.isDpPaid, false);

const dpPay = getBookingPaymentSummary({ amount: 500000, paymentStatus: 'dp_paid', paidAmount: 250000 });
assert.equal(dpPay.isDpPaid, true);
assert.equal(dpPay.isPaid, false);
assert.equal(dpPay.remainingAmount, 250000);

const paidPay = getBookingPaymentSummary({ amount: 500000, paymentStatus: 'paid', paidAmount: 250000 });
assert.equal(paidPay.isPaid, true);
assert.equal(paidPay.paidAmount, 500000);
assert.equal(paidPay.remainingAmount, 0);

const clampedPay = getBookingPaymentSummary({ amount: 500000, paymentStatus: 'dp_paid', paidAmount: 999999 });
assert.equal(clampedPay.paidAmount, 500000);
assert.equal(clampedPay.isPaid, true);

// 7. Backup snapshot & handover PDF filename
const snap = buildBackupPayload({
  config: { heroTitle: 'GSG' },
  bookings: [{ id: 'b1' }],
  transactions: [{ id: 't1' }, { id: 't2' }],
  inventory: [],
  facilities: [{ id: 'f1' }],
  admins: [{ id: 'a1' }],
  exportedBy: 'admin@example.com',
});
assert.equal(snap.schemaVersion, 1);
assert.equal(snap.counts.bookings, 1);
assert.equal(snap.counts.transactions, 2);
assert.ok(snap.exportedAtWita.endsWith('WITA'));
assert.equal(
  buildPdfFilename(['Berita-Acara-H1', 'ABC12345', 'Budi Santoso', '2026-12-26']),
  'GSG-Tondo2_Berita-Acara-H1_ABC12345_Budi-Santoso_2026-12-26.pdf'
);

// 8. Pasal 3 cancellation refund rules
const rEarly = calculateCancellationRefund(
  { startDate: '2026-12-20', amount: 500000, paymentStatus: 'dp_paid', paidAmount: 250000 },
  '2026-12-10'
);
assert.equal(rEarly.daysBeforeEvent, 10);
assert.equal(rEarly.refundAmount, 125000);
assert.equal(rEarly.forfeitedAmount, 125000);

const rLate = calculateCancellationRefund(
  { startDate: '2026-12-20', amount: 500000, paymentStatus: 'dp_paid', paidAmount: 250000 },
  '2026-12-18'
);
assert.equal(rLate.daysBeforeEvent, 2);
assert.equal(rLate.refundAmount, 0);
assert.equal(rLate.forfeitedAmount, 250000);

const rUnpaid = calculateCancellationRefund(
  { startDate: '2026-12-20', amount: 500000, paymentStatus: 'unpaid', paidAmount: 0 },
  '2026-12-10'
);
assert.equal(rUnpaid.refundAmount, 0);
assert.equal(rUnpaid.forfeitedAmount, 0);

// 8b. Overdue DP (Pasal 3: 3 days after approval)
const overdue = getOverdueDpBookings(
  [
    { id: 'od1', status: 'approved', startDate: '2027-01-10', paymentStatus: 'unpaid', paidAmount: 0, approvedAt: '2026-12-20T09:00:00.000Z' },
    { id: 'od2', status: 'approved', startDate: '2027-01-10', paymentStatus: 'unpaid', paidAmount: 0, approvedAt: '2026-12-29T09:00:00.000Z' },
    { id: 'od3', status: 'approved', startDate: '2027-01-10', paymentStatus: 'dp_paid', paidAmount: 250000, approvedAt: '2026-12-20T09:00:00.000Z' },
    { id: 'od4', status: 'approved', startDate: '2027-01-10', paymentStatus: 'unpaid', paidAmount: 0, approvedAt: '2026-12-20T09:00:00.000Z', isBlackout: true },
  ],
  '2026-12-30',
  3
);
assert.equal(overdue.length, 1);
assert.equal(overdue[0].booking.id, 'od1');
assert.equal(overdue[0].daysSinceApproved, 10);

// 8c. Multi-day date range overlap checks
assert.equal(isDateRangeOverlap('2026-12-20', '2026-12-22', '2026-12-21', '2026-12-21'), true);
assert.equal(isDateRangeOverlap('2026-12-20', '2026-12-22', '2026-12-22', '2026-12-25'), true);
assert.equal(isDateRangeOverlap('2026-12-20', '2026-12-22', '2026-12-23', '2026-12-24'), false);
assert.equal(isDateRangeOverlap('2026-12-20', undefined, '2026-12-20', undefined), true);
assert.equal(isDateRangeOverlap('2026-12-20', undefined, '2026-12-21', undefined), false);

// 9. Finance helpers: recurring expense matching & pending receivables
const matchedRec = findRecurringMatchInMonth(
  DEFAULT_RECURRING_EXPENSES[0],
  [
    { id: 't1', type: 'expense', date: '2026-12-05', source: 'Listrik PLN / Token - Des 2026', amount: -200000 },
    { id: 't2', type: 'income', date: '2026-12-06', source: 'Listrik PLN / Token', amount: 200000 },
  ],
  '2026-12'
);
assert.equal(matchedRec?.id, 't1');
assert.equal(findRecurringMatchInMonth(DEFAULT_RECURRING_EXPENSES[1], [{ id: 't1', type: 'expense', date: '2026-11-05', source: 'Kebersihan Gedung', amount: -150000 }], '2026-12'), null);

const receivables = getPendingReceivables([
  { id: 'b1', status: 'approved', startDate: '2026-12-30', amount: 500000, paymentStatus: 'unpaid', paidAmount: 0 },
  { id: 'b2', status: 'dp_paid', startDate: '2026-12-20', amount: 600000, paymentStatus: 'dp_paid', paidAmount: 300000 },
  { id: 'b3', status: 'approved', startDate: '2026-12-18', amount: 400000, paymentStatus: 'paid', paidAmount: 400000 },
  { id: 'b4', status: 'rejected', startDate: '2026-12-15', amount: 400000, paymentStatus: 'unpaid', paidAmount: 0 },
]);
assert.equal(receivables.items.length, 2);
assert.equal(receivables.items[0].booking.id, 'b2');
assert.equal(receivables.totalRemaining, 800000);

const waSummary = buildWhatsAppFinanceSummary({
  totalOps: 1500000,
  totalDevFund: 500000,
  receivablesTotal: 800000,
  receivablesCount: 2,
  recurringPaidCount: 3,
  recurringTotalCount: 4,
  lastReconciliation: {
    bankBalance: 2000000,
    bookBalance: 2000000,
    diff: 0,
    reconciledAt: '2026-12-28T09:00:00.000Z',
  },
  upcomingBookings: [{ startDate: '2026-12-30', customerName: 'Budi', purpose: 'Arisan' }],
  dateISO: '2026-12-29',
});
assert.ok(waSummary.includes('Rp 2.000.000'));
assert.ok(waSummary.includes('3/4 terbayar'));
assert.ok(waSummary.includes('(Klop)'));
assert.ok(waSummary.includes('Budi'));

// 10. Centralized finance formatting & receipt numbering helpers
assert.equal(displayCategory('kebersihan'), 'Kebersihan & Keamanan');
assert.equal(displayCategory('custom_cat'), 'custom_cat');
assert.equal(formatRupiahInput('1250000'), '1.250.000');
assert.equal(parseRupiahInput('Rp 1.250.000'), 1250000);
assert.equal(
  generateUniqueReceiptNo('2026-12-30', [
    { id: '1', receiptNo: 'KW/2026/12/001' },
    { id: '2', receiptNo: 'KW/2026/12/002' },
  ]),
  'KW/2026/12/003'
);
assert.equal(
  generateUniqueReceiptNo('2026-12-30', [{ id: '1', receiptNo: 'KW/2026/12/001' }], '1'),
  'KW/2026/12/001'
);

// 11. Annual event counting (bookings + unlinked manual rent, deduplicated)
const eventCounts = countAnnualEvents(
  '2026',
  [
    { id: 'b1', startDate: '2026-05-10', status: 'completed', customerName: 'Pak Budi', purpose: 'Akikah' },
    { id: 'b2', startDate: '2026-05-20', status: 'approved', isBlackout: true, customerName: 'Tutup', purpose: 'Renovasi' },
    { id: 'b3', startDate: '2026-12-05', status: 'confirmed', customerName: 'Ibu Sari', purpose: 'Resepsi' },
    { id: 'b4', startDate: '2026-07-01', status: 'cancelled', customerName: 'Pak Ali', purpose: 'Rapat' },
  ],
  [
    // Linked booking tx -> must NOT double-count
    { id: 't1', type: 'income', category: 'sewa', date: '2026-05-02', eventDate: '2026-05-10', bookingId: 'b1', source: 'Sewa: Akikah (Pak Budi)' },
    // Unlinked manual DP + pelunasan for same eventDate + source -> counts as 1 (April)
    { id: 't2', type: 'income', category: 'sewa', date: '2026-04-01', eventDate: '2026-04-15', source: 'DP Sewa Ibu Rina' },
    { id: 't3', type: 'income', category: 'sewa', date: '2026-04-10', eventDate: '2026-04-15', source: 'Pelunasan Sewa Ibu Rina' },
    // Unlinked manual matching existing booking date + name -> must NOT double-count
    { id: 't4', type: 'income', category: 'sewa', date: '2026-12-01', eventDate: '2026-12-05', source: 'Sewa Ibu Sari' },
    // Unlinked manual explicitly excluded -> must NOT count
    { id: 't5', type: 'income', category: 'sewa', date: '2026-11-05', source: 'Pelunasan Sewa Lain', countAsEvent: false },
    // Unlinked manual explicitly counted -> counts as 1 (November)
    { id: 't6', type: 'income', category: 'sewa', date: '2026-11-12', source: 'Sewa Aula Pak Dedi', countAsEvent: true },
    // Donation / non-rent -> must NOT count
    { id: 't7', type: 'income', category: 'iuran', date: '2026-06-05', source: 'Donasi Warga' },
  ]
);
assert.equal(eventCounts.byMonth[3], 1); // April (DP+pelunasan collapsed to 1)
assert.equal(eventCounts.byMonth[4], 1); // May (b1 only, blackout excluded, t1 skipped)
assert.equal(eventCounts.byMonth[10], 1); // November (t6 only, t5 excluded)
assert.equal(eventCounts.byMonth[11], 1); // December (b3 only, t4 deduplicated)
assert.equal(eventCounts.totalEvents, 4);

async function runAsyncChecks() {
  const schedId = await getPublicScheduleDocId('booking-123456');
  assert.match(schedId, /^sched_[a-f0-9]{64}$/);
  assert.equal(schedId.includes('booking-123456'), false);
  const keys = await buildBookingLookupKeys('abcDEF123456', '0812-3456-7890');
  assert.ok(keys.includes('ref_123456'));
  assert.ok(keys.includes('ref_ABCDEF12'));
  assert.ok(keys.some((k) => k.startsWith('phone_') && k.length === 70));
  console.log('verify-core: all assertions passed');
}

void runAsyncChecks();
