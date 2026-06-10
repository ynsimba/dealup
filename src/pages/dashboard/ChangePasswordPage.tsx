import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AuthField } from '@/components/auth/AuthField'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminEmptyState,
} from '@/components/admin/AdminWidgets'
import {
  changePasswordSchema,
  STRONG_PASSWORD_HINT,
  type ChangePasswordFormData,
} from '@/lib/schemas'
import { authService } from '@/services/auth.service'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import { isOAuthUser } from '@/lib/verification'
import { useAuth } from '@/hooks'

function ChangePasswordContent() {
  const { user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  })

  if (!user?.email) {
    return (
      <AdminEmptyState>
        Aucun email associé à ce compte.
      </AdminEmptyState>
    )
  }

  if (isOAuthUser(user)) {
    return (
      <div>
        <AdminPageHeader
          title="Mot de passe"
          description="Sécurité de votre compte."
        />
        <AdminEmptyState>
          <p className="mb-2">Vous vous connectez avec Google.</p>
          <p className="text-xs text-gray-400">
            Modifiez votre mot de passe depuis les paramètres de votre compte Google.
          </p>
        </AdminEmptyState>
      </div>
    )
  }

  const onSubmit = async (data: ChangePasswordFormData) => {
    setIsSubmitting(true)
    try {
      await authService.changePassword(user.email!, data.current_password, data.password)
      toast.success('Mot de passe modifié avec succès')
      reset()
    } catch (err) {
      toast.error(getAuthErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Changer le mot de passe"
        description="Mettez à jour votre mot de passe de connexion."
      />

      <p className="text-xs text-gray-500 mb-4 -mt-2">
        Mot de passe oublié ?{' '}
        <Link to="/auth/forgot-password" className="text-black font-medium hover:underline">
          Réinitialiser par email
        </Link>
      </p>

      <AdminWidget>
        <AdminWidgetBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
            <AuthField
              label="Mot de passe actuel"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.current_password?.message}
              {...register('current_password')}
            />

            <AuthField
              label="Nouveau mot de passe"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              hint={STRONG_PASSWORD_HINT}
              error={errors.password?.message}
              {...register('password')}
            />

            <AuthField
              label="Confirmer le nouveau mot de passe"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              error={errors.confirm_password?.message}
              {...register('confirm_password')}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-6 bg-black text-white text-xs font-bold uppercase tracking-wide disabled:opacity-50"
            >
              {isSubmitting ? 'Enregistrement...' : 'Mettre à jour'}
            </button>
          </form>
        </AdminWidgetBody>
      </AdminWidget>
    </div>
  )
}

export function ChangePasswordPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <ChangePasswordContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
