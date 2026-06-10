import { supabase } from '@/lib/supabase'
import type { Listing } from '@/types'

export const sponsoredService = {
  async getSponsoredListings(limit = 8) {
    const { data, error } = await supabase.rpc('get_sponsored_listings', { p_limit: limit })
    if (error) throw error

    const listings = (data || []) as Listing[]
    if (listings.length === 0) return listings

    const ids = listings.map((l) => l.id)
    const { data: enriched, error: enrichError } = await supabase
      .from('listings')
      .select(
        '*, category:categories(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status, city, average_rating, review_count), images:listing_images(*)'
      )
      .in('id', ids)

    if (enrichError) return listings
    return enriched as Listing[]
  },

  async setSponsored(
    listingId: string,
    enabled: boolean,
    options?: { until?: string | null; sortOrder?: number }
  ) {
    const { data, error } = await supabase.rpc('admin_set_listing_sponsored', {
      p_listing_id: listingId,
      p_enabled: enabled,
      p_until: options?.until ?? null,
      p_sort_order: options?.sortOrder ?? 0,
    })
    if (error) throw error
    return data as Listing
  },
}
