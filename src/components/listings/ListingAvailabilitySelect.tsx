import { toast } from 'sonner'
import {
  getListingAvailability,
  LISTING_AVAILABILITY_OPTIONS,
  type ListingAvailabilityStatus,
} from '@/lib/listing-availability'
import { useUpdateListingAvailability } from '@/hooks'
import { cn } from '@/lib/utils'
import type { Listing } from '@/types'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

interface ListingAvailabilitySelectProps {
  listing: Listing
  className?: string
}

export function ListingAvailabilitySelect({ listing, className }: ListingAvailabilitySelectProps) {
  const current = getListingAvailability(listing)
  const { mutate, isPending } = useUpdateListingAvailability()

  const handleChange = (status: ListingAvailabilityStatus) => {
    if (status === current || isPending) return
    mutate(
      { id: listing.id, availability: status },
      {
        onSuccess: () => {
          const label = LISTING_AVAILABILITY_OPTIONS.find((o) => o.value === status)?.label
          toast.success(`Statut mis à jour : ${label}`)
        },
        onError: (err) => toast.error(getSupabaseErrorMessage(err)),
      }
    )
  }

  if (listing.status !== 'approved') {
    return (
      <p className="text-[11px] text-gray-500">
        Disponible après approbation de l&apos;annonce
      </p>
    )
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
        Statut de l&apos;annonce
      </p>
      <div className="flex flex-wrap gap-1">
        {LISTING_AVAILABILITY_OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            disabled={isPending}
            onClick={() => handleChange(value)}
            className={cn(
              'px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide border transition-colors',
              current === value
                ? 'bg-black text-white border-black'
                : 'bg-white text-gray-600 border-gray-200 hover:border-black hover:text-black',
              isPending && 'opacity-50 pointer-events-none'
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
