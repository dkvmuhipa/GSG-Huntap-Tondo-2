import { jsPDF } from 'jspdf';
import { BRAND_NAME, DEFAULT_CONTACT_EMAIL, OFFICIAL_LEGAL_NAME } from '../lib/brand';
import { DEFAULT_ADMIN_WA_PHONE } from '../lib/whatsapp';

export const DEFAULT_OFFICIAL_ADDRESS =
  'Komplek Huntap Tondo 2, Kel. Tondo, Kec. Mantikulore, Kota Palu, Sulawesi Tengah';
export const DEFAULT_PORTAL_HOST = 'gsght2.vercel.app';

const ROYAL_BLUE: [number, number, number] = [30, 64, 175];
const NAVY_DARK: [number, number, number] = [15, 23, 42];
const SLATE_MUTED: [number, number, number] = [71, 85, 105];
const SLATE_LIGHT: [number, number, number] = [148, 163, 184];
const BG_TINT: [number, number, number] = [248, 250, 252];
const BORDER_TINT: [number, number, number] = [226, 232, 240];
const AMBER_ACCENT: [number, number, number] = [217, 119, 6];

/**
 * Draws the official Huntap Tondo 2 building emblem scaled to `size` mm.
 */
export function drawBrandLogoMark(doc: jsPDF, x: number, y: number, size = 16): void {
  const s = size / 16;
  doc.setFillColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.roundedRect(x, y, size, size, 2.6 * s, 2.6 * s, 'F');

  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(Math.max(0.32, 0.58 * s));
  doc.line(x + 3.0 * s, y + 12.6 * s, x + 3.0 * s, y + 4.0 * s); // left wall
  doc.line(x + 3.0 * s, y + 4.0 * s, x + 9.0 * s, y + 4.0 * s);   // main roof
  doc.line(x + 9.0 * s, y + 4.0 * s, x + 9.0 * s, y + 12.6 * s);  // center wall
  doc.line(x + 9.0 * s, y + 7.2 * s, x + 13.0 * s, y + 7.2 * s);  // wing roof
  doc.line(x + 13.0 * s, y + 7.2 * s, x + 13.0 * s, y + 12.6 * s);// wing wall

  doc.setLineWidth(Math.max(0.38, 0.68 * s));
  doc.line(x + 2.2 * s, y + 12.6 * s, x + 13.8 * s, y + 12.6 * s);// ground line

  doc.setLineWidth(Math.max(0.25, 0.45 * s));
  doc.line(x + 4.8 * s, y + 6.4 * s, x + 7.2 * s, y + 6.4 * s);   // window 1
  doc.line(x + 4.8 * s, y + 8.4 * s, x + 7.2 * s, y + 8.4 * s);   // window 2
  doc.line(x + 4.8 * s, y + 10.4 * s, x + 7.2 * s, y + 10.4 * s); // window 3
}

export interface OfficialLetterheadOptions {
  margin?: number;
  config?: any;
  /** Optional document title displayed cleanly below the double rule */
  docTitle?: string;
  /** Optional subtitle/period displayed under docTitle */
  docSubtitle?: string;
  /** Optional right-aligned label lines in the document title strip */
  metaLines?: string[];
  /** Optional highlight badge rendered on the right side of the title strip */
  rightBadge?: {
    label: string;
    value: string;
  };
  /** Override top tagline above the legal name */
  tagline?: string;
}

/**
 * Renders a crisp, modern split 2-column official letterhead (Kop Surat):
 * full-width brand top bar, left emblem + legal identity + values line,
 * right-aligned contact block from `config`, clean horizontal rule, and an
 * optional document title strip. Returns the Y coordinate directly below it.
 */
