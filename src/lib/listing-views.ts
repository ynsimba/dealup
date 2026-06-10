export interface ListingViewsViewer {
  userId?: string
  isAdmin?: boolean
}

export function canViewListingViews(
  sellerId: string,
  viewer?: ListingViewsViewer | null
): boolean {
  if (!viewer) return false
  if (viewer.isAdmin) return true
  return !!viewer.userId && viewer.userId === sellerId
}

export function redactListingViews<T extends { seller_id: string; views_count: number }>(
  listing: T,
  viewer?: ListingViewsViewer | null
): T {
  if (canViewListingViews(listing.seller_id, viewer)) return listing
  return { ...listing, views_count: 0 }
}
