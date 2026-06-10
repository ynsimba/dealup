import { supabase } from '@/lib/supabase'
import type { OfferStatus, PriceOffer } from '@/types'

export const offerService = {
  async getListingOffers(listingId: string) {
    const { data, error } = await supabase
      .from('price_offers')
      .select('*, buyer:profiles!price_offers_buyer_id_fkey(id, full_name, avatar_url)')
      .eq('listing_id', listingId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as PriceOffer[]
  },

  async getMyOffers(userId: string) {
    const { data, error } = await supabase
      .from('price_offers')
      .select('*, listing:listings(id, title, price, currency, images:listing_images(url, is_primary))')
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as PriceOffer[]
  },

  async createOffer(input: {
    listingId: string
    buyerId: string
    sellerId: string
    amount: number
    currency: string
    message?: string
  }) {
    const { data, error } = await supabase
      .from('price_offers')
      .insert({
        listing_id: input.listingId,
        buyer_id: input.buyerId,
        seller_id: input.sellerId,
        amount: input.amount,
        currency: input.currency,
        message: input.message?.trim() || null,
      })
      .select()
      .single()
    if (error) throw error
    return data as PriceOffer
  },

  async respondToOffer(
    offerId: string,
    status: OfferStatus,
    counterAmount?: number
  ) {
    const updates: Record<string, unknown> = {
      status,
      responded_at: new Date().toISOString(),
    }
    if (status === 'countered' && counterAmount != null) {
      updates.counter_amount = counterAmount
    }

    const { data, error } = await supabase
      .from('price_offers')
      .update(updates)
      .eq('id', offerId)
      .select()
      .single()
    if (error) throw error
    return data as PriceOffer
  },

  async withdrawOffer(offerId: string) {
    return this.respondToOffer(offerId, 'withdrawn')
  },
}
