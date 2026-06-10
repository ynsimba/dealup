import { supabase } from '@/lib/supabase'
import type { SellerPublicProfile, SellerReview } from '@/types'

export const sellerService = {
  async getPublicProfile(sellerId: string): Promise<SellerPublicProfile> {
    const { data, error } = await supabase.rpc('get_seller_public_profile', {
      p_seller_id: sellerId,
    })
    if (error) throw error
    return data as SellerPublicProfile
  },

  async getSellerListings(sellerId: string, limit = 24) {
    const { data, error } = await supabase
      .from('listings')
      .select(
        '*, category:categories(*), images:listing_images(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status, city, average_rating, review_count)'
      )
      .eq('seller_id', sellerId)
      .eq('status', 'approved')
      .eq('is_available', true)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data
  },

  async getReviews(sellerId: string, limit = 20) {
    const { data, error } = await supabase
      .from('seller_reviews')
      .select('*, reviewer:profiles!seller_reviews_reviewer_id_fkey(id, full_name, avatar_url)')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data as SellerReview[]
  },

  async createReview(input: {
    sellerId: string
    reviewerId: string
    listingId?: string
    rating: number
    comment?: string
  }) {
    const { data, error } = await supabase
      .from('seller_reviews')
      .insert({
        seller_id: input.sellerId,
        reviewer_id: input.reviewerId,
        listing_id: input.listingId ?? null,
        rating: input.rating,
        comment: input.comment?.trim() || null,
      })
      .select('*, reviewer:profiles!seller_reviews_reviewer_id_fkey(id, full_name, avatar_url)')
      .single()
    if (error) throw error
    return data as SellerReview
  },
}