export function drawOfficialLetterhead(
  doc: jsPDF,
  options: OfficialLetterheadOptions = {}
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = options.margin ?? 14;
  const contentWidth = pageWidth - margin * 2;
  const config = options.config;

  const address = String(config?.contactAddress || '').trim() || DEFAULT_OFFICIAL_ADDRESS;
  const phone = String(config?.contactPhone || '').trim() || DEFAULT_ADMIN_WA_PHONE;
  const email = String(config?.contactEmail || '').trim() || DEFAULT_CONTACT_EMAIL;
  const tagline = options.tagline || 'TERBUKA   |   AMANAH   |   BERSAMA';

  // Full-width crisp top accent bar (matches modern editorial letterhead)
  doc.setFillColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.rect(0, 0, pageWidth, 2.2, 'F');

  // --- LEFT COLUMN: Emblem + Official Wordmark + Values + Services ---
  const logoSize = 11;
  const logoY = 8.4;
  drawBrandLogoMark(doc, margin, logoY, logoSize);

  const wordX = margin + logoSize + 3.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.8);
  doc.setTextColor(NAVY_DARK[0], NAVY_DARK[1], NAVY_DARK[2]);
  doc.text('GEDUNG SERBAGUNA', wordX, 12.6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.8);
  doc.setTextColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.text('HUNTAP TONDO 2', wordX, 17.0);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.9);
  doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
  doc.text('FASILITAS BERSAMA WARGA  -  KOTA PALU', wordX, 20.1);

  // Values line in brand accent color
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.text(tagline.toUpperCase(), margin, 24.4);

  // Quiet services line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
  doc.text('Jadwal  |  Reservasi  |  Transparansi Kas  |  Fasilitas Warga', margin, 27.9);

  // --- RIGHT COLUMN: Right-aligned Contact Block ---
  const rightX = pageWidth - margin;
  const rightMaxW = 76;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(NAVY_DARK[0], NAVY_DARK[1], NAVY_DARK[2]);
  doc.text(BRAND_NAME.toUpperCase(), rightX, 11.4, { align: 'right', maxWidth: rightMaxW });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.9);
  doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
  const addrLines = (doc.splitTextToSize(address, rightMaxW) as string[]).slice(0, 2);
  let rY = 15.2;
  addrLines.forEach((line) => {
    doc.text(line, rightX, rY, { align: 'right' });
    rY += 3.3;
  });

  doc.setFontSize(6.7);
  doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
  doc.text(`WA: ${phone}  |  ${email}`, rightX, rY + 0.1, { align: 'right', maxWidth: rightMaxW });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.text(DEFAULT_PORTAL_HOST, rightX, rY + 3.6, { align: 'right' });

  // Clean horizontal divider rule (sleek dark bar with royal-blue accent start)
  const ruleY = Math.max(30.8, rY + 6.4);
  doc.setDrawColor(NAVY_DARK[0], NAVY_DARK[1], NAVY_DARK[2]);
  doc.setLineWidth(0.65);
  doc.line(margin, ruleY, pageWidth - margin, ruleY);
  doc.setDrawColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.setLineWidth(0.65);
  doc.line(margin, ruleY, margin + contentWidth * 0.28, ruleY);

  let bottomY = ruleY + 3.5;

  // Optional crisp document title strip below the official letterhead
  const hasStrip =
    Boolean(options.docTitle) ||
    Boolean(options.docSubtitle) ||
    Boolean(options.metaLines?.length) ||
    Boolean(options.rightBadge);

  if (hasStrip) {
    const hasBadge = Boolean(options.rightBadge);
    const badgeW = hasBadge ? 48 : 0;
    const metaLines = options.metaLines?.filter(Boolean) || [];
    const rightReserve = hasBadge ? badgeW + 4 : metaLines.length > 0 ? 64 : 0;
    const leftMaxW = contentWidth - 7 - rightReserve;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const titleLines = options.docTitle
      ? (doc.splitTextToSize(options.docTitle, leftMaxW) as string[])
      : [];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    const subLines = options.docSubtitle
      ? (doc.splitTextToSize(options.docSubtitle, leftMaxW) as string[])
      : [];

    const leftH =
      (titleLines.length > 0 ? titleLines.length * 4.0 : 0) +
      (subLines.length > 0 ? subLines.length * 3.3 + 0.8 : 0);
    const rightH = hasBadge ? 10.5 : metaLines.length * 3.3;
    const stripH = Math.max(11.5, Math.max(leftH, rightH) + 4.8);

    const stripY = bottomY;
    doc.setFillColor(BG_TINT[0], BG_TINT[1], BG_TINT[2]);
    doc.setDrawColor(BORDER_TINT[0], BORDER_TINT[1], BORDER_TINT[2]);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, stripY, contentWidth, stripH, 1.5, 1.5, 'FD');

    // Left vertical royal-blue accent bar
    doc.setFillColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
    doc.rect(margin, stripY, 1.4, stripH, 'F');

    let curLeftY = stripY + (titleLines.length > 0 ? 5.2 : 4.6);
    if (titleLines.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(NAVY_DARK[0], NAVY_DARK[1], NAVY_DARK[2]);
      doc.text(titleLines, margin + 4.2, curLeftY);
      curLeftY += titleLines.length * 4.0;
    }
    if (subLines.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
      doc.text(subLines, margin + 4.2, curLeftY);
    }

    if (options.rightBadge) {
      const bx = pageWidth - margin - badgeW - 2.5;
      const by = stripY + (stripH - 10.5) / 2;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(191, 219, 254);
      doc.setLineWidth(0.3);
      doc.roundedRect(bx, by, badgeW, 10.5, 1.2, 1.2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.8);
      doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
      doc.text(options.rightBadge.label.toUpperCase(), bx + badgeW / 2, by + 3.8, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
      doc.text(options.rightBadge.value, bx + badgeW / 2, by + 8.3, {
        align: 'center',
        maxWidth: badgeW - 4,
      });
    } else if (metaLines.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.6);
      doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
      const metaBlockH = (metaLines.length - 1) * 3.3;
      const metaStartY = stripY + stripH / 2 - metaBlockH / 2 + 1.0;
      metaLines.forEach((line, i) => {
        doc.text(line, pageWidth - margin - 3.2, metaStartY + i * 3.3, { align: 'right' });
      });
    }

    bottomY = stripY + stripH + 4.5;
  }

  return bottomY;
}

export interface RunningLetterheadOptions {
  margin?: number;
  title: string;
  subtitle?: string;
  rightText?: string;
}

/**
 * Compact running header for continuation pages (Page 2+).
 * Clean white background, small logo mark, and crisp bottom hairline.
 */
export function drawRunningLetterhead(
  doc: jsPDF,
  options: RunningLetterheadOptions
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = options.margin ?? 14;

  // Thin top royal-blue sliver
  doc.setFillColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.rect(0, 0, pageWidth, 1.5, 'F');

  drawBrandLogoMark(doc, margin, 6.0, 8.0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.text(options.title, margin + 10.8, 9.6);

  if (options.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
    doc.text(options.subtitle, margin + 10.8, 13.3);
  }

  if (options.rightText) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
    doc.text(options.rightText, pageWidth - margin, 11.2, { align: 'right' });
  }

  const ruleY = 16.5;
  doc.setDrawColor(ROYAL_BLUE[0], ROYAL_BLUE[1], ROYAL_BLUE[2]);
  doc.setLineWidth(0.5);
  doc.line(margin, ruleY, pageWidth - margin, ruleY);
  doc.setDrawColor(BORDER_TINT[0], BORDER_TINT[1], BORDER_TINT[2]);
  doc.setLineWidth(0.2);
  doc.line(margin, ruleY + 0.8, pageWidth - margin, ruleY + 0.8);

  return ruleY + 5.0;
}
