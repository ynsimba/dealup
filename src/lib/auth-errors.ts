import { AuthError } from '@supabase/supabase-js'

/** Message utilisateur pour les erreurs Supabase Auth */
export function getAuthErrorMessage(err: unknown): string {
  if (!(err instanceof Error)) return 'Une erreur est survenue'

  const authErr = err as AuthError & { msg?: string; error_code?: string }
  const code = authErr.error_code ?? authErr.code ?? ''
  const msg = authErr.msg ?? authErr.message ?? ''

  if (
    code === 'validation_failed' &&
    msg.toLowerCase().includes('provider is not enabled')
  ) {
    return 'Ce mode de connexion n\'est pas activé. Utilisez Email + mot de passe, ou activez le provider dans Supabase (Authentication → Providers).'
  }

  if (msg.toLowerCase().includes('provider is not enabled')) {
    return 'Provider non activé dans Supabase. Allez dans Authentication → Providers pour l\'activer.'
  }

  if (msg.toLowerCase().includes('email rate limit exceeded') || code === 'over_email_send_rate_limit') {
    return 'Trop de tentatives. Attendez quelques minutes avant de renvoyer un code.'
  }

  if (msg.toLowerCase().includes('database error saving new user')) {
    return 'Erreur lors de la création du profil. Exécutez supabase/migrations/010_oauth_profiles.sql dans le SQL Editor.'
  }

  if (
    msg.toLowerCase().includes('oauth') ||
    code === 'unexpected_failure' ||
    msg.toLowerCase().includes('redirect_uri_mismatch')
  ) {
    return 'Connexion Google impossible. Vérifiez la configuration OAuth dans Supabase (Authentication → Providers) et l\'URL de redirection.'
  }

  if (msg.toLowerCase().includes('user already registered')) {
    return 'Cet email est déjà utilisé'
  }

  if (msg.toLowerCase().includes('invalid login credentials')) {
    return 'Email ou mot de passe incorrect'
  }

  if (
    msg.toLowerCase().includes('password') &&
    (msg.toLowerCase().includes('weak') || msg.toLowerCase().includes('strength'))
  ) {
    return 'Mot de passe trop faible : majuscule, minuscule, chiffre et caractère spécial requis'
  }

  if (msg.toLowerCase().includes('email not confirmed')) {
    return 'Email non confirmé — vérifiez votre boîte mail ou le code reçu'
  }

  return msg || 'Une erreur est survenue'
}
