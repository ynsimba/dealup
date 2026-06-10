import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Ban } from 'lucide-react'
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
import { adminService } from '@/services'
import { formatDate } from '@/lib/utils'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

function AdminReportsContent() {
  const queryClient = useQueryClient()

  const { data: reports, isLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: adminService.getReports,
  })

  const resolveMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: string; notes?: string }) =>
      adminService.resolveReport(id, status, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      toast.success('Signalement traité')
    },
    onError: (err) => toast.error(getSupabaseErrorMessage(err)),
  })

  const suspendMutation = useMutation({
    mutationFn: (userId: string) => adminService.suspendUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] })
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      toast.success('Utilisateur banni')
    },
    onError: (err) => toast.error(getSupabaseErrorMessage(err)),
  })

  const handleBan = (userId: string, name?: string) => {
    if (!window.confirm(`Bannir ${name || 'cet utilisateur'} ?`)) return
    suspendMutation.mutate(userId)
  }

  return (
    <div>
      <AdminPageHeader title="Signalements" description="Comptes et annonces signalés par les utilisateurs." />

      {isLoading ? (
        <AdminLoadingState />
      ) : reports?.length === 0 ? (
        <AdminEmptyState>Aucun signalement.</AdminEmptyState>
      ) : (
        <div className="space-y-3">
          {reports?.map((report) => (
            <AdminWidget key={report.id}>
              <AdminWidgetBody>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap gap-2 mb-2">
                      <AdminBadge variant={report.status === 'pending' ? 'warning' : 'success'}>
                        {report.status}
                      </AdminBadge>
                      <AdminBadge variant="muted">{report.report_type}</AdminBadge>
                    </div>
                    <p className="font-bold text-sm text-black">{report.reason}</p>
                    {report.description && (
                      <p className="text-xs text-gray-500 mt-1">{report.description}</p>
                    )}
                    <p className="text-[11px] text-gray-400 mt-2">
                      Signalé par {report.reporter?.full_name} · {formatDate(report.created_at)}
                    </p>
                    {report.reported_user && (
                      <p className="text-xs mt-2">
                        <span className="text-gray-400">Compte : </span>
                        <Link
                          to={`/admin/users/${report.reported_user.id}`}
                          className="font-bold text-black hover:underline"
                        >
                          {report.reported_user.full_name || report.reported_user.email}
                        </Link>
                      </p>
                    )}
                    {report.reported_listing && (
                      <p className="text-xs mt-1">
                        <span className="text-gray-400">Annonce : </span>
                        <Link
                          to={`/listings/${report.reported_listing.id}`}
                          className="font-bold text-black hover:underline"
                        >
                          {report.reported_listing.title}
                        </Link>
                      </p>
                    )}
                  </div>
                  {report.status === 'pending' && (
                    <div className="flex flex-col gap-2 shrink-0">
                      {report.reported_user_id && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleBan(report.reported_user_id!, report.reported_user?.full_name ?? undefined)}
                          isLoading={suspendMutation.isPending}
                        >
                          <Ban className="h-4 w-4" />
                          Bannir
                        </Button>
                      )}
                      <Button size="sm" onClick={() => resolveMutation.mutate({ id: report.id, status: 'resolved' })}>
                        Résoudre
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resolveMutation.mutate({ id: report.id, status: 'dismissed' })}
                      >
                        Ignorer
                      </Button>
                    </div>
                  )}
                </div>
              </AdminWidgetBody>
            </AdminWidget>
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminReportsPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminReportsContent />
      </AdminLayout>
    </ProtectedRoute>
  )
}
