import { Link, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Ban } from 'lucide-react'
import { AdminLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { KycDocumentsViewer } from '@/components/admin/KycDocumentsViewer'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminBadge,
  AdminLoadingState,
} from '@/components/admin/AdminWidgets'
import { Button, Avatar } from '@/components/ui'
import { adminService } from '@/services'
import { formatDate, VERIFICATION_LABELS } from '@/lib/utils'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

function statusVariant(status: string): 'default' | 'warning' | 'success' | 'danger' | 'muted' {
  switch (status) {
    case 'verified':
      return 'success'
    case 'pending':
      return 'warning'
    case 'rejected':
    case 'suspended':
      return 'danger'
    default:
      return 'muted'
  }
}

function AdminUserDetailContent() {
  const { userId } = useParams<{ userId: string }>()
  const queryClient = useQueryClient()

  const { data: user, isLoading, isError } = useQuery({
    queryKey: ['admin-user', userId],
    queryFn: () => adminService.getUserById(userId!),
    enabled: !!userId,
  })

  const suspendMutation = useMutation({
    mutationFn: () => adminService.suspendUser(userId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user', userId] })
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      toast.success('Utilisateur banni (suspendu)')
    },
    onError: (err) => toast.error(getSupabaseErrorMessage(err)),
  })

  if (isLoading) return <AdminLoadingState />
  if (isError || !user) {
    return (
      <AdminWidget>
        <AdminWidgetBody className="py-8 text-center text-sm text-gray-500">
          Utilisateur introuvable.{' '}
          <Link to="/admin/users" className="text-black font-bold hover:underline">
            Retour à la liste
          </Link>
        </AdminWidgetBody>
      </AdminWidget>
    )
  }

  const handleBan = () => {
    if (!window.confirm(`Bannir ${user.full_name || user.email} ? Le compte sera suspendu.`)) return
    suspendMutation.mutate()
  }

  return (
    <div>
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500 hover:text-black mb-4"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Retour aux utilisateurs
      </Link>

      <AdminPageHeader
        title={user.full_name || user.email}
        description="Fiche utilisateur et documents KYC"
      />

      <AdminWidget className="mb-3">
        <AdminWidgetBody>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <Avatar name={user.full_name ?? undefined} src={user.avatar_url} size="lg" />
              <div>
                <div className="flex flex-wrap gap-2 mb-2">
                  <AdminBadge variant={statusVariant(user.verification_status)}>
                    {VERIFICATION_LABELS[user.verification_status]}
                  </AdminBadge>
                  <AdminBadge variant="muted">{user.role}</AdminBadge>
                </div>
                <dl className="grid gap-1.5 text-xs">
                  <div><span className="text-gray-400">Email : </span><span className="text-black">{user.email}</span></div>
                  {user.phone && <div><span className="text-gray-400">Téléphone : </span><span className="text-black">{user.phone}</span></div>}
                  {user.city && <div><span className="text-gray-400">Ville : </span><span className="text-black">{user.city}</span></div>}
                  {user.address && <div><span className="text-gray-400">Adresse : </span><span className="text-black">{user.address}</span></div>}
                  <div><span className="text-gray-400">Inscription : </span><span className="text-black">{formatDate(user.created_at)}</span></div>
                  {user.kyc_submitted_at && (
                    <div><span className="text-gray-400">KYC soumis : </span><span className="text-black">{formatDate(user.kyc_submitted_at)}</span></div>
                  )}
                  {user.kyc_reviewed_at && (
                    <div><span className="text-gray-400">KYC revu : </span><span className="text-black">{formatDate(user.kyc_reviewed_at)}</span></div>
                  )}
                  {user.kyc_rejection_reason && (
                    <div><span className="text-gray-400">Motif rejet : </span><span className="text-red-600">{user.kyc_rejection_reason}</span></div>
                  )}
                </dl>
              </div>
            </div>

            {user.verification_status !== 'suspended' && user.role === 'user' && (
              <Button
                size="sm"
                variant="danger"
                onClick={handleBan}
                isLoading={suspendMutation.isPending}
              >
                <Ban className="h-4 w-4" />
                Bannir l'utilisateur
              </Button>
            )}
            {user.verification_status === 'suspended' && (
              <AdminBadge variant="danger">Compte banni</AdminBadge>
            )}
          </div>
        </AdminWidgetBody>
      </AdminWidget>

      <AdminWidget>
        <AdminWidgetBody>
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
            Documents KYC
          </h3>
          <KycDocumentsViewer documents={user.kyc_documents ?? []} />
        </AdminWidgetBody>
      </AdminWidget>
    </div>
  )
}

export function AdminUserDetailPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminUserDetailContent />
      </AdminLayout>
    </ProtectedRoute>
  )
}
