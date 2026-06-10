import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Sparkles, Star, X } from 'lucide-react'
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
import { useSetPromoFeature, type PromoFeature } from '@/hooks/usePromoSections'
import type { Listing } from '@/types'
import { formatPrice, cn } from '@/lib/utils'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

const FEATURE_CONFIG: Record<
  PromoFeature,
  { label: string; activeLabel: string; description: string; accent: string }
> = {
  super_deal: {
    label: 'Super Deals',
    activeLabel: 'Super Deal',
    description: 'Annonces affichées dans la bande « Super Deals » sur l’accueil.',
    accent: 'text-red-600',
  },
  top_trend: {
    label: 'Top Trends',
    activeLabel: 'Top Trend',
    description: 'Annonces affichées dans la bande « Top Trends » sur l’accueil.',
    accent: 'text-black',
  },
}

function PromoFeatureForm({
  feature,
  listing,
  onSubmit,
  onCancel,
  isBusy,
  defaultSortOrder = 0,
}: {
  feature: PromoFeature
  listing: Listing
  onSubmit: (values: { sortOrder: number; discountPercent?: number }) => void
  onCancel: () => void
  isBusy?: boolean
  defaultSortOrder?: number
}) {
  const config = FEATURE_CONFIG[feature]
  const [sortOrder, setSortOrder] = useState(String(defaultSortOrder))
  const [discountPercent, setDiscountPercent] = useState('15')

  return (
    <div className="mt-3 p-3 border border-gray-200 bg-[#fafafa] space-y-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
        Valider « {listing.title} » en {config.label}
      </p>
      <div className={cn('grid gap-3', feature === 'super_deal' ? 'sm:grid-cols-2' : 'sm:grid-cols-1')}>
        <div>
          <label className="text-[10px] font-bold uppercase text-gray-500">Priorité d&apos;affichage</label>
          <Input
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="mt-1 h-9 text-xs"
          />
        </div>
        {feature === 'super_deal' && (
          <div>
            <label className="text-[10px] font-bold uppercase text-gray-500">Réduction affichée (%)</label>
            <Input
              type="number"
              min={1}
              max={90}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              className="mt-1 h-9 text-xs"
              placeholder="15"
            />
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() =>
            onSubmit({
              sortOrder: Number.parseInt(sortOrder, 10) || 0,
              discountPercent:
                feature === 'super_deal'
                  ? Number.parseInt(discountPercent, 10) || undefined
                  : undefined,
            })
          }
          disabled={isBusy}
        >
          {feature === 'super_deal' ? <Sparkles className="h-4 w-4" /> : <Star className="h-4 w-4" />}
          Valider l&apos;affichage
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel} disabled={isBusy}>
          Annuler
        </Button>
      </div>
    </div>
  )
}

function PromoListingRow({
  listing,
  feature,
  expanded,
  onToggleExpand,
  onRemove,
  isBusy,
}: {
  listing: Listing
  feature: PromoFeature
  expanded: boolean
  onToggleExpand: () => void
  onRemove?: () => void
  isBusy?: boolean
}) {
  const config = FEATURE_CONFIG[feature]
  const isActive =
    feature === 'super_deal' ? listing.is_promo_super_deal : listing.is_promo_top_trend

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
              {isActive && <AdminBadge variant="warning">{config.activeLabel}</AdminBadge>}
              {feature === 'super_deal' && listing.promo_super_deal_discount && (
                <AdminBadge variant="danger">-{listing.promo_super_deal_discount}%</AdminBadge>
              )}
            </div>
            <p className="text-sm font-black text-black">{formatPrice(listing.price, listing.currency)}</p>
            <p className="text-[11px] text-gray-400 mt-1">Par {listing.seller?.full_name}</p>
          </div>
          <div className="flex sm:flex-col gap-2 shrink-0">
            {!isActive && (
              <Button size="sm" onClick={onToggleExpand} disabled={isBusy}>
                {feature === 'super_deal' ? <Sparkles className="h-4 w-4" /> : <Star className="h-4 w-4" />}
                {expanded ? 'Fermer' : 'Valider'}
              </Button>
            )}
            {isActive && onRemove && (
              <Button size="sm" variant="outline" onClick={onRemove} disabled={isBusy}>
                <X className="h-4 w-4" />
                Retirer
              </Button>
            )}
          </div>
        </div>
      </AdminWidgetBody>
    </AdminWidget>
  )
}

