import { supabase, STORAGE_BUCKETS } from '@/lib/supabase'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'
import { validateUploadFile } from '@/lib/upload-validation'
import { isFlashSaleSchemaMissing, isPromoSectionsSchemaMissing } from '@/lib/schema-fallback'
import {
  availabilityToPayload,
  type ListingAvailabilityStatus,
} from '@/lib/listing-availability'
import { redactListingViews, type ListingViewsViewer } from '@/lib/listing-views'
import type { Listing, ListingFilters, ListingImage, PaginatedResponse } from '@/types'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function normalizeListing(raw: unknown): Listing {
  const listing =
    typeof raw === 'string' ? (JSON.parse(raw) as Listing) : (raw as Listing)

  if (listing.images != null && !Array.isArray(listing.images)) {
    listing.images =
      typeof listing.images === 'string'
        ? (JSON.parse(listing.images) as ListingImage[])
        : []
  }

  if (Array.isArray(listing.seller)) {
    listing.seller = listing.seller[0]
  }

  return listing
}

function parseRpcListingRows(rows: { listing: unknown; total_count: number }[]) {
  return rows.map((row) => normalizeListing(row.listing))
}

export const listingService = {
  async getListings(
    filters: ListingFilters = {},
    viewer?: ListingViewsViewer
  ): Promise<PaginatedResponse<Listing>> {
    const {
      search,
      category_id,
      listing_type,
      condition,
      min_price,
      max_price,
      city,
      sort_by = 'newest',
      flash_sale,
      page = 1,
      limit = 20,
    } = filters

    const { data, error } = await supabase.rpc('search_listings', {
      p_search: search || null,
      p_category_id: category_id || null,
      p_listing_type: listing_type || null,
      p_condition: condition || null,
      p_min_price: min_price ?? null,
      p_max_price: max_price ?? null,
      p_city: city || null,
      p_sort_by: sort_by,
      p_page: page,
      p_limit: limit,
    })

    if (!error) {
      const rows = (data || []) as { listing: unknown; total_count: number }[]
      const count = rows[0]?.total_count ?? 0
      const listings = parseRpcListingRows(rows).map((listing) =>
        redactListingViews(listing, viewer)
      )
      return {
        data: listings,
        count: Number(count),
        page,
        limit,
        total_pages: Math.ceil(Number(count) / limit),
      }
    }

    // Secours si search_listings RPC indisponible
    let query = supabase
      .from('listings')
      .select(
        '*, category:categories(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status, city), images:listing_images(*)',
        { count: 'exact' }
      )
      .eq('status', 'approved')
      .eq('is_available', true)

    if (flash_sale) {
      query = query.eq('is_flash_sale', true).order('flash_sale_sort_order', { ascending: false })
    }

    if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`)
    if (category_id) query = query.eq('category_id', category_id)
    if (listing_type) query = query.eq('listing_type', listing_type)
    if (condition) query = query.eq('condition', condition)
    if (min_price !== undefined) query = query.gte('price', min_price)
    if (max_price !== undefined) query = query.lte('price', max_price)
    if (city) query = query.ilike('city', `%${city}%`)

    switch (sort_by) {
      case 'price_asc':
        query = query.order('price', { ascending: true })
        break
      case 'price_desc':
        query = query.order('price', { ascending: false })
        break
      case 'popular':
        query = query.order('views_count', { ascending: false })
        break
      default:
        query = query.order(flash_sale ? 'published_at' : 'created_at', { ascending: false })
    }

    const from = (page - 1) * limit
    const { data: listings, error: queryError, count } = await query.range(from, from + limit - 1)
    if (queryError) {
      if (flash_sale && isFlashSaleSchemaMissing(queryError)) {
        return { data: [], count: 0, page, limit, total_pages: 0 }
      }
      throw queryError
    }

    const rawListings = flash_sale
      ? ((listings || []) as Listing[]).filter(
          (listing) =>
            !listing.flash_sale_ends_at ||
            new Date(listing.flash_sale_ends_at).getTime() > Date.now()
        )
      : ((listings || []) as Listing[])

    return {
      data: rawListings.map((listing) => redactListingViews(listing, viewer)),
      count: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    }
  },

  async getListing(id: string, viewer?: ListingViewsViewer): Promise<Listing | null> {
    if (!id || id === 'new' || id === 'undefined' || !UUID_RE.test(id)) {
      return null
    }

    const { data, error } = await supabase
      .from('listings')
      .select(
        '*, category:categories(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status, city), images:listing_images(*)'
      )
      .eq('id', id)
      .maybeSingle()

    if (error) throw error
    if (!data) return null

    const listing = normalizeListing(data)

    if (viewer?.userId) {
      const { data: fav } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', viewer.userId)
        .eq('listing_id', id)
        .maybeSingle()
      listing.is_favorited = !!fav
    }

    void supabase.rpc('increment_listing_views', { listing_uuid: id })

    return redactListingViews(listing, viewer)
  },

  async getUserListings(userId: string) {
    const { data, error } = await supabase
      .from('listings')
      .select('*, category:categories(*), images:listing_images(*)')
      .eq('seller_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as Listing[]
  },

  async createListing(listing: Partial<Listing>, asDraft = false) {
    const { data, error } = await supabase
      .from('listings')
      .insert({
        ...listing,
        status: asDraft ? 'draft' : listing.status,
        is_available: true,
        availability_status: 'available',
      })
      .select()
      .single()
    if (error) throw error
    return data as Listing
  },

  async publishDraft(id: string) {
    const { data, error } = await supabase
      .from('listings')
      .update({ status: 'pending' })
      .eq('id', id)
      .eq('status', 'draft')
      .select()
      .single()
    if (error) throw error
    return data as Listing
  },

  async updateListing(id: string, updates: Partial<Listing>) {
    const { data, error } = await supabase
      .from('listings')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as Listing
  },

  async updateAvailability(id: string, availability: ListingAvailabilityStatus) {
    const payload = availabilityToPayload(availability)

    const { data, error } = await supabase
      .from('listings')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (!error) return data as Listing

    // Secours si colonne availability_status absente
    const { data: listing, error: fallbackError } = await supabase
      .from('listings')
      .update({ is_available: payload.is_available })
      .eq('id', id)
      .select()
      .single()

    if (!fallbackError && listing) return listing as Listing

    throw new Error(getSupabaseErrorMessage(error))
  },

  async deleteListing(id: string) {
    const { error } = await supabase.from('listings').delete().eq('id', id)
    if (error) throw error
  },

  async uploadImages(listingId: string, userId: string, files: File[]) {
    const images: ListingImage[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const { extension, mimeType } = await validateUploadFile(file, 'listing')
      const path = `${userId}/${listingId}/${Date.now()}_${i}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKETS.listings)
        .upload(path, file, { contentType: mimeType })
      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage.from(STORAGE_BUCKETS.listings).getPublicUrl(path)

      const { data, error } = await supabase
        .from('listing_images')
        .insert({
          listing_id: listingId,
          storage_path: path,
          url: urlData.publicUrl,
          sort_order: i,
          is_primary: i === 0,
        })
        .select()
        .single()
      if (error) throw error
      images.push(data as ListingImage)
    }
    return images
  },

  async getPendingListings() {
    const { data, error } = await supabase.rpc('get_admin_listings', { p_status: 'pending' })
    if (error) throw error
    return (data ?? []) as Listing[]
  },

  async getAdminListings(status?: string) {
    const { data, error } = await supabase.rpc('get_admin_listings', {
      p_status: status && status !== 'all' ? status : 'all',
    })
    if (error) throw error
    return (data ?? []) as Listing[]
  },

  async removeListing(id: string) {
    const { error: updateError } = await supabase
      .from('listings')
      .update({ status: 'removed', is_available: false })
      .eq('id', id)

    if (!updateError) return

    const { error: deleteError } = await supabase.from('listings').delete().eq('id', id)
    if (deleteError) throw deleteError
  },

  async moderateListing(listingId: string, approved: boolean, rejectionReason?: string) {
    const { data, error } = await supabase.rpc('moderate_listing', {
      p_listing_id: listingId,
      p_approved: approved,
      p_rejection_reason: rejectionReason ?? null,
    })

    if (!error) return data as Listing

    throw new Error(getSupabaseErrorMessage(error))
  },

  async getFlashSaleListings(limit = 12, viewer?: ListingViewsViewer) {
    const now = new Date().toISOString()
    const { data, error } = await supabase
      .from('listings')
      .select(
        '*, category:categories(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status, city), images:listing_images(*)'
      )
      .eq('status', 'approved')
      .eq('is_available', true)
      .eq('is_flash_sale', true)
      .order('flash_sale_sort_order', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(limit)

    if (error) {
      if (isFlashSaleSchemaMissing(error)) return []
      throw error
    }

    return ((data || []) as Listing[])
      .filter(
        (listing) =>
          !listing.flash_sale_ends_at ||
          new Date(listing.flash_sale_ends_at).getTime() > Date.parse(now)
      )
      .map((listing) => redactListingViews(listing, viewer))
  },

  async getAdminFlashSaleCandidates() {
    const { data, error } = await supabase.rpc('get_admin_flash_sale_candidates')
    if (error) {
      if (isFlashSaleSchemaMissing(error)) return []
      throw error
    }
    return (data ?? []) as Listing[]
  },

  async setFlashSale(
    listingId: string,
    enabled: boolean,
    options?: {
      endsAt?: string | null
      badge?: string | null
      sortOrder?: number
    }
  ) {
    const { data, error } = await supabase.rpc('set_listing_flash_sale', {
      p_listing_id: listingId,
      p_enabled: enabled,
      p_ends_at: enabled ? (options?.endsAt ?? null) : null,
      p_badge: enabled ? (options?.badge ?? 'VENTE FLASH') : null,
      p_sort_order: enabled ? (options?.sortOrder ?? 0) : 0,
    })

    if (!error) return data as Listing

    throw new Error(getSupabaseErrorMessage(error))
  },

  async getPromoSuperDeals(limit = 6, viewer?: ListingViewsViewer) {
    const { data, error } = await supabase
      .from('listings')
      .select(
        '*, category:categories(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status, city), images:listing_images(*)'
      )
      .eq('status', 'approved')
      .eq('is_available', true)
      .eq('is_promo_super_deal', true)
      .order('promo_super_deal_sort_order', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(limit)

    if (error) {
      if (isPromoSectionsSchemaMissing(error)) return []
      throw error
    }

    return ((data || []) as Listing[]).map((listing) => redactListingViews(listing, viewer))
  },

  async getPromoTopTrends(limit = 6, viewer?: ListingViewsViewer) {
    const { data, error } = await supabase
      .from('listings')
      .select(
        '*, category:categories(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status, city), images:listing_images(*)'
      )
      .eq('status', 'approved')
      .eq('is_available', true)
      .eq('is_promo_top_trend', true)
      .order('promo_top_trend_sort_order', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(limit)

    if (error) {
      if (isPromoSectionsSchemaMissing(error)) return []
      throw error
    }

    return ((data || []) as Listing[]).map((listing) => redactListingViews(listing, viewer))
  },

  async getAdminPromoCandidates(feature: 'super_deal' | 'top_trend') {
    const { data, error } = await supabase.rpc('get_admin_promo_listings', {
      p_feature: feature,
      p_enabled: false,
      p_limit: 50,
    })

    if (error) {
      if (isPromoSectionsSchemaMissing(error)) return []
      throw error
    }
    return (data ?? []) as Listing[]
  },

  async getAdminPromoListings(feature: 'super_deal' | 'top_trend', limit = 50) {
    const { data, error } = await supabase.rpc('get_admin_promo_listings', {
      p_feature: feature,
      p_enabled: true,
      p_limit: limit,
    })

    if (error) {
      if (isPromoSectionsSchemaMissing(error)) return []
      throw error
    }
    return (data ?? []) as Listing[]
  },

  async setPromoFeature(
    listingId: string,
    feature: 'super_deal' | 'top_trend',
    enabled: boolean,
    options?: {
      sortOrder?: number
      discountPercent?: number | null
    }
  ) {
    const { data, error } = await supabase.rpc('set_listing_promo_feature', {
      p_listing_id: listingId,
      p_feature: feature,
      p_enabled: enabled,
      p_sort_order: enabled ? (options?.sortOrder ?? 0) : 0,
      p_discount_percent: enabled ? (options?.discountPercent ?? null) : null,
    })

    if (!error) return data as Listing

    throw new Error(getSupabaseErrorMessage(error))
  },
}
