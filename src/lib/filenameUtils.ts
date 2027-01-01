import type jsPDF from 'jspdf';
import { OFFICIAL_LEGAL_NAME } from './brand';

/**
 * Sanitizes a segment for use in PDF filenames:
 * - normalizes unicode / strips diacritics
 * - replaces non-alphanumeric sequences with single hyphens
 * - trims leading/trailing hyphens and optionally limits length
 */
export function sanitizeFilenameSegment(
  raw: string | null | undefined,
  fallback = 'Dokumen',
  maxLength = 40
): string {
  const cleaned = (raw ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!cleaned) return fallback;
  if (cleaned.length <= maxLength) return cleaned;

  const sliced = cleaned.slice(0, maxLength).replace(/-+$/g, '');
  return sliced || fallback;
}

/**
 * Builds a clean, consistent PDF filename prefixed with GSG-Tondo2_.
 * Example: GSG-Tondo2_Surat-Perjanjian_GSG-260301-01_Budi-Santoso_2026-03-01.pdf
 */
export function buildPdfFilename(parts: Array<string | number | null | undefined>): string {
  const segments = parts
    .map((part) => sanitizeFilenameSegment(part == null ? '' : String(part), '', 48))
    .filter(Boolean);

  const body = segments.length > 0 ? segments.join('_') : 'Dokumen';
  return `GSG-Tondo2_${body}.pdf`;
}

/**
 * Applies clean PDF document properties so browser PDF viewers and download managers
 * display a clear title instead of a blob UUID or random string.
 */
export function applyPdfMetadata(doc: jsPDF, filename: string, title?: string): void {
  const cleanTitle = title?.trim() || filename.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
  doc.setProperties({
    title: cleanTitle,
    subject: `Dokumen Resmi ${OFFICIAL_LEGAL_NAME}`,
    author: `Pengelola ${OFFICIAL_LEGAL_NAME}`,
    creator: `Sistem Informasi ${OFFICIAL_LEGAL_NAME}`,
  });
}
