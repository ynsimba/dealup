import { Link } from 'react-router-dom'
import { ChevronRight, Zap, Clock } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import type { Listing } from '@/types'

function formatCountdown(endsAt: string) {
  const diff = new Date(endsAt).getTime() - Date.now()
  if (diff <= 0) return null

  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  if (hours >= 48) {
    const days = Math.floor(hours / 24)
    return `${days}j restants`
  }
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes} min`
}

interface FlashSaleSectionProps {
  listings: Listing[]
  isLoading?: boolean
}

export function FlashSaleSection({ listings, isLoading }: FlashSaleSectionProps) {
  // N'afficher que lorsque les données sont chargées et qu'il y a des ventes flash
  if (isLoading || listings.length === 0) return null

  return (
    <section className="max-w-[1400px] mx-auto px-2 md:px-4 pt-2">
      <div className="bg-black text-white overflow-hidden">
        <div className="flex items-center justify-between px-3 md:px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-yellow-400 fill-yellow-400" />
            <div>
              <h2 className="text-sm md:text-base font-black uppercase tracking-wide">
                Ventes flash
              </h2>
              <p className="text-[10px] md:text-[11px] text-gray-400">
                Offres promotionnelles sélectionnées par DEALUP
              </p>
            </div>
          </div>
          <Link
            to="/search?flash=1"
            className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide hover:text-yellow-400 transition-colors"
          >
            Tout voir
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex gap-2 p-2 md:p-3 overflow-x-auto scrollbar-hide bg-gradient-to-r from-black via-gray-900 to-black">
          {listings.map((listing) => {
            const img = listing.images?.find((i) => i.is_primary) || listing.images?.[0]
            const countdown = listing.flash_sale_ends_at
              ? formatCountdown(listing.flash_sale_ends_at)
              : null

            return (
              <Link
                key={listing.id}
                to={`/listings/${listing.id}`}
                className="shrink-0 w-[130px] md:w-[150px] group"
              >
                <div className="aspect-square bg-white/5 overflow-hidden relative border border-white/10 group-hover:border-yellow-400/60 transition-colors">
                  {img ? (
                    <img
                      src={img.url}
                      alt={listing.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500 text-xs">
                      Pas d&apos;image
                    </div>
                  )}
                  <span className="absolute top-1 left-1 bg-red-600 text-white text-[8px] md:text-[9px] font-black px-1.5 py-0.5 uppercase tracking-wide">
                    {listing.flash_sale_badge || 'VENTE FLASH'}
                  </span>
                  {countdown && (
                    <span className="absolute bottom-1 left-1 right-8 bg-black/80 text-yellow-400 text-[8px] font-bold px-1 py-0.5 flex items-center gap-0.5 truncate">
                      <Clock className="h-2.5 w-2.5 shrink-0" />
                      {countdown}
                    </span>
                  )}
                </div>
                <p className="text-[11px] md:text-xs font-black text-yellow-400 mt-1.5 truncate">
                  {formatPrice(listing.price, listing.currency)}
                </p>
                <p className="text-[10px] text-gray-400 truncate">{listing.title}</p>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
