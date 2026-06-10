import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { ProductCard } from '@/components/listings/ProductCard'
import { ListingGridSkeleton } from '@/components/ui'
import { useSponsoredListings } from '@/hooks'

export function SponsoredSection() {
  const { data: listings, isLoading } = useSponsoredListings(6)

  if (isLoading) return <ListingGridSkeleton count={6} />
  if (!listings?.length) return null

  return (
    <section className="pt-4">
      <div className="flex items-center justify-between px-3 md:px-4 mb-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">Sponsorisé</p>
          <h2 className="text-sm md:text-base font-bold">Annonces mises en avant</h2>
        </div>
        <Link
          to="/search?sponsored=1"
          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-gray-500 hover:text-black"
        >
          Voir plus <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 md:gap-3 px-2 md:px-4">
        {listings.map((listing) => (
          <ProductCard key={listing.id} listing={listing} sponsored />
        ))}
      </div>
    </section>
  )
}
