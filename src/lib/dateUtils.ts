/**
 * Timezone-safe date utilities locked to WITA (Asia/Makassar, GMT+8).
 * Ensures Palu local dates and timestamps render accurately regardless of client/server timezone.
 */

export const WITA_TIMEZONE = 'Asia/Makassar';

export function getLocalDateISO(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: WITA_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback below if Intl timeZone is unavailable
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalMonthKey(date: Date = new Date()): string {
  return getLocalDateISO(date).slice(0, 7);
}

export function getOffsetLocalDateISO(daysOffset: number, baseDate: Date = new Date()): string {
  const baseISO = getLocalDateISO(baseDate);
  const d = parseLocalDate(baseISO);
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    return new Date(year, month, day);
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function formatWitaDate(
  value: Date | string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }
): string {
  try {
    if (typeof value === 'string') {
      const isoOnly = /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
      if (isoOnly) {
        return parseLocalDate(value).toLocaleDateString('id-ID', options);
      }
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) return value;
      return parsed.toLocaleDateString('id-ID', { ...options, timeZone: WITA_TIMEZONE });
    }
    if (Number.isNaN(value.getTime())) return '-';
    return value.toLocaleDateString('id-ID', { ...options, timeZone: WITA_TIMEZONE });
  } catch {
    return typeof value === 'string' ? value : '-';
  }
}

export function formatWitaDateTime(
  value: Date | string,
  monthStyle: 'short' | 'long' = 'short'
): string {
  try {
    const parsed = typeof value === 'string' ? new Date(value) : value;
    if (Number.isNaN(parsed.getTime())) {
      return typeof value === 'string' ? value : '-';
    }
    const formatted = parsed.toLocaleString('id-ID', {
      timeZone: WITA_TIMEZONE,
      day: '2-digit',
      month: monthStyle,
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${formatted} WITA`;
  } catch {
    return typeof value === 'string' ? value : '-';
  }
}

export function formatWitaTodayLong(): string {
  return formatWitaDate(new Date(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function maskPhoneNumber(phone: string | null | undefined): string {
  const raw = String(phone || '').trim();
  if (!raw) return '-';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7) return raw;
  const localDigits = digits.startsWith('62') ? '0' + digits.slice(2) : digits;
  const prefix = localDigits.slice(0, 4);
  const suffix = localDigits.slice(-4);
  return `${prefix}-****-${suffix}`;
}

/**
 * Checks whether two ISO date ranges ([startA..endA] and [startB..endB]) overlap inclusively.
 * Missing end dates default to their corresponding start dates.
 */
export function isDateRangeOverlap(
  startA: string | undefined | null,
  endA: string | undefined | null,
  startB: string | undefined | null,
  endB: string | undefined | null
): boolean {
  if (!startA || !startB) return false;
  const a0 = startA.trim().slice(0, 10);
  const a1Raw = (endA || startA).trim().slice(0, 10);
  const a1 = a1Raw >= a0 ? a1Raw : a0;
  const b0 = startB.trim().slice(0, 10);
  const b1Raw = (endB || startB).trim().slice(0, 10);
  const b1 = b1Raw >= b0 ? b1Raw : b0;
  return a0 <= b1 && a1 >= b0;
}
