import { useState, useEffect, useRef, type ReactNode } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Heart,
  MapPin,
  Eye,
  MessageCircle,
  Phone,
  Flag,
} from 'lucide-react'
import { toast } from 'sonner'
import { MainLayout, MobileBottomNav } from '@/components/layout/Layout'
import { Button, Avatar, VerificationBadge, Skeleton } from '@/components/ui'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminBadge,
  AdminEmptyState,
} from '@/components/admin/AdminWidgets'
import { VerifiedOnlyGate } from '@/components/kyc/KycBanner'
import { ReportAccountDialog } from '@/components/reports/ReportAccountDialog'
import { ShareMenu } from '@/components/share'
import { OfferPanel } from '@/components/offers/OfferPanel'
import { SellerReviews } from '@/components/seller/SellerReviews'
import { RatingBadge } from '@/components/seller/StarRating'
import { ListingAvailabilitySelect } from '@/components/listings/ListingAvailabilitySelect'
import { useListing, useToggleFavorite, useAuth } from '@/hooks'
import { formatPrice, formatRelativeTime, CONDITION_LABELS } from '@/lib/utils'
import {
  getListingAvailability,
  LISTING_AVAILABILITY_LABELS,
} from '@/lib/listing-availability'
import { messageService } from '@/services/message.service'
import { useMessageStore } from '@/store'
import { useVisitorPreferencesStore } from '@/store/visitor-preferences'
import { SeoHead, ListingSeo } from '@/components/seo'
import { absoluteUrl } from '@/lib/seo'
import { canViewListingViews } from '@/lib/listing-views'
import type { ListingImage } from '@/types'