function PromoFeaturePanel({ feature }: { feature: PromoFeature }) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const { mutate: setPromoFeature, isPending } = useSetPromoFeature()
  const config = FEATURE_CONFIG[feature]

  const { data: activeListings, isLoading: loadingActive } = useQuery({
    queryKey: ['admin-promo-listings', feature],
    queryFn: () => listingService.getAdminPromoListings(feature, 50),
  })

  const { data: candidates, isLoading: loadingCandidates } = useQuery({
    queryKey: ['admin-promo-candidates', feature],
    queryFn: () => listingService.getAdminPromoCandidates(feature),
  })

  const nextSortOrder =
    (feature === 'super_deal'
      ? activeListings?.[0]?.promo_super_deal_sort_order
      : activeListings?.[0]?.promo_top_trend_sort_order) ?? 0

  const handleEnable = (
    listingId: string,
    values: { sortOrder: number; discountPercent?: number }
  ) => {
    setPromoFeature(
      {
        listingId,
        feature,
        enabled: true,
        sortOrder: values.sortOrder,
        discountPercent: values.discountPercent,
      },
      {
        onSuccess: () => {
          setExpandedId(null)
          toast.success(`Annonce validée pour ${config.label}`)
        },
        onError: (err) => toast.error(getSupabaseErrorMessage(err)),
      }
    )
  }

  const handleDisable = (listing: Listing) => {
    if (!window.confirm(`Retirer « ${listing.title} » de ${config.label} ?`)) return
    setPromoFeature(
      { listingId: listing.id, feature, enabled: false },
      {
        onSuccess: () => toast.success('Annonce retirée de la section'),
        onError: (err) => toast.error(getSupabaseErrorMessage(err)),
      }
    )
  }

  return (
    <div className="space-y-8">
      <p className="text-xs text-gray-500">{config.description}</p>

      <section>
        <h2 className="text-[11px] font-bold uppercase tracking-wide text-gray-500 mb-3">
          En affichage ({activeListings?.length ?? 0})
        </h2>
        {loadingActive ? (
          <AdminLoadingState />
        ) : activeListings?.length === 0 ? (
          <AdminEmptyState>Aucune annonce validée pour {config.label}.</AdminEmptyState>
        ) : (
          <div className="space-y-3">
            {activeListings?.map((listing) => (
              <PromoListingRow
                key={listing.id}
                listing={listing}
                feature={feature}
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
          <AdminEmptyState>Toutes les annonces approuvées sont déjà dans cette section.</AdminEmptyState>
        ) : (
          <div className="space-y-3">
            {candidates?.map((listing) => (
              <div key={listing.id}>
                <PromoListingRow
                  listing={listing}
                  feature={feature}
                  expanded={expandedId === listing.id}
                  onToggleExpand={() =>
                    setExpandedId((current) => (current === listing.id ? null : listing.id))
                  }
                  isBusy={isPending}
                />
                {expandedId === listing.id && (
                  <PromoFeatureForm
                    feature={feature}
                    listing={listing}
                    defaultSortOrder={nextSortOrder + 1}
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

function AdminPromoSectionsContent() {
  const [tab, setTab] = useState<PromoFeature>('super_deal')

  return (
    <div>
      <AdminPageHeader
        title="Super Deals & Top Trends"
        description="Validez les annonces mises en avant sur la page d'accueil."
      />

      <div className="mb-4 overflow-x-auto border-b border-gray-200">
        <div className="flex justify-center gap-0 min-w-max mx-auto">
          {(['super_deal', 'top_trend'] as const).map((feature) => (
            <button
              key={feature}
              type="button"
              onClick={() => setTab(feature)}
              className={cn(
                'px-4 py-2 text-[11px] font-bold uppercase tracking-wide border-b-2 -mb-px transition-colors whitespace-nowrap',
                tab === feature
                  ? 'border-black text-black'
                  : 'border-transparent text-gray-500 hover:text-black'
              )}
            >
              {FEATURE_CONFIG[feature].label}
            </button>
          ))}
        </div>
      </div>

      <PromoFeaturePanel feature={tab} />
    </div>
  )
}

export function AdminPromoSectionsPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminPromoSectionsContent />
      </AdminLayout>
    </ProtectedRoute>
  )
}
