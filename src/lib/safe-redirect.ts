const DEFAULT_REDIRECT = '/'

/**
 * Autorise uniquement les chemins relatifs internes (ex. /dashboard).
 * Bloque les URLs absolues, protocol-relative et les traversées de répertoire.
 */
export function sanitizeRedirectPath(path: string | null | undefined): string {
  if (!path || typeof path !== 'string') return DEFAULT_REDIRECT

  const trimmed = path.trim()
  if (!trimmed) return DEFAULT_REDIRECT

  if (/^http:\/\//i.test(trimmed)) return DEFAULT_REDIRECT
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return DEFAULT_REDIRECT
  if (trimmed.startsWith('//')) return DEFAULT_REDIRECT
  if (trimmed.includes('\\')) return DEFAULT_REDIRECT
  if (!trimmed.startsWith('/')) return DEFAULT_REDIRECT

  try {
    const url = new URL(trimmed, 'https://dealup.local')
    if (url.hostname !== 'dealup.local') return DEFAULT_REDIRECT

    let safePath = url.pathname || '/'
    if (url.search) safePath += url.search
    if (url.hash) safePath += url.hash

    if (safePath.includes('/../') || safePath.endsWith('/..') || safePath.includes('/./')) {
      return DEFAULT_REDIRECT
    }

    return safePath || DEFAULT_REDIRECT
  } catch {
    return DEFAULT_REDIRECT
  }
}