function ListingDetailSkeleton() {
  return (
    <div className="grid lg:grid-cols-2 gap-3">
      <AdminWidget>
        <AdminWidgetBody>
          <Skeleton className="aspect-[4/3] w-full rounded-none bg-gray-100" />
        </AdminWidgetBody>
      </AdminWidget>
      <div className="space-y-3">
        <AdminWidget>
          <AdminWidgetBody className="space-y-3">
            <Skeleton className="h-4 w-24 rounded-none bg-gray-100" />
            <Skeleton className="h-8 w-3/4 rounded-none bg-gray-100" />
            <Skeleton className="h-10 w-1/3 rounded-none bg-gray-100" />
          </AdminWidgetBody>
        </AdminWidget>
        <AdminWidget>
          <AdminWidgetBody>
            <Skeleton className="h-24 w-full rounded-none bg-gray-100" />
          </AdminWidgetBody>
        </AdminWidget>
      </div>
    </div>
  )
}

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: listing, isLoading, isError, refetch } = useListing(id ?? '')
  const { mutate: toggleFavorite } = useToggleFavorite()
  const { isAuthenticated, isVerified, user, isAdmin } = useAuth()
  const openChat = useMessageStore((s) => s.openChat)
  const [reportOpen, setReportOpen] = useState(false)
  const [activeImage, setActiveImage] = useState<ListingImage | null>(null)
  const recordView = useVisitorPreferencesStore((s) => s.recordView)
  const recordFavorite = useVisitorPreferencesStore((s) => s.recordFavorite)
  const trackedViewRef = useRef<string | null>(null)

  useEffect(() => {
    if (!listing || trackedViewRef.current === listing.id) return
    trackedViewRef.current = listing.id
    recordView(listing)
  }, [listing, recordView])

  const handleContact = async () => {
    if (!user || !listing) return
    try {
      const conv = await messageService.getOrCreateConversation(
        user.id,
        listing.seller_id,
        listing.id
      )
      openChat(conv.id)
    } catch {
      toast.error('Impossible de démarrer la conversation')
    }
  }

  const pageShell = (content: ReactNode, seo?: ReactNode) => (
    <MainLayout>
      {seo}
      <div className="max-w-[1400px] mx-auto px-2 md:px-4 py-6">
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500 hover:text-black mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour aux annonces
        </Link>
        {content}
      </div>
      <MobileBottomNav />
    </MainLayout>
  )

  if (isLoading) {
    return pageShell(<ListingDetailSkeleton />, <SeoHead title="Annonce" path={id ? `/listings/${id}` : undefined} />)
  }

  if (isError) {
    return pageShell(
      <AdminEmptyState>
        <p className="text-black font-bold mb-1">Erreur de chargement</p>
        <p className="text-xs text-gray-500 mb-4">Impossible de charger cette annonce.</p>
        <div className="flex flex-wrap gap-2 justify-center">
          <Button size="sm" onClick={() => refetch()}>Réessayer</Button>
          <Link to="/search">
            <Button size="sm" variant="outline">Retour à la recherche</Button>
          </Link>
        </div>
      </AdminEmptyState>,
      <SeoHead title="Erreur de chargement" noindex path={id ? `/listings/${id}` : undefined} />
    )
  }

  if (!listing) {
    return pageShell(
      <AdminEmptyState>
        <p className="text-black font-bold mb-1">Annonce introuvable</p>
        <p className="text-xs text-gray-500 mb-4">Cette annonce n&apos;existe pas ou a été supprimée.</p>
        <Link to="/search">
          <Button size="sm" variant="outline">Retour à la recherche</Button>
        </Link>
      </AdminEmptyState>,
      <SeoHead title="Annonce introuvable" noindex />
    )
  }

  const images = Array.isArray(listing.images) ? listing.images : []
  const primaryImage = images.find((i) => i.is_primary) || images[0]
  const displayImage = activeImage || primaryImage
  const availability = getListingAvailability(listing)
  const isOwner = user?.id === listing.seller_id
  const canSeeViews = canViewListingViews(listing.seller_id, { userId: user?.id, isAdmin })
  const isPubliclyAvailable = availability === 'available' && listing.status === 'approved'

  return pageShell(
    <>
      <ListingSeo listing={listing} />

      <AdminPageHeader
        title={listing.title}
        description={[listing.location, listing.city].filter(Boolean).join(' · ') || undefined}
      />

      <div className="grid lg:grid-cols-2 gap-3">
        <AdminWidget>
          <AdminWidgetBody>
            <div className="aspect-[4/3] overflow-hidden border border-gray-200 bg-[#f7f7f7]">
              {displayImage ? (
                <img
                  src={displayImage.url}
                  alt={listing.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400 uppercase tracking-wide">
                  Pas d&apos;image
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 mt-3 overflow-x-auto">
                {images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`h-20 w-20 shrink-0 border overflow-hidden ${
                      displayImage?.id === img.id ? 'border-black' : 'border-gray-200'
                    }`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </AdminWidgetBody>
        </AdminWidget>

        <div className="space-y-3">
          <AdminWidget>
            <AdminWidgetBody>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-2 mb-3">
                    <AdminBadge variant={listing.listing_type === 'rent' ? 'muted' : 'default'}>
                      {listing.listing_type === 'rent' ? 'Location' : 'Vente'}
                    </AdminBadge>
                    <AdminBadge variant="muted">
                      {CONDITION_LABELS[listing.condition] ?? listing.condition}
                    </AdminBadge>
                    {!isPubliclyAvailable && (
                      <AdminBadge variant={availability === 'sold' ? 'danger' : 'warning'}>
                        {LISTING_AVAILABILITY_LABELS[availability]}
                      </AdminBadge>
                    )}
                    {listing.is_flash_sale && (
                      <AdminBadge variant="danger">
                        {listing.flash_sale_badge || 'Vente flash'}
                      </AdminBadge>
                    )}
                    {listing.category?.name && (
                      <AdminBadge variant="muted">{listing.category.name}</AdminBadge>
                    )}
                  </div>

                  <p className="text-2xl md:text-3xl font-black text-black tabular-nums">
                    {formatPrice(listing.price, listing.currency)}
                    {listing.listing_type === 'rent' && (
                      <span className="text-sm font-medium text-gray-500"> / mois</span>
                    )}
                  </p>

                  <dl className="grid gap-1.5 text-xs mt-4">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      <span className="text-black">{listing.location}</span>
                    </div>
                    {canSeeViews && (
                      <div className="flex items-center gap-1.5">
                        <Eye className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        <span className="text-gray-500">{listing.views_count} vues</span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-400">Publié : </span>
                      <span className="text-black">{formatRelativeTime(listing.created_at)}</span>
                    </div>
                  </dl>
                </div>

                <div className="flex gap-2 shrink-0">
                  {isAuthenticated && (
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        if (!listing.is_favorited) recordFavorite(listing)
                        toggleFavorite(listing.id)
                      }}
                      title="Favoris"
                    >
                      <Heart
                        className={`h-4 w-4 ${listing.is_favorited ? 'fill-red-500 text-red-500' : ''}`}
                      />
                    </Button>
                  )}
                  <ShareMenu
                    content={{
                      title: listing.title,
                      url: absoluteUrl(`/listings/${listing.id}`),
                      text: `${listing.title} — ${formatPrice(listing.price, listing.currency)} sur DEALUP`,
                      imageUrl:
                        activeImage?.url ??
                        listing.images?.find((image) => image.is_primary)?.url ??
                        listing.images?.[0]?.url,
                    }}
                  />
                  {isAuthenticated && user?.id !== listing.seller_id && (
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setReportOpen(true)}
                      title="Signaler ce vendeur"
                    >
                      <Flag className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </AdminWidgetBody>
          </AdminWidget>

          <AdminWidget>
            <AdminWidgetBody>
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                Description
              </h3>
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {listing.description}
              </p>
            </AdminWidgetBody>
          </AdminWidget>

          {listing.seller && (
            <AdminWidget>
              <AdminWidgetBody>
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                  Vendeur
                </h3>
                <div className="flex items-center justify-between gap-3">
                  <Link to={`/vendeur/${listing.seller_id}`} className="flex items-center gap-3 min-w-0 hover:opacity-80">
                    <Avatar src={listing.seller.avatar_url} name={listing.seller.full_name} size="lg" />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-black truncate">
                        {listing.seller.full_name}
                      </p>
                      <VerificationBadge status={listing.seller.verification_status} />
                      {(listing.seller.review_count ?? 0) > 0 && (
                        <div className="mt-1">
                          <RatingBadge
                            rating={listing.seller.average_rating ?? 0}
                            count={listing.seller.review_count ?? 0}
                          />
                        </div>
                      )}
                    </div>
                  </Link>
                  {isAuthenticated && user?.id !== listing.seller_id && (
                    <Button variant="outline" size="sm" onClick={() => setReportOpen(true)}>
                      <Flag className="h-4 w-4" />
                      Signaler
                    </Button>
                  )}
                </div>
            </AdminWidgetBody>
          </AdminWidget>
          )}

              {isPubliclyAvailable && !isOwner && listing.status === 'approved' && (
                <VerifiedOnlyGate
                  fallback={
                    <Link to="/dashboard/kyc" className="block">
                      <Button className="w-full" size="lg">
                        Vérifiez votre identité pour négocier
                      </Button>
                    </Link>
                  }
                >
                  <OfferPanel listing={listing} />
                </VerifiedOnlyGate>
              )}

          {listing.seller && listing.status === 'approved' && (
            <AdminWidget>
              <AdminWidgetBody>
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                  Avis sur le vendeur
                </h3>
                <SellerReviews sellerId={listing.seller_id} listingId={listing.id} />
              </AdminWidgetBody>
            </AdminWidget>
          )}

          <AdminWidget>
            <AdminWidgetBody className="space-y-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                Actions
              </h3>

              {isOwner && listing.status === 'approved' && (
                <ListingAvailabilitySelect listing={listing} />
              )}

              {!isPubliclyAvailable && !isOwner && (
                <p className="text-xs text-gray-500 text-center py-2 border border-gray-200 bg-[#f7f7f7]">
                  {availability === 'sold'
                    ? 'Cette annonce a été marquée comme vendue.'
                    : "Cette annonce n'est pas disponible pour le moment."}
                </p>
              )}

              {isOwner && (
                <Link to={`/dashboard/listings/${listing.id}/edit`} className="block">
                  <Button variant="outline" className="w-full" size="lg">
                    Modifier mon annonce
                  </Button>
                </Link>
              )}

              {isPubliclyAvailable && !isOwner && (
                <>
                  <VerifiedOnlyGate
                    fallback={
                      <Link to="/dashboard/kyc" className="block">
                        <Button className="w-full" size="lg">
                          Vérifiez votre identité pour contacter
                        </Button>
                      </Link>
                    }
                  >
                    <Button className="w-full" size="lg" onClick={handleContact}>
                      <MessageCircle className="h-5 w-5" />
                      Contacter le vendeur
                    </Button>
                    {isVerified && listing.contact_phone && (
                      <a href={`tel:${listing.contact_phone}`} className="block">
                        <Button variant="outline" className="w-full" size="lg">
                          <Phone className="h-5 w-5" />
                          {listing.contact_phone}
                        </Button>
                      </a>
                    )}
                  </VerifiedOnlyGate>
                </>
              )}
            </AdminWidgetBody>
          </AdminWidget>
        </div>
      </div>

      {listing.seller && (
        <ReportAccountDialog
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          reportedUserId={listing.seller_id}
          reportedUserName={listing.seller.full_name ?? undefined}
          reportedListingId={listing.id}
        />
      )}
    </>
  )
}
