/**
 * Origin / Referer verification for serverless API routes.
 * Prevents unauthorized cross-origin/scripted abuse against Cloudinary and WA gateway quotas.
 */

const EXACT_ALLOWED_ORIGINS = new Set([
  'https://gsght2.vercel.app',
  'https://gsg-huntap-tondo-2.web.app',
  'https://gsg-huntap-tondo-2.firebaseapp.com',
]);

const PREVIEW_ORIGIN_PATTERNS = [
  /^https:\/\/gsg-huntap-tondo-2(?:-[a-z0-9-]+)?\.vercel\.app$/i,
  /^https:\/\/gsght2(?:-[a-z0-9-]+)?\.vercel\.app$/i,
];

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
  opts?: { isProd?: boolean; extraOrigins?: string }
): boolean {
  const isProd =
    opts?.isProd ??
    (typeof process !== 'undefined' &&
      (process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)));

  const extraRaw =
    opts?.extraOrigins ??
    (typeof process !== 'undefined' ? process.env.ALLOWED_ORIGINS || '' : '');

  const extraSet = new Set(
    extraRaw
      .split(',')
      .map((s) => parseOrigin(s.trim()))
      .filter((s): s is string => Boolean(s))
  );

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

  if (EXACT_ALLOWED_ORIGINS.has(requestOrigin) || extraSet.has(requestOrigin)) {
    return true;
  }

  if (PREVIEW_ORIGIN_PATTERNS.some((pattern) => pattern.test(requestOrigin))) {
    return true;
  }

  if (!isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(requestOrigin)) {
    return true;
  }

  return false;
}
