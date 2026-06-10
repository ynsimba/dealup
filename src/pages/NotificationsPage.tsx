import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminEmptyState,
  AdminLoadingState,
} from '@/components/admin/AdminWidgets'
import { useNotifications, useMarkNotificationRead } from '@/hooks'
import { formatRelativeTime } from '@/lib/utils'

function NotificationsContent() {
  const { data: notifications, isLoading } = useNotifications()
  const { mutate: markRead } = useMarkNotificationRead()

  return (
    <div>
      <AdminPageHeader
        title="Notifications"
        description="Alertes et mises à jour de votre compte."
      />

      {isLoading ? (
        <AdminLoadingState />
      ) : notifications?.length === 0 ? (
        <AdminEmptyState>Aucune notification.</AdminEmptyState>
      ) : (
        <div className="space-y-2">
          {notifications?.map((notif) => (
            <AdminWidget
              key={notif.id}
              className={notif.is_read ? 'opacity-60' : 'border-black'}
            >
              <AdminWidgetBody className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-black text-black">{notif.title}</p>
                  <p className="text-xs text-gray-500 mt-1">{notif.body}</p>
                  <p className="text-[10px] text-gray-400 mt-2 uppercase tracking-wide">
                    {formatRelativeTime(notif.created_at)}
                  </p>
                </div>
                {!notif.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(notif.id)}
                    className="shrink-0 h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-gray-200 hover:border-black transition-colors"
                  >
                    Marquer lu
                  </button>
                )}
              </AdminWidgetBody>
            </AdminWidget>
          ))}
        </div>
      )}
    </div>
  )
}

export function NotificationsPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <NotificationsContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
