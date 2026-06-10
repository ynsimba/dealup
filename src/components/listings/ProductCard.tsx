import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { formatPrice, cn } from '@/lib/utils'
import type { Listing } from '@/types'

interface ProductCardProps {
  listing: Listing
  onFavorite?: (id: string) => void
  isFavorited?: boolean
  sponsored?: boolean
}

export function ProductCard({ listing, onFavorite, isFavorited, sponsored }: ProductCardProps) {
  const primaryImage = listing.images?.find((img) => img.is_primary) || listing.images?.[0]

  return (
    <Link
      to={`/listings/${listing.id}`}
      className="group block bg-white rounded-sm overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-[3/4] bg-[#f5f5f5] overflow-hidden">
        {primaryImage ? (
          <img
            src={primaryImage.url}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
            Pas d'image
          </div>
        )}

        {(sponsored || listing.is_sponsored) && (
          <span className="absolute top-1.5 left-1.5 bg-indigo-600 text-white text-[8px] font-black px-1.5 py-0.5 uppercase tracking-wide z-10">
            Sponsorisé
          </span>
        )}

        {listing.listing_type === 'rent' && !(sponsored || listing.is_sponsored) && (
          <span className="absolute top-1.5 left-1.5 bg-black text-white text-[9px] font-medium px-1.5 py-0.5">
            Location
          </span>
        )}

        {listing.is_flash_sale && (
          <span className="absolute top-1.5 right-1.5 bg-red-600 text-white text-[8px] font-black px-1.5 py-0.5 uppercase tracking-wide z-10">
            {listing.flash_sale_badge || 'FLASH'}
          </span>
        )}

        {onFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              onFavorite(listing.id)
            }}
            className="absolute top-1.5 right-1.5 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Heart className={cn('h-3.5 w-3.5', isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-600')} />
          </button>
        )}

        {listing.seller?.verification_status === 'verified' && (
          <span className="absolute bottom-1.5 left-1.5 bg-white/90 text-[8px] font-bold px-1 py-0.5 text-black">
            ✓ Vérifié
          </span>
        )}
      </div>

      <div className="px-1.5 py-2">
        <p className="text-xs md:text-sm font-bold text-black leading-tight">
          {formatPrice(listing.price, listing.currency)}
          {listing.listing_type === 'rent' && (
            <span className="text-[10px] font-normal text-gray-500">/mois</span>
          )}
        </p>
        <p className="text-[10px] md:text-[11px] text-gray-600 mt-0.5 line-clamp-2 leading-snug">
          {listing.title}
        </p>
      </div>
    </Link>
  )
}
