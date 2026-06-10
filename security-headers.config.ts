/**
 * En-têtes de sécurité production (SSL/TLS, CSP, isolation).
 * Source unique pour Vite preview, Netlify (_headers) et Vercel (vercel.json).
 */

/** 2 ans — durée minimale recommandée pour la liste HSTS preload (hstspreload.org) */
export const HSTS_VALUE = 'max-age=63072000; includeSubDomains; preload'

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://*.supabase.co",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  /** Force le chargement HTTPS de toutes les ressources (anti mixed-content) */
  'upgrade-insecure-requests',
  /** Bloque les requêtes HTTP explicites dans connect-src / img-src etc. */
  'block-all-mixed-content',
].join('; ')

export const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': HSTS_VALUE,
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-site',
  'X-Permitted-Cross-Domain-Policies': 'none',
}

/** En-têtes au format Netlify / Cloudflare Pages (_headers) */
export function formatNetlifyHeaders(): string {
  const lines = Object.entries(SECURITY_HEADERS).map(([key, value]) => `  ${key}: ${value}`)
  return `/*\n${lines.join('\n')}\n`
}

/** En-têtes au format Vercel (vercel.json) */
export function formatVercelHeaders(): { key: string; value: string }[] {
  return Object.entries(SECURITY_HEADERS).map(([key, value]) => ({ key, value }))
}
