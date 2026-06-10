import type { User } from '@supabase/supabase-js'

const OAUTH_PROVIDERS = new Set(['google'])

/** Compte créé via Google */
export function isOAuthUser(user: User | null | undefined): boolean {
  if (!user) return false

  const provider = user.app_metadata?.provider as string | undefined
  if (provider && OAUTH_PROVIDERS.has(provider)) return true

  const providers = user.app_metadata?.providers as string[] | undefined
  if (providers?.some((p) => OAUTH_PROVIDERS.has(p))) return true

  return user.identities?.some((identity) => OAUTH_PROVIDERS.has(identity.provider)) ?? false
}

/** Compte email non confirmé après inscription */
export function needsAccountVerification(user: User | null | undefined): boolean {
  if (!user) return false
  if (isOAuthUser(user)) return false
  if (user.email_confirmed_at) return false

  const email = user.email?.trim()
  if (email?.endsWith('@dealup.local')) return false

  return !!email
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return email
  const visible = local.slice(0, 2)
  return `${visible}${'*'.repeat(Math.max(local.length - 2, 2))}@${domain}`
}
