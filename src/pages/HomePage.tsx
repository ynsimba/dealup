import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { AppHeader } from '@/components/layout/AppHeader'
import { PromoSections } from '@/components/home/PromoSections'
import { FlashSaleSection } from '@/components/home/FlashSaleSection'
import { SponsoredSection } from '@/components/home/SponsoredSection'
import { FloatingWidgets } from '@/components/home/FloatingWidgets'
import { MobileBottomNav } from '@/components/layout/Layout'
import { KycBanner } from '@/components/kyc/KycBanner'
import { ProductCard } from '@/components/listings/ProductCard'
import { ListingGridSkeleton } from '@/components/ui'
import {
  useFlashSaleListings,
  useRecommendedListings,
  usePromoSuperDeals,
  usePromoTopTrends,
} from '@/hooks'

export function HomePage() {
  const { listings, isLoading: loadingRecommended, isPersonalized } = useRecommendedListings(12)
  const { listings: dealsListings, isLoading: loadingDeals } = usePromoSuperDeals(6)
  const { listings: trendsListings, isLoading: loadingTrends } = usePromoTopTrends(6)
  const { data: flashListings, isLoading: loadingFlash } = useFlashSaleListings(12)

  return (
    <div className="min-h-screen bg-[#f7f7f7] text-black">
      <AppHeader />
      <FloatingWidgets />

      <main className="pb-20 md:pb-8">
        {/* Bannière KYC si nécessaire */}
        <div className="max-w-[1400px] mx-auto px-2 md:px-4 pt-2">
          <KycBanner />
        </div>

        {/* Ventes flash */}
        <FlashSaleSection listings={flashListings || []} isLoading={loadingFlash} />

        <SponsoredSection />

        {/* Super Deals + Top Trends */}
        <div className="pt-2">
          <PromoSections
            dealsListings={dealsListings}
            trendsListings={trendsListings}
            isLoadingDeals={loadingDeals}
            isLoadingTrends={loadingTrends}
          />
        </div>

        {/* Grille produits principale */}
        <section className="max-w-[1400px] mx-auto px-2 md:px-4 pt-4">
          <div className="flex items-center justify-between mb-3 px-1">
            <div>
              <h2 className="text-sm md:text-base font-bold text-black">Recommandé pour vous</h2>
              {isPersonalized && (
                <p className="text-[10px] text-gray-500 mt-0.5">
                  Basé sur vos consultations et recherches récentes
                </p>
              )}
            </div>
            <Link to="/search" className="text-gray-400 hover:text-black flex items-center">
              <ChevronRight className="h-5 w-5" />
            </Link>
          </div>

          {loadingRecommended ? (
            <ListingGridSkeleton count={12} />
          ) : listings.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-3">
              {listings.map((listing) => (
                <ProductCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-sm">
              <p className="text-gray-500 text-sm">Aucune annonce pour le moment.</p>
              <Link to="/listings/new" className="inline-block mt-3 px-6 py-2 bg-black text-white text-sm font-medium">
                Publier une annonce
              </Link>
            </div>
          )}

          {listings.length > 0 && (
            <div className="text-center mt-6">
              <Link
                to="/search"
                className="inline-block px-8 py-2.5 border border-black text-sm font-medium hover:bg-black hover:text-white transition-colors"
              >
                Voir plus
              </Link>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-8">
        <div className="max-w-[1400px] mx-auto px-4 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-[11px] md:text-xs text-gray-600">
            <div>
              <p className="font-black text-black text-sm tracking-widest mb-3">DEALUP</p>
              <p>Marketplace sécurisée avec vérification KYC.</p>
            </div>
            <div>
              <p className="font-bold text-black mb-2">Acheter</p>
              <ul className="space-y-1">
                <li><Link to="/search" className="hover:underline">Toutes les annonces</Link></li>
                <li><Link to="/search?sort=newest" className="hover:underline">Nouveautés</Link></li>
                <li><Link to="/search?flash=1" className="hover:underline">Ventes flash</Link></li>
                <li><Link to="/search?sort=popular" className="hover:underline">Populaires</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-black mb-2">Vendre</p>
              <ul className="space-y-1">
                <li><Link to="/listings/new" className="hover:underline">Publier</Link></li>
                <li><Link to="/dashboard/kyc" className="hover:underline">Vérification</Link></li>
                <li><Link to="/dashboard/listings" className="hover:underline">Mes annonces</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-black mb-2">Aide</p>
              <ul className="space-y-1">
                <li><Link to="/messages" className="hover:underline">Contact</Link></li>
                <li><Link to="/dashboard" className="hover:underline">Mon compte</Link></li>
                <li><Link to="/dashboard/favorites" className="hover:underline">Favoris</Link></li>
              </ul>
            </div>
          </div>
          <p className="text-center text-[10px] text-gray-400 mt-8 pt-4 border-t border-gray-100">
            © {new Date().getFullYear()} DEALUP. Tous droits réservés.
          </p>
        </div>
      </footer>

      <MobileBottomNav />
    </div>
  )
}
