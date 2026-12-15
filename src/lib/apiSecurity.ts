/**
 * Origin / Referer verification for serverless API routes.
 * Prevents unauthorized cross-origin/scripted abuse against Cloudinary and WA gateway quotas.
 */

const EXACT_ALLOWED_ORIGINS = new Set([
  'https://gsght2.vercel.app',
  'https://gsg-huntap-tondo-2.web.app',
  'https://gsg-huntap-tondo-2.firebaseapp.com',
]);

function parseOrigin(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function isAllowedOrigin(
  originHeader?: string | null,
  refererHeader?: string | null,
  opts?: { isProd?: boolean; extraOrigins?: string; vercelHost?: string; vercelBranchHost?: string }
): boolean {
  const isProd =
    opts?.isProd ??
    (typeof process !== 'undefined' &&
      (process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)));

  const extraRaw =
    opts?.extraOrigins ??
    (typeof process !== 'undefined' ? process.env.ALLOWED_ORIGINS || '' : '');

  const vercelHost =
    opts?.vercelHost ?? (typeof process !== 'undefined' ? process.env.VERCEL_URL || '' : '');
  const vercelBranchHost =
    opts?.vercelBranchHost ??
    (typeof process !== 'undefined' ? process.env.VERCEL_BRANCH_URL || '' : '');

  const allowedSet = new Set(EXACT_ALLOWED_ORIGINS);
  for (const s of extraRaw.split(',')) {
    const parsed = parseOrigin(s.trim());
    if (parsed) allowedSet.add(parsed);
  }
  for (const host of [vercelHost, vercelBranchHost]) {
    const cleanHost = host.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    if (cleanHost) {
      const parsed = parseOrigin(`https://${cleanHost}`);
      if (parsed) allowedSet.add(parsed);
    }
  }

  // If Origin is explicitly sent, validate strictly against it (never fall back to Referer)
  const hasOrigin = typeof originHeader === 'string' && originHeader.trim().length > 0;
  const requestOrigin = hasOrigin
    ? parseOrigin(originHeader.trim())
    : typeof refererHeader === 'string' && refererHeader.trim().length > 0
      ? parseOrigin(refererHeader.trim())
      : null;

  if (!requestOrigin) {
    return false;
  }

  if (allowedSet.has(requestOrigin)) {
    return true;
  }

  if (!isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(requestOrigin)) {
    return true;
  }

  return false;
}
