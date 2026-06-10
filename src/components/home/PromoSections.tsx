import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import type { Listing } from '@/types'

interface PromoRowProps {
  title: string
  titleAccent?: string
  accentClass?: string
  listings: Listing[]
  linkTo?: string
  variant?: 'deals' | 'trends'
}

export function PromoRow({ title, titleAccent, accentClass, listings, linkTo = '/search', variant = 'deals' }: PromoRowProps) {
  return (
    <div className="bg-white rounded-sm overflow-hidden flex-1 min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-100">
        <div className="flex items-baseline gap-1">
          <span className="text-sm md:text-base font-bold text-black">{title}</span>
          {titleAccent && (
            <span className={`text-sm md:text-base font-bold italic ${accentClass || 'text-red-600'}`}>
              {titleAccent}
            </span>
          )}
        </div>
        <Link to={linkTo} className="text-gray-400 hover:text-black transition-colors">
          <ChevronRight className="h-5 w-5" />
        </Link>
      </div>

      {/* Products horizontal scroll */}
      <div className="flex gap-2 p-2 overflow-x-auto scrollbar-hide">
        {listings.length === 0 ? (
          Array.from({ length: variant === 'deals' ? 4 : 5 }).map((_, i) => (
            <div key={i} className="shrink-0 w-[120px] md:w-[140px]">
              <div className="aspect-square bg-gray-100 rounded-sm animate-pulse" />
              <div className="h-3 bg-gray-100 rounded mt-1.5 animate-pulse" />
            </div>
          ))
        ) : (
          listings.map((listing) => {
            const img = listing.images?.find((i) => i.is_primary) || listing.images?.[0]
            return (
              <Link
                key={listing.id}
                to={`/listings/${listing.id}`}
                className="shrink-0 w-[120px] md:w-[140px] group"
              >
                <div className="aspect-square bg-[#f5f5f5] rounded-sm overflow-hidden relative">
                  {img ? (
                    <img
                      src={img.url}
                      alt={listing.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
                      Pas d'image
                    </div>
                  )}
                  {variant === 'deals' && (
                    <span className="absolute bottom-1 left-1 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-sm">
                      -
                      {listing.promo_super_deal_discount ??
                        10 + (listing.id.charCodeAt(0) % 25)}
                      %
                    </span>
                  )}
                </div>
                <p className="text-[11px] md:text-xs font-bold text-black mt-1.5 truncate">
                  {formatPrice(listing.price, listing.currency)}
                </p>
                <p className="text-[10px] text-gray-500 truncate">{listing.title}</p>
              </Link>
            )
          })
        )}
      </div>
    </div>
  )
}

interface PromoSectionsProps {
  dealsListings: Listing[]
  trendsListings: Listing[]
  isLoadingDeals?: boolean
  isLoadingTrends?: boolean
}

export function PromoSections({
  dealsListings,
  trendsListings,
  isLoadingDeals,
  isLoadingTrends,
}: PromoSectionsProps) {
  return (
    <section className="max-w-[1400px] mx-auto px-2 md:px-4 pb-4">
      <div className="flex flex-col md:flex-row gap-2 md:gap-3">
        <PromoRow
          title="Super"
          titleAccent="Deals"
          accentClass="text-red-600"
          listings={isLoadingDeals ? [] : dealsListings}
          linkTo="/search?sort=price_asc"
          variant="deals"
        />
        <PromoRow
          title="Top"
          titleAccent="Trends"
          accentClass="text-black"
          listings={isLoadingTrends ? [] : trendsListings}
          linkTo="/search?sort=popular"
          variant="trends"
        />
      </div>
    </section>
  )
}
