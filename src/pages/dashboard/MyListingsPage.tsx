import { Link, useNavigate } from 'react-router-dom'
import { PlusCircle, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { ListingAvailabilitySelect } from '@/components/listings/ListingAvailabilitySelect'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminBadge,
  AdminEmptyState,
  AdminLoadingState,
} from '@/components/admin/AdminWidgets'
import { useUserListings, useDeleteListing, usePublishDraft } from '@/hooks'
import { LISTING_STATUS_LABELS } from '@/lib/utils'
import {
  getListingAvailability,
  LISTING_AVAILABILITY_LABELS,
} from '@/lib/listing-availability'
import { formatPrice } from '@/lib/utils'
import type { Listing } from '@/types'

function listingStatusVariant(
  status: Listing['status']
): 'default' | 'success' | 'warning' | 'danger' | 'muted' {
  switch (status) {
    case 'approved':
      return 'success'
    case 'rejected':
    case 'removed':
      return 'danger'
    case 'pending':
      return 'warning'
    default:
      return 'muted'
  }
}

function availabilityBadgeVariant(
  status: ReturnType<typeof getListingAvailability>
): 'default' | 'success' | 'warning' | 'danger' | 'muted' {
  switch (status) {
    case 'available':
      return 'success'
    case 'sold':
      return 'default'
    default:
      return 'warning'
  }
}

function MyListingRow({
  listing,
  onDelete,
  onPublish,
  isPublishing,
}: {
  listing: Listing
  onDelete: (id: string, title: string) => void
  onPublish: (id: string) => void
  isPublishing: boolean
}) {
  const availability = getListingAvailability(listing)
  const primaryImage = listing.images?.find((i) => i.is_primary) || listing.images?.[0]

  return (
    <AdminWidget>
      <AdminWidgetBody className="flex flex-col sm:flex-row gap-4">
        <Link
          to={listing.status === 'draft' ? `/dashboard/listings/${listing.id}/edit` : `/listings/${listing.id}`}
          className="shrink-0"
        >
          <div className="w-full sm:w-24 h-24 bg-[#f7f7f7] border border-gray-100 overflow-hidden">
            {primaryImage ? (
              <img src={primaryImage.url} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-gray-300">
                Pas d&apos;image
              </div>
            )}
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Link
              to={`/listings/${listing.id}`}
              className="font-black text-sm text-black hover:underline truncate"
            >
              {listing.title}
            </Link>
            <AdminBadge variant={listingStatusVariant(listing.status)}>
              {LISTING_STATUS_LABELS[listing.status]}
            </AdminBadge>
            {listing.status === 'approved' && (
              <AdminBadge variant={availabilityBadgeVariant(availability)}>
                {LISTING_AVAILABILITY_LABELS[availability]}
              </AdminBadge>
            )}
          </div>
          <p className="text-sm font-black text-black">{formatPrice(listing.price, listing.currency)}</p>
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{listing.description}</p>
          <p className="text-[11px] text-gray-400 mt-2">{listing.views_count} vues</p>

          <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
            {listing.status === 'approved' && <ListingAvailabilitySelect listing={listing} />}
            <div className="flex flex-wrap gap-2">
              {listing.status === 'draft' && (
                <button
                  type="button"
                  onClick={() => onPublish(listing.id)}
                  disabled={isPublishing}
                  className="h-8 px-3 text-[10px] font-bold uppercase tracking-wide bg-black text-white disabled:opacity-50"
                >
                  Soumettre
                </button>
              )}
              <Link
                to={`/dashboard/listings/${listing.id}/edit`}
                className="h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-gray-200 flex items-center gap-1.5 hover:border-black transition-colors"
              >
                <Pencil className="h-3 w-3" />
                Modifier
              </Link>
              <button
                type="button"
                onClick={() => onDelete(listing.id, listing.title)}
                className="h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-red-200 text-red-600 flex items-center gap-1.5 hover:border-red-600 transition-colors"
              >
                <Trash2 className="h-3 w-3" />
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </AdminWidgetBody>
    </AdminWidget>
  )
}

function MyListingsContent() {
  const navigate = useNavigate()
  const { data: listings, isLoading } = useUserListings()
  const { mutate: deleteListing } = useDeleteListing()
  const { mutate: publishDraft, isPending: isPublishing } = usePublishDraft()

  const handlePublish = (id: string) => {
    publishDraft(id, {
      onSuccess: () => toast.success('Annonce soumise pour validation'),
      onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
    })
  }

  const handleDelete = (id: string, title: string) => {
    if (!window.confirm(`Supprimer l'annonce « ${title} » ? Cette action est irréversible.`)) return
    deleteListing(id, {
      onSuccess: () => {
        toast.success('Annonce supprimée')
        navigate('/dashboard/listings')
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
    })
  }

  return (
    <div>
      <AdminPageHeader
        title="Mes annonces"
        description="Gérez vos publications et leur disponibilité."
      />
      <div className="flex justify-end -mt-2 mb-4">
        <Link
          to="/listings/new"
          className="h-9 px-4 bg-black text-white text-xs font-bold uppercase tracking-wide flex items-center gap-2"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Nouvelle annonce
        </Link>
      </div>

      {isLoading ? (
        <AdminLoadingState />
      ) : listings && listings.length > 0 ? (
        <div className="space-y-2">
          {listings.map((listing) => (
            <MyListingRow
              key={listing.id}
              listing={listing}
              onDelete={handleDelete}
              onPublish={handlePublish}
              isPublishing={isPublishing}
            />
          ))}
        </div>
      ) : (
        <AdminEmptyState>
          <p className="mb-4">Vous n&apos;avez pas encore d&apos;annonces.</p>
          <Link
            to="/listings/new"
            className="inline-flex h-9 px-4 bg-black text-white text-xs font-bold uppercase tracking-wide items-center"
          >
            Créer ma première annonce
          </Link>
        </AdminEmptyState>
      )}
    </div>
  )
}

export function MyListingsPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <MyListingsContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
