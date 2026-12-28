import assert from 'node:assert/strict';
import {
  getLocalDateISO,
  getOffsetLocalDateISO,
  parseLocalDate,
  formatWitaDate,
  formatWitaDateTime,
} from '../src/lib/dateUtils';
import { PROFESSIONAL_SIGN_CODE_REGEX, generateSignToken } from '../src/lib/db';
import { resolveKwitansiDetails } from '../src/services/financePdfService';
import {
  toPublicScheduleDoc,
  getPublicScheduleDocId,
  buildBookingLookupKeys,
} from '../src/lib/publicSchedule';
import { isAllowedOrigin } from '../src/lib/apiSecurity';
import { getBookingPaymentSummary, MIN_DP_PERCENT } from '../src/lib/paymentUtils';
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
