/**
 * Public-safe schedule projection and hashed lookup keys for bookings.
 * Strips all PII (phone numbers, payment proof URLs, signatures, amounts, tokens)
 * so unauthenticated visitors never receive private citizen data.
 */

export interface PublicScheduleDoc {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  status: string;
  isPublic: boolean;
  purpose: string;
  customerName: string;
  packageTitle: string;
  packageName: string;
  organizerName: string;
  organizerType: string;
  facilityId: string;
  selectedInventory: Record<string, number>;
}

function sanitizeInventoryMap(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const qty = Number(val);
    if (Number.isFinite(qty) && qty > 0) {
      result[String(key)] = Math.floor(qty);
    }
  }
  return result;
}

export function toPublicScheduleDoc(booking: any): PublicScheduleDoc {
  const isPublic = booking?.isPublic !== false;
  const pkgTitle = String(booking?.packageTitle || booking?.packageName || '');
  const pkgName = String(booking?.packageName || booking?.packageTitle || '');
  return {
    startDate: String(booking?.startDate || ''),
    endDate: String(booking?.endDate || booking?.startDate || ''),
    startTime: String(booking?.startTime || '08:00'),
    endTime: String(booking?.endTime || '17:00'),
    status: String(booking?.status || 'pending'),
    isPublic,
    purpose: isPublic ? String(booking?.purpose || '') : 'Acara Warga (Privat)',
    customerName: isPublic ? String(booking?.customerName || '') : 'Warga Huntap 2',
    packageTitle: pkgTitle,
    packageName: pkgName,
    organizerName: isPublic ? String(booking?.organizerName || booking?.organization || '') : '',
    organizerType: isPublic ? String(booking?.organizerType || '') : 'Privat',
    facilityId: String(booking?.facilityId || ''),
    selectedInventory: sanitizeInventoryMap(booking?.selectedInventory),
  };
}

export function normalizePhoneForLookup(raw: string | null | undefined): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export async function sha256Hex(input: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto API is unavailable for SHA-256');
  }
  const encoded = new TextEncoder().encode(input);
  const digest = await subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function getPublicScheduleDocId(bookingId: string): Promise<string> {
  const hash = await sha256Hex(`schedule:${String(bookingId || '').trim()}`);
  return `sched_${hash}`;
}

export async function buildBookingLookupKeys(
  bookingId: string,
  phone?: string | null
): Promise<string[]> {
  const keys = new Set<string>();
  const idUpper = String(bookingId || '').trim().toUpperCase();
  if (idUpper.length >= 6) {
    keys.add(`ref_${idUpper.slice(-6)}`);
  }
  if (idUpper.length >= 8) {
    keys.add(`ref_${idUpper.slice(0, 8)}`);
  }
  const normalizedPhone = normalizePhoneForLookup(phone);
  if (normalizedPhone.length >= 8) {
    const hash = await sha256Hex(normalizedPhone);
    keys.add(`phone_${hash}`);
  }
  return Array.from(keys);
}
