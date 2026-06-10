import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, MapPin } from 'lucide-react'
import { formatPrice, cn } from '@/lib/utils'
import { Badge, VerificationBadge } from '@/components/ui'
import type { Listing } from '@/types'

interface ListingCardProps {
  listing: Listing
  onFavorite?: (id: string) => void
  isFavorited?: boolean
}

export function ListingCard({ listing, onFavorite, isFavorited }: ListingCardProps) {
  const primaryImage = listing.images?.find((img) => img.is_primary) || listing.images?.[0]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <Link
        to={`/listings/${listing.id}`}
        className="group block rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800">
          {primaryImage ? (
            <img
              src={primaryImage.url}
              alt={listing.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              Pas d'image
            </div>
          )}
          <div className="absolute top-2 left-2 flex gap-1.5">
            <Badge variant={listing.listing_type === 'rent' ? 'info' : 'default'}>
              {listing.listing_type === 'rent' ? 'Location' : 'Vente'}
            </Badge>
          </div>
          {onFavorite && (
            <button
              onClick={(e) => {
                e.preventDefault()
                onFavorite(listing.id)
              }}
              className={cn(
                'absolute top-2 right-2 p-2 rounded-full backdrop-blur-sm transition-colors',
                isFavorited
                  ? 'bg-red-500 text-white'
                  : 'bg-white/80 dark:bg-slate-900/80 text-slate-600 hover:text-red-500'
              )}
            >
              <Heart className={cn('h-4 w-4', isFavorited && 'fill-current')} />
            </button>
          )}
        </div>

        <div className="p-4">
          <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
            {formatPrice(listing.price, listing.currency)}
            {listing.listing_type === 'rent' && (
              <span className="text-sm font-normal text-slate-500">/mois</span>
            )}
          </p>
          <h3 className="mt-1 font-medium text-slate-900 dark:text-white line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {listing.title}
          </h3>
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
            {listing.city && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {listing.city}
              </span>
            )}
          </div>
          {listing.seller && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">{listing.seller.full_name}</span>
              {listing.seller.verification_status === 'verified' && (
                <VerificationBadge status="verified" />
              )}
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  )
}
