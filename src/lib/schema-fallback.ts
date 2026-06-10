import type { PostgrestError } from '@supabase/supabase-js'

/** Table ou colonne absente (migration SQL non appliquée) */
export function isMissingDbObjectError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false

  const e = error as PostgrestError & { status?: number }
  if (e.code === 'PGRST204' || e.code === 'PGRST205') return true
  if (e.status === 404) return true

  const msg = (e.message ?? e.details ?? '').toLowerCase()
  return (
    msg.includes('does not exist') ||
    msg.includes('could not find') ||
    msg.includes('schema cache') ||
    msg.includes('column') && msg.includes('not found')
  )
}

export function isFlashSaleSchemaMissing(error: unknown): boolean {
  if (!isMissingDbObjectError(error)) return false
  const msg = String((error as PostgrestError).message ?? '').toLowerCase()
  return msg.includes('is_flash_sale') || msg.includes('flash_sale') || msg.includes('listings')
}

export function isPromoSectionsSchemaMissing(error: unknown): boolean {
  if (!isMissingDbObjectError(error)) return false
  const msg = String((error as PostgrestError).message ?? '').toLowerCase()
  return (
    msg.includes('is_promo_super_deal') ||
    msg.includes('is_promo_top_trend') ||
    msg.includes('promo_super_deal') ||
    msg.includes('promo_top_trend') ||
    msg.includes('set_listing_promo_feature')
  )
}

export function isConversationSettingsMissing(error: unknown): boolean {
  if (!isMissingDbObjectError(error)) return false
  const msg = String((error as PostgrestError).message ?? '').toLowerCase()
  return msg.includes('conversation_user_settings') || msg.includes('schema cache')
}
