import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MainLayout, MobileBottomNav } from '@/components/layout/Layout'
import { SearchFilters } from '@/components/listings/SearchFilters'
import { SaveSearchAlertButton } from '@/components/search/SaveSearchAlertButton'
import { ProductCard } from '@/components/listings/ProductCard'
import { ListingGridSkeleton } from '@/components/ui'
import { useListings, useToggleFavorite, useAuth, useCategories } from '@/hooks'
import { useVisitorPreferencesStore } from '@/store/visitor-preferences'
import type { ListingFilters, Listing } from '@/types'

export function SearchPage() {
  const [searchParams] = useSearchParams()
  const flashOnly = searchParams.get('flash') === '1'
  const [filters, setFilters] = useState<ListingFilters>({
    sort_by: 'newest',
    page: 1,
    limit: 24,
    flash_sale: flashOnly,
  })
  const { data, isLoading } = useListings(filters)
  const { data: categories } = useCategories()
  const { mutate: toggleFavorite } = useToggleFavorite()
  const { isAuthenticated } = useAuth()
  const recordCategory = useVisitorPreferencesStore((s) => s.recordCategory)
  const recordSearch = useVisitorPreferencesStore((s) => s.recordSearch)
  const recordListingType = useVisitorPreferencesStore((s) => s.recordListingType)
  const recordFavorite = useVisitorPreferencesStore((s) => s.recordFavorite)

  useEffect(() => {
    setFilters((current) => ({
      ...current,
      flash_sale: flashOnly,
      page: 1,
    }))
  }, [flashOnly])

  useEffect(() => {
    if (!filters.category_id || !categories) return
    const category = categories.find((item) => item.id === filters.category_id)
    if (category) recordCategory(category.slug, category.id)
  }, [filters.category_id, categories, recordCategory])

  useEffect(() => {
    if (filters.listing_type) recordListingType(filters.listing_type)
  }, [filters.listing_type, recordListingType])

  useEffect(() => {
    const query = filters.search?.trim()
    if (!query || query.length < 2) return
    const timer = window.setTimeout(() => recordSearch(query), 700)
    return () => window.clearTimeout(timer)
  }, [filters.search, recordSearch])

  const handleFavorite = (listing: Listing) => {
    if (!listing.is_favorited) recordFavorite(listing)
    toggleFavorite(listing.id)
  }

  return (
    <MainLayout>
      <div className="max-w-[1400px] mx-auto px-2 md:px-4 py-4">
        <h1 className="text-sm md:text-base font-bold mb-3 px-1">
          {flashOnly ? 'Ventes flash' : 'Résultats de recherche'}
        </h1>
        <SearchFilters filters={filters} onChange={setFilters} />
        <div className="mt-2 px-1">
          <SaveSearchAlertButton filters={filters} />
        </div>

        <div className="mt-4">
          {isLoading ? (
            <ListingGridSkeleton />
          ) : (
            <>
              <p className="text-[11px] text-gray-500 mb-3 px-1">
                {data?.count || 0} article{(data?.count || 0) !== 1 ? 's' : ''}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-3">
                {data?.data.map((listing) => (
                  <ProductCard
                    key={listing.id}
                    listing={listing}
                    isFavorited={listing.is_favorited}
                    onFavorite={isAuthenticated ? () => handleFavorite(listing) : undefined}
                  />
                ))}
              </div>
              {data && data.total_pages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  <button
                    type="button"
                    disabled={filters.page === 1}
                    onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
                    className="px-6 py-2 text-xs border border-black disabled:opacity-30 hover:bg-black hover:text-white transition-colors"
                  >
                    Précédent
                  </button>
                  <span className="flex items-center text-xs text-gray-500">
                    {filters.page} / {data.total_pages}
                  </span>
                  <button
                    type="button"
                    disabled={filters.page === data.total_pages}
                    onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
                    className="px-6 py-2 text-xs border border-black disabled:opacity-30 hover:bg-black hover:text-white transition-colors"
                  >
                    Suivant
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <MobileBottomNav />
    </MainLayout>
  )
}
