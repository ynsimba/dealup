import { supabase } from '@/lib/supabase'
import { normalizeListing } from '@/services/listing.service'
import type { Listing } from '@/types'

export const sponsoredService = {
  async getSponsoredListings(limit = 8) {
    const { data, error } = await supabase.rpc('get_sponsored_listings', { p_limit: limit })
    if (error) throw error

    const rows = (data || []) as { listing: unknown }[]
    return rows.map((row) => normalizeListing(row.listing)) as Listing[]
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
