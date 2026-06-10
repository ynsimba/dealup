import { Bell, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminEmptyState,
  AdminLoadingState,
} from '@/components/admin/AdminWidgets'
import { useSearchAlerts, useToggleSearchAlert, useDeleteSearchAlert } from '@/hooks'

function SearchAlertsContent() {
  const { data: alerts, isLoading } = useSearchAlerts()
  const { mutate: toggleAlert } = useToggleSearchAlert()
  const { mutate: deleteAlert } = useDeleteSearchAlert()

  return (
    <div>
      <AdminPageHeader
        title="Alertes recherche"
        description="Recevez une notification quand une annonce correspond à vos critères."
      />

      {isLoading ? (
        <AdminLoadingState />
      ) : !alerts?.length ? (
        <AdminEmptyState>
          <Bell className="h-10 w-10 mx-auto text-gray-300 mb-4 stroke-[1.5]" />
          <p className="mb-2">Aucune alerte enregistrée.</p>
          <p className="text-xs text-gray-500">Créez une alerte depuis la page de recherche.</p>
        </AdminEmptyState>
      ) : (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <AdminWidget key={alert.id} className={alert.is_active ? '' : 'opacity-60'}>
              <AdminWidgetBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-black">{alert.name}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {[
                      alert.filters.search,
                      alert.filters.city,
                      alert.filters.listing_type === 'rent' ? 'Location' : alert.filters.listing_type === 'sale' ? 'Vente' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Tous critères'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      toggleAlert(
                        { alertId: alert.id, isActive: !alert.is_active },
                        {
                          onSuccess: () =>
                            toast.success(alert.is_active ? 'Alerte désactivée' : 'Alerte activée'),
                        }
                      )
                    }
                    className="h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-gray-200 hover:border-black"
                  >
                    {alert.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm('Supprimer cette alerte ?')) return
                      deleteAlert(alert.id, {
                        onSuccess: () => toast.success('Alerte supprimée'),
                      })
                    }}
                    className="h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-red-200 text-red-600 hover:border-red-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" />
                    Supprimer
                  </button>
                </div>
              </AdminWidgetBody>
            </AdminWidget>
          ))}
        </div>
      )}
    </div>
  )
}

export function SearchAlertsPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <SearchAlertsContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
