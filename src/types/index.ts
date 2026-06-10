export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'suspended'

export type UserRole = 'user' | 'moderator' | 'admin'

export type ListingType = 'sale' | 'rent'

export type ListingCondition = 'new' | 'very_good' | 'good' | 'used'

export type ListingStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'removed'

export type ListingAvailabilityStatus = 'available' | 'unavailable' | 'sold'

export type DeliveryOption = 'pickup' | 'delivery' | 'both'

export type ReportStatus = 'pending' | 'reviewing' | 'resolved' | 'dismissed'

export type ReportType = 'listing' | 'user' | 'message' | 'fraud' | 'spam' | 'other'

export type NotificationType =
  | 'message'
  | 'kyc_approved'
  | 'kyc_rejected'
  | 'listing_approved'
  | 'listing_rejected'
  | 'favorite'
  | 'report'
  | 'system'
  | 'admin'
  | 'offer'
  | 'search_alert'
  | 'review'

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'countered' | 'withdrawn' | 'expired'

export type KycDocumentType = 'national_id' | 'passport' | 'drivers_license' | 'selfie'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  phone: string | null
  avatar_url: string | null
  bio: string | null
  address: string | null
  city: string | null
  country: string
  latitude: number | null
  longitude: number | null
  verification_status: VerificationStatus
  role: UserRole
  is_online: boolean
  last_seen_at: string | null
  kyc_submitted_at: string | null
  kyc_reviewed_at: string | null
  kyc_rejection_reason: string | null
  average_rating?: number
  review_count?: number
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  slug: string
  icon: string | null
  description: string | null
  sort_order: number
  is_active: boolean
  created_at: string
}

export interface Listing {
  id: string
  seller_id: string
  category_id: string
  title: string
  description: string
  price: number
  currency: string
  listing_type: ListingType
  condition: ListingCondition
  status: ListingStatus
  location: string
  city: string | null
  latitude: number | null
  longitude: number | null
  contact_phone: string | null
  contact_email: string | null
  is_available: boolean
  availability_status?: ListingAvailabilityStatus
  delivery_option: DeliveryOption
  views_count: number
  favorites_count: number
  rejection_reason: string | null
  moderated_by: string | null
  moderated_at: string | null
  published_at: string | null
  created_at: string
  updated_at: string
  is_flash_sale?: boolean
  flash_sale_ends_at?: string | null
  flash_sale_badge?: string | null
  flash_sale_sort_order?: number
  is_promo_super_deal?: boolean
  is_promo_top_trend?: boolean
  promo_super_deal_sort_order?: number
  promo_top_trend_sort_order?: number
  promo_super_deal_discount?: number | null
  is_sponsored?: boolean
  sponsored_until?: string | null
  sponsored_sort_order?: number
  category?: Category
  seller?: Profile
  images?: ListingImage[]
  is_favorited?: boolean
}

export interface ListingImage {
  id: string
  listing_id: string
  storage_path: string
  url: string
  sort_order: number
  is_primary: boolean
  created_at: string
}

export interface Conversation {
  id: string
  listing_id: string | null
  buyer_id: string
  seller_id: string
  last_message_at: string
  last_message_preview: string | null
  created_at: string
  buyer?: Profile
  seller?: Profile
  listing?: Listing
  unread_count?: number
  is_pinned?: boolean
  pinned_at?: string | null
  is_hidden?: boolean
}

export interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string | null
  image_url: string | null
  is_read: boolean
  read_at: string | null
  created_at: string
  sender?: Profile
}

export interface Favorite {
  id: string
  user_id: string
  listing_id: string
  created_at: string
  listing?: Listing
}

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string
  data: Record<string, unknown>
  is_read: boolean
  read_at: string | null
  created_at: string
}

export interface KycDocument {
  id: string
  user_id: string
  document_type: KycDocumentType
  document_number: string | null
  storage_path: string
  url: string
  file_name: string | null
  file_size: number | null
  mime_type: string | null
  created_at: string
}

export interface Report {
  id: string
  reporter_id: string
  reported_user_id: string | null
  reported_listing_id: string | null
  report_type: ReportType
  reason: string
  description: string | null
  status: ReportStatus
  resolved_by: string | null
  resolution_notes: string | null
  resolved_at: string | null
  created_at: string
  reporter?: Profile
  reported_user?: Profile
  reported_listing?: Listing
}

export interface AdminLog {
  id: string
  admin_id: string
  action: string
  target_type: string
  target_id: string | null
  details: Record<string, unknown>
  ip_address: string | null
  created_at: string
  admin?: Profile
}

export interface ListingFilters {
  search?: string
  category_id?: string
  listing_type?: ListingType
  condition?: ListingCondition
  min_price?: number
  max_price?: number
  city?: string
  sort_by?: 'newest' | 'popular' | 'price_asc' | 'price_desc'
  flash_sale?: boolean
  page?: number
  limit?: number
}

export interface AdminStats {
  total_users: number
  verified_users: number
  pending_kyc: number
  total_listings: number
  pending_listings: number
  approved_listings: number
  total_conversations: number
  pending_reports: number
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  limit: number
  total_pages: number
}

export interface SellerPublicProfile {
  id: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  city: string | null
  verification_status: VerificationStatus
  average_rating: number
  review_count: number
  member_since: string
  listings_count: number
}

export interface SellerReview {
  id: string
  seller_id: string
  reviewer_id: string
  listing_id: string | null
  rating: number
  comment: string | null
  created_at: string
  reviewer?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>
}

export interface PriceOffer {
  id: string
  listing_id: string
  buyer_id: string
  seller_id: string
  amount: number
  counter_amount: number | null
  currency: string
  message: string | null
  status: OfferStatus
  responded_at: string | null
  expires_at: string | null
  created_at: string
  buyer?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>
  listing?: Pick<Listing, 'id' | 'title' | 'price' | 'currency'>
}

export interface SearchAlert {
  id: string
  user_id: string
  name: string
  filters: ListingFilters
  is_active: boolean
  last_notified_at: string | null
  created_at: string
}

export interface PushSubscriptionRecord {
  id: string
  user_id: string
  endpoint: string
  p256dh: string
  auth_key: string
  created_at: string
}
