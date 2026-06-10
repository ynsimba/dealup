import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Zap, ZapOff } from 'lucide-react'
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
import { Button, Input } from '@/components/ui'
import { listingService } from '@/services/listing.service'
import { useSetFlashSale } from '@/hooks'
import type { Listing } from '@/types'
import { formatPrice } from '@/lib/utils'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

function FlashSaleForm({
  listing,
  onSubmit,
  onCancel,
  isBusy,
  defaultSortOrder = 0,
}: {
  listing: Listing
  onSubmit: (values: { badge: string; endsAt: string; sortOrder: number }) => void
  onCancel: () => void
  isBusy?: boolean
  defaultSortOrder?: number
}) {
  const [badge, setBadge] = useState('VENTE FLASH')
  const [endsAt, setEndsAt] = useState('')
  const [sortOrder, setSortOrder] = useState(String(defaultSortOrder))

  return (
    <div className="mt-3 p-3 border border-gray-200 bg-[#fafafa] space-y-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
        Promouvoir « {listing.title} »
      </p>
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="text-[10px] font-bold uppercase text-gray-500">Badge</label>
          <Input
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="VENTE FLASH"
            className="mt-1 h-9 text-xs"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-gray-500">Fin (optionnel)</label>
          <Input
            type="datetime-local"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="mt-1 h-9 text-xs"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-gray-500">Priorité</label>
          <Input
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="mt-1 h-9 text-xs"
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() =>
            onSubmit({
              badge,
              endsAt,
              sortOrder: Number.parseInt(sortOrder, 10) || 0,
            })
          }
          disabled={isBusy}
        >
          <Zap className="h-4 w-4" />
          Activer la vente flash
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel} disabled={isBusy}>
          Annuler
        </Button>
      </div>
    </div>
  )
}

function ListingPickRow({
  listing,
  expanded,
  onToggleExpand,
  onRemove,
  isBusy,
}: {
  listing: Listing
  expanded: boolean
  onToggleExpand: () => void
  onRemove?: () => void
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
              className="h-20 w-20 object-cover shrink-0 border border-gray-200 bg-[#f7f7f7]"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="font-bold text-sm text-black">{listing.title}</h3>
              {listing.is_flash_sale && (
                <AdminBadge variant="warning">{listing.flash_sale_badge || 'VENTE FLASH'}</AdminBadge>
              )}
            </div>
            <p className="text-sm font-black text-black">{formatPrice(listing.price, listing.currency)}</p>
            <p className="text-[11px] text-gray-400 mt-1">
              Par {listing.seller?.full_name}
              {listing.flash_sale_ends_at && (
                <> · Fin {new Date(listing.flash_sale_ends_at).toLocaleString('fr-FR')}</>
              )}
            </p>
          </div>
          <div className="flex sm:flex-col gap-2 shrink-0">
            {!listing.is_flash_sale && (
              <Button size="sm" onClick={onToggleExpand} disabled={isBusy}>
                <Zap className="h-4 w-4" />
                {expanded ? 'Fermer' : 'Vente flash'}
              </Button>
            )}
            {listing.is_flash_sale && onRemove && (
              <Button size="sm" variant="outline" onClick={onRemove} disabled={isBusy}>
                <ZapOff className="h-4 w-4" />
                Retirer
              </Button>
            )}
          </div>
        </div>
      </AdminWidgetBody>
    </AdminWidget>
  )
}

function AdminFlashSalesContent() {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const { mutate: setFlashSale, isPending } = useSetFlashSale()

  const { data: flashListings, isLoading: loadingFlash } = useQuery({
    queryKey: ['admin-flash-sales'],
    queryFn: () => listingService.getFlashSaleListings(50),
  })

  const { data: candidates, isLoading: loadingCandidates } = useQuery({
    queryKey: ['admin-flash-candidates'],
    queryFn: listingService.getAdminFlashSaleCandidates,
  })

  const handleEnable = (
    listingId: string,
    values: { badge: string; endsAt: string; sortOrder: number }
  ) => {
    setFlashSale(
      {
        listingId,
        enabled: true,
        badge: values.badge,
        endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : null,
        sortOrder: values.sortOrder,
      },
      {
        onSuccess: () => {
          setExpandedId(null)
          toast.success('Annonce mise en vente flash')
        },
        onError: (err) => toast.error(getSupabaseErrorMessage(err)),
      }
    )
  }

  const handleDisable = (listing: Listing) => {
    if (!window.confirm(`Retirer « ${listing.title} » des ventes flash ?`)) return
    setFlashSale(
      { listingId: listing.id, enabled: false },
      {
        onSuccess: () => toast.success('Vente flash désactivée'),
        onError: (err) => toast.error(getSupabaseErrorMessage(err)),
      }
    )
  }

  const nextSortOrder = (flashListings?.[0]?.flash_sale_sort_order ?? 0) + 1

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Ventes flash"
        description="Mettez en avant des annonces approuvées sur la page d'accueil pour maximiser leur visibilité."
      />

      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-wide text-gray-500 mb-3">
          En promotion ({flashListings?.length ?? 0})
        </h2>
        {loadingFlash ? (
          <AdminLoadingState />
        ) : flashListings?.length === 0 ? (
          <AdminEmptyState>Aucune vente flash active.</AdminEmptyState>
        ) : (
          <div className="space-y-3">
            {flashListings?.map((listing) => (
              <ListingPickRow
                key={listing.id}
                listing={listing}
                expanded={false}
                onToggleExpand={() => {}}
                onRemove={() => handleDisable(listing)}
                isBusy={isPending}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-wide text-gray-500 mb-3">
          Annonces disponibles
        </h2>
        {loadingCandidates ? (
          <AdminLoadingState />
        ) : candidates?.length === 0 ? (
          <AdminEmptyState>Toutes les annonces approuvées sont déjà en vente flash.</AdminEmptyState>
        ) : (
          <div className="space-y-3">
            {candidates?.map((listing) => (
              <div key={listing.id}>
                <ListingPickRow
                  listing={listing}
                  expanded={expandedId === listing.id}
                  onToggleExpand={() =>
                    setExpandedId((current) => (current === listing.id ? null : listing.id))
                  }
                  isBusy={isPending}
                />
                {expandedId === listing.id && (
                  <FlashSaleForm
                    listing={listing}
                    defaultSortOrder={nextSortOrder}
                    isBusy={isPending}
                    onCancel={() => setExpandedId(null)}
                    onSubmit={(values) => handleEnable(listing.id, values)}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export function AdminFlashSalesPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminFlashSalesContent />
      </AdminLayout>
    </ProtectedRoute>
  )
}
