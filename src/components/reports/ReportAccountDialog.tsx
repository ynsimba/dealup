import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import { Button, Textarea, Select } from '@/components/ui'
import { reportSchema, type ReportFormData } from '@/lib/schemas'
import { reportService } from '@/services'
import { useAuth } from '@/hooks'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'

const USER_REASONS = [
  { value: 'Comportement suspect', label: 'Comportement suspect' },
  { value: 'Arnaque ou fraude', label: 'Arnaque ou fraude' },
  { value: 'Faux compte', label: 'Faux compte' },
  { value: 'Harcèlement', label: 'Harcèlement' },
  { value: 'Spam abusif', label: 'Spam abusif' },
  { value: 'Autre', label: 'Autre' },
]

interface ReportAccountDialogProps {
  open: boolean
  onClose: () => void
  reportedUserId: string
  reportedUserName?: string
  reportedListingId?: string
}

export function ReportAccountDialog({
  open,
  onClose,
  reportedUserId,
  reportedUserName,
  reportedListingId,
}: ReportAccountDialogProps) {
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      report_type: 'user',
      reason: USER_REASONS[0].value,
    },
  })

  if (!open) return null

  const onSubmit = async (data: ReportFormData) => {
    if (!user) {
      toast.error('Connectez-vous pour signaler un compte')
      return
    }
    if (user.id === reportedUserId) {
      toast.error('Vous ne pouvez pas signaler votre propre compte')
      return
    }

    setIsSubmitting(true)
    try {
      await reportService.createReport({
        reporter_id: user.id,
        reported_user_id: reportedUserId,
        reported_listing_id: reportedListingId ?? null,
        report_type: 'user',
        reason: data.reason,
        description: data.description ?? null,
      })
      toast.success('Signalement envoyé. Notre équipe va examiner le compte.')
      reset()
      onClose()
    } catch (err) {
      toast.error(getSupabaseErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/50" onClick={onClose} aria-label="Fermer" />
      <div className="relative w-full max-w-md bg-white border border-gray-200 shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h2 className="text-sm font-black uppercase tracking-wide text-black">Signaler un compte</h2>
          <button type="button" onClick={onClose} className="p-1 text-gray-500 hover:text-black">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4">
          <p className="text-xs text-gray-500">
            Compte signalé :{' '}
            <span className="font-bold text-black">{reportedUserName || 'Utilisateur'}</span>
          </p>

          <Select
            label="Motif"
            options={USER_REASONS}
            error={errors.reason?.message}
            {...register('reason')}
          />

          <input type="hidden" {...register('report_type')} />

          <Textarea
            label="Détails (optionnel)"
            placeholder="Décrivez le problème..."
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" className="flex-1" isLoading={isSubmitting}>
              Envoyer
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
