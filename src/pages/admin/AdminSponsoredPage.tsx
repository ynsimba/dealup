import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Megaphone, MegaphoneOff } from 'lucide-react'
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
import { useSetSponsored } from '@/hooks'
import type { Listing } from '@/types'
import { formatPrice } from '@/lib/utils'

function SponsoredForm({
  listing,
  onSubmit,
  onCancel,
  isBusy,
}: {
  listing: Listing
  onSubmit: (values: { until: string; sortOrder: number }) => void
  onCancel: () => void
  isBusy?: boolean
}) {
  const [until, setUntil] = useState('')
  const [sortOrder, setSortOrder] = useState('10')

  return (
    <div className="mt-3 p-3 border border-gray-200 bg-[#fafafa] space-y-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
        Sponsoriser « {listing.title} »
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-bold uppercase text-gray-500">Fin (optionnel)</label>
          <Input
            type="datetime-local"
            value={until}
            onChange={(e) => setUntil(e.target.value)}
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
              until,
              sortOrder: Number.parseInt(sortOrder, 10) || 0,
            })
          }
          disabled={isBusy}
        >
          <Megaphone className="h-4 w-4" />
          Activer le sponsoring
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel} disabled={isBusy}>
          Annuler
        </Button>
      </div>
    </div>
  )
}

function AdminSponsoredContent() {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const { mutate: setSponsored, isPending } = useSetSponsored()

  const { data: activeListings, isLoading: loadingActive, refetch } = useQuery({
    queryKey: ['admin-sponsored-active'],
    queryFn: () => listingService.getAdminListings('approved'),
  })

  const sponsored = activeListings?.filter((l) => l.is_sponsored) ?? []
  const candidates = activeListings?.filter((l) => !l.is_sponsored) ?? []

  const handleEnable = (listingId: string, values: { until: string; sortOrder: number }) => {
    setSponsored(
      {
        listingId,
        enabled: true,
        until: values.until ? new Date(values.until).toISOString() : null,
        sortOrder: values.sortOrder,
      },
      {
        onSuccess: () => {
          toast.success('Annonce sponsorisée')
          setExpandedId(null)
          void refetch()
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
      }
    )
  }

  const handleDisable = (listingId: string) => {
    setSponsored(
      { listingId, enabled: false },
      {
        onSuccess: () => {
          toast.success('Sponsoring retiré')
          void refetch()
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
      }
    )
  }

  if (loadingActive) return <AdminLoadingState />

  return (
    <div>
      <AdminPageHeader
        title="Annonces sponsorisées"
        description="Mettez en avant des annonces en tête de recherche et sur l'accueil."
      />

      <section className="mb-8">
        <h2 className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-3">
          Actives ({sponsored.length})
        </h2>
        {sponsored.length === 0 ? (
          <AdminEmptyState>Aucune annonce sponsorisée.</AdminEmptyState>
        ) : (
          <div className="space-y-2">
            {sponsored.map((listing) => (
              <AdminWidget key={listing.id}>
                <AdminWidgetBody className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                  <div>
                    <p className="text-sm font-black">{listing.title}</p>
                    <p className="text-xs text-gray-500">{formatPrice(listing.price, listing.currency)}</p>
                    <AdminBadge variant="default" className="mt-2">Sponsorisé</AdminBadge>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleDisable(listing.id)} disabled={isPending}>
                    <MegaphoneOff className="h-4 w-4" />
                    Retirer
                  </Button>
                </AdminWidgetBody>
              </AdminWidget>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-3">
          Annonces approuvées
        </h2>
        <div className="space-y-2">
          {candidates.slice(0, 30).map((listing) => (
            <AdminWidget key={listing.id}>
              <AdminWidgetBody>
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                  <div>
                    <p className="text-sm font-black">{listing.title}</p>
                    <p className="text-xs text-gray-500">{formatPrice(listing.price, listing.currency)}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExpandedId(expandedId === listing.id ? null : listing.id)}
                  >
                    <Megaphone className="h-4 w-4" />
                    Sponsoriser
                  </Button>
                </div>
                {expandedId === listing.id && (
                  <SponsoredForm
                    listing={listing}
                    isBusy={isPending}
                    onCancel={() => setExpandedId(null)}
                    onSubmit={(values) => handleEnable(listing.id, values)}
                  />
                )}
              </AdminWidgetBody>
            </AdminWidget>
          ))}
        </div>
      </section>
    </div>
  )
}

export function AdminSponsoredPage() {
  return (
    <AdminLayout>
      <ProtectedRoute requireAdmin>
        <AdminSponsoredContent />
      </ProtectedRoute>
    </AdminLayout>
  )
}
