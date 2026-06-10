/** Base URL Vite (VITE_BASE_PATH) pour hébergement racine ou sous-dossier Hostinger. */
export function getRouterBasename(): string | undefined {
  const base = import.meta.env.BASE_URL
  if (!base || base === '/') return undefined
  return base.endsWith('/') ? base.slice(0, -1) : base
}
