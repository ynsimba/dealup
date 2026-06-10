import type { Listing } from '@/types'

export type ListingAvailabilityStatus = 'available' | 'unavailable' | 'sold'

export const LISTING_AVAILABILITY_OPTIONS: {
  value: ListingAvailabilityStatus
  label: string
  description: string
}[] = [
  { value: 'available', label: 'Disponible', description: 'Visible sur le site' },
  { value: 'unavailable', label: 'Indisponible', description: 'Masquée temporairement' },
  { value: 'sold', label: 'Vendu', description: 'Masquée — transaction terminée' },
]

export const LISTING_AVAILABILITY_LABELS: Record<ListingAvailabilityStatus, string> = {
  available: 'Disponible',
  unavailable: 'Indisponible',
  sold: 'Vendu',
}

export function getListingAvailability(
  listing: Pick<Listing, 'availability_status' | 'is_available'>
): ListingAvailabilityStatus {
  if (
    listing.availability_status === 'available' ||
    listing.availability_status === 'unavailable' ||
    listing.availability_status === 'sold'
  ) {
    return listing.availability_status
  }
  return listing.is_available ? 'available' : 'unavailable'
}

export function availabilityToPayload(status: ListingAvailabilityStatus) {
  return {
    availability_status: status,
    is_available: status === 'available',
  }
}
