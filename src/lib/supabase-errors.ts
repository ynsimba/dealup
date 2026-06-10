import { getAuthErrorMessage } from '@/lib/auth-errors'

/** Extrait le message d'une erreur Supabase (RPC, PostgREST, Auth) */
export function getSupabaseErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as {
      message?: string
      details?: string
      hint?: string
      code?: string
    }

    if (e.code === 'PGRST202') {
      return 'Fonction backend manquante. Appliquez les migrations Supabase (`npx supabase db push`).'
    }

    if (e.message?.includes('Accès refusé')) {
      return `${e.message} Vérifiez que votre compte a le rôle admin dans Supabase.`
    }

    const parts = [e.message, e.details, e.hint].filter(Boolean)
    if (parts.length > 0) return parts.join(' — ')
  }

  return getAuthErrorMessage(err)
}
