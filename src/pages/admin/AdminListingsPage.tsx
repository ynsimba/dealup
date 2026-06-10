import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Check, X, Trash2 } from 'lucide-react'
import { AdminLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminBadge,
  AdminEmptyState,
  AdminLoadingState,
} from '@/components/admin/AdminWidgets'
import { Button } from '@/components/ui'
import { listingService } from '@/services/listing.service'
import type { Listing } from '@/types'
import { formatPrice, cn } from '@/lib/utils'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

type Tab = 'pending' | 'all'

function ListingAdminRow({
  listing,
  showModeration,
  onApprove,
  onReject,
  onDelete,
  isBusy,
}: {
  listing: Listing
  showModeration?: boolean
  onApprove?: () => void
  onReject?: () => void
  onDelete?: () => void
  isBusy?: boolean
}) {
  return (
    <AdminWidget>
      <AdminWidgetBody>
        <div className="flex flex-col sm:flex-row gap-4">
          {listing.images?.[0] && (
            <img
              src={listing.images[0].url}
              alt=""
              className="h-24 w-24 object-cover shrink-0 border border-gray-200 bg-[#f7f7f7]"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="font-bold text-sm text-black">{listing.title}</h3>
              <AdminBadge variant={listing.status === 'approved' ? 'success' : listing.status === 'pending' ? 'warning' : 'muted'}>
                {listing.status}
              </AdminBadge>
            </div>
            <p className="text-sm font-black text-black">{formatPrice(listing.price, listing.currency)}</p>
            <p className="text-xs text-gray-500 mt-2 line-clamp-2">{listing.description}</p>
            <p className="text-[11px] text-gray-400 mt-2">
              Par {listing.seller?.full_name} · {listing.location} · {listing.views_count} vues
            </p>
          </div>
          <div className="flex sm:flex-col gap-2 shrink-0">
            {showModeration && (
              <>
                <Button size="sm" onClick={onApprove} disabled={isBusy}>
                  <Check className="h-4 w-4" />
                  Approuver
                </Button>
                <Button size="sm" variant="outline" onClick={onReject} disabled={isBusy}>
                  <X className="h-4 w-4" />
                  Rejeter
                </Button>
              </>
            )}
            {onDelete && (
              <Button size="sm" variant="danger" onClick={onDelete} disabled={isBusy}>
                <Trash2 className="h-4 w-4" />
                Supprimer
              </Button>
            )}
          </div>
        </div>
      </AdminWidgetBody>
    </AdminWidget>
  )
}

function AdminListingsContent() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('pending')

  const { data: pendingListings, isLoading: loadingPending } = useQuery({
    queryKey: ['admin-pending-listings'],
    queryFn: listingService.getPendingListings,
  })

  const { data: allListings, isLoading: loadingAll } = useQuery({
    queryKey: ['admin-all-listings'],
    queryFn: () => listingService.getAdminListings('all'),
    enabled: tab === 'all',
  })

  const moderateMutation = useMutation({
    mutationFn: ({ id, approved, reason }: { id: string; approved: boolean; reason?: string }) =>
      listingService.moderateListing(id, approved, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-all-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast.success('Décision enregistrée')
    },
    onError: (err) => toast.error(getSupabaseErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => listingService.removeListing(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-all-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast.success('Annonce supprimée')
    },
    onError: (err) => toast.error(getSupabaseErrorMessage(err)),
  })

  const handleDelete = (listing: Listing) => {
    if (!window.confirm(`Supprimer l'annonce « ${listing.title} » ?`)) return
    deleteMutation.mutate(listing.id)
  }

  const isBusy = moderateMutation.isPending || deleteMutation.isPending
  const isLoading = tab === 'pending' ? loadingPending : loadingAll
  const listings = tab === 'pending' ? pendingListings : allListings

  return (
    <div>
      <AdminPageHeader
        title="Gestion des annonces"
        description="Modérez les annonces en attente ou supprimez une annonce publiée."
      />

      <div className="mb-4 overflow-x-auto border-b border-gray-200">
        <div className="flex justify-center gap-0 min-w-max mx-auto">
          {([
            ['pending', 'En modération'],
            ['all', 'Toutes les annonces'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'px-4 py-2 text-[11px] font-bold uppercase tracking-wide border-b-2 -mb-px transition-colors',
                tab === key
                  ? 'border-black text-black'
                  : 'border-transparent text-gray-500 hover:text-black'
              )}
            >
              {label}
              {key === 'pending' && pendingListings && pendingListings.length > 0 && (
                <span className="ml-1.5 text-[10px]">({pendingListings.length})</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <AdminLoadingState />
      ) : listings?.length === 0 ? (
        <AdminEmptyState>
          {tab === 'pending' ? 'Aucune annonce en attente.' : 'Aucune annonce.'}
        </AdminEmptyState>
      ) : (
        <div className="space-y-3">
          {listings?.map((listing) => (
            <ListingAdminRow
              key={listing.id}
              listing={listing}
              showModeration={tab === 'pending'}
              isBusy={isBusy}
              onApprove={() => moderateMutation.mutate({ id: listing.id, approved: true })}
              onReject={() => moderateMutation.mutate({ id: listing.id, approved: false, reason: 'Non conforme' })}
              onDelete={() => handleDelete(listing)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminListingsPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminListingsContent />
      </AdminLayout>
    </ProtectedRoute>
  )
}
