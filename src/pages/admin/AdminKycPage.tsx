import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Check, X } from 'lucide-react'
import { AdminLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { KycDocumentsViewer } from '@/components/admin/KycDocumentsViewer'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminBadge,
  AdminEmptyState,
  AdminLoadingState,
  adminInputClass,
} from '@/components/admin/AdminWidgets'
import { Button, Avatar } from '@/components/ui'
import { kycService, type PendingKycUser } from '@/services/kyc.service'
import { formatDate } from '@/lib/utils'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

function AdminKycContent() {
  const queryClient = useQueryClient()
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({})

  const { data: pendingUsers, isLoading } = useQuery({
    queryKey: ['admin-pending-kyc'],
    queryFn: kycService.getPendingKycUsers,
  })

  const reviewMutation = useMutation({
    mutationFn: ({ userId, approved, reason }: { userId: string; approved: boolean; reason?: string }) =>
      kycService.reviewKyc(userId, approved, reason),
    onSuccess: (_, { approved }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-kyc'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      toast.success(approved ? 'KYC approuvé' : 'KYC rejeté')
    },
    onError: (err) => {
      toast.error(getSupabaseErrorMessage(err))
    },
  })

  return (
    <div>
      <AdminPageHeader
        title="Vérifications KYC en attente"
        description="Consultez les documents uploadés avant d'approuver ou rejeter une inscription."
      />

      {isLoading ? (
        <AdminLoadingState />
      ) : pendingUsers?.length === 0 ? (
        <AdminEmptyState>Aucune vérification en attente.</AdminEmptyState>
      ) : (
        <div className="space-y-3">
          {pendingUsers?.map((user: PendingKycUser) => (
            <AdminWidget key={user.id}>
              <AdminWidgetBody>
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.full_name ?? undefined} />
                    <div>
                      <p className="font-bold text-sm text-black">{user.full_name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                      <Link
                        to={`/admin/users/${user.id}`}
                        className="text-[11px] font-bold uppercase tracking-wide text-black hover:underline mt-1 inline-block"
                      >
                        Voir la fiche complète →
                      </Link>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {[user.phone, user.city, user.address].filter(Boolean).join(' · ')}
                      </p>
                      {user.kyc_submitted_at && (
                        <AdminBadge variant="warning" className="mt-2">
                          Soumis le {formatDate(user.kyc_submitted_at)}
                        </AdminBadge>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                    <Button
                      size="sm"
                      onClick={() => reviewMutation.mutate({ userId: user.id, approved: true })}
                      isLoading={reviewMutation.isPending}
                      disabled={(user.kyc_documents?.length ?? 0) === 0}
                      title={
                        (user.kyc_documents?.length ?? 0) === 0
                          ? 'Aucun document à valider'
                          : undefined
                      }
                    >
                      <Check className="h-4 w-4" />
                      Approuver
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        reviewMutation.mutate({
                          userId: user.id,
                          approved: false,
                          reason: rejectReason[user.id] || 'Documents non conformes',
                        })
                      }
                      isLoading={reviewMutation.isPending}
                    >
                      <X className="h-4 w-4" />
                      Rejeter
                    </Button>
                  </div>
                </div>

                <KycDocumentsViewer documents={user.kyc_documents ?? []} />

                <input
                  placeholder="Raison du rejet (optionnel)"
                  className={`mt-4 ${adminInputClass}`}
                  value={rejectReason[user.id] || ''}
                  onChange={(e) =>
                    setRejectReason({ ...rejectReason, [user.id]: e.target.value })
                  }
                />
              </AdminWidgetBody>
            </AdminWidget>
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminKycPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminKycContent />
      </AdminLayout>
    </ProtectedRoute>
  )
}
