import { Link, useParams } from 'react-router-dom'
import { MapPin, Package } from 'lucide-react'
import { MainLayout, MobileBottomNav } from '@/components/layout/Layout'
import { Avatar, VerificationBadge, ListingGridSkeleton } from '@/components/ui'
import { ProductCard } from '@/components/listings/ProductCard'
import { RatingBadge } from '@/components/seller/StarRating'
import { SellerReviews } from '@/components/seller/SellerReviews'
import { AdminPageHeader, AdminWidget, AdminWidgetBody, AdminEmptyState } from '@/components/admin/AdminWidgets'
import { SeoHead } from '@/components/seo'
import { useSellerProfile, useSellerListings } from '@/hooks'
import { formatRelativeTime } from '@/lib/utils'

export function SellerProfilePage() {
  const { sellerId = '' } = useParams<{ sellerId: string }>()
  const { data: profile, isLoading, isError } = useSellerProfile(sellerId)
  const { data: listings, isLoading: loadingListings } = useSellerListings(sellerId)

  if (isLoading) {
    return (
      <MainLayout>
        <div className="max-w-[1400px] mx-auto px-2 md:px-4 py-4">
          <ListingGridSkeleton count={6} />
        </div>
        <MobileBottomNav />
      </MainLayout>
    )
  }

  if (isError || !profile) {
    return (
      <MainLayout>
        <div className="max-w-[1400px] mx-auto px-4 py-12 text-center">
          <p className="text-sm text-gray-500">Vendeur introuvable.</p>
          <Link to="/search" className="text-sm font-bold underline mt-4 inline-block">
            Retour à la recherche
          </Link>
        </div>
        <MobileBottomNav />
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <SeoHead
        title={`${profile.full_name || 'Vendeur'} — DEALUP`}
        description={`Profil vendeur sur DEALUP. ${profile.listings_count} annonce(s), note ${profile.average_rating}/5.`}
      />
      <div className="max-w-[1400px] mx-auto px-2 md:px-4 py-4 space-y-4">
        <AdminWidget>
          <AdminWidgetBody className="flex flex-col sm:flex-row gap-4 items-start">
            <Avatar src={profile.avatar_url} name={profile.full_name} size="lg" />
            <div className="flex-1 min-w-0">
              <h1 className="text-lg md:text-xl font-black text-black">
                {profile.full_name || 'Vendeur'}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <VerificationBadge status={profile.verification_status} />
                <RatingBadge rating={profile.average_rating} count={profile.review_count} />
              </div>
              {profile.city && (
                <p className="text-xs text-gray-500 mt-2 inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.city}
                </p>
              )}
              {profile.bio && (
                <p className="text-sm text-gray-600 mt-3 whitespace-pre-wrap">{profile.bio}</p>
              )}
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-3">
                Membre depuis {formatRelativeTime(profile.member_since)}
              </p>
            </div>
            <div className="shrink-0 text-center sm:text-right">
              <p className="text-2xl font-black text-black">{profile.listings_count}</p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400 inline-flex items-center gap-1">
                <Package className="h-3.5 w-3.5" />
                Annonces
              </p>
            </div>
          </AdminWidgetBody>
        </AdminWidget>

        <section>
          <AdminPageHeader title="Annonces" description="Articles publiés par ce vendeur." />
          {loadingListings ? (
            <ListingGridSkeleton count={6} />
          ) : listings?.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-3">
              {listings.map((listing) => (
                <ProductCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <AdminEmptyState>Aucune annonce active.</AdminEmptyState>
          )}
        </section>

        <section>
          <AdminPageHeader title="Avis" description="Notes et commentaires des acheteurs." />
          <SellerReviews sellerId={sellerId} />
        </section>
      </div>
      <MobileBottomNav />
    </MainLayout>
  )
}
