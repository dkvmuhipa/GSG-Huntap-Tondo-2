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

console.log('verify-core: all assertions passed');
