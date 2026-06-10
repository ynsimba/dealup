import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { KeyRound, ArrowLeft } from 'lucide-react'
import {
  resetPasswordSchema,
  STRONG_PASSWORD_HINT,
  type ResetPasswordFormData,
} from '@/lib/schemas'
import { authService } from '@/services/auth.service'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { AuthField } from '@/components/auth/AuthField'
import { Button } from '@/components/ui'

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [isReady, setIsReady] = useState(false)
  const [isLoadingSession, setIsLoadingSession] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  })

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        await authService.completePasswordRecovery()
        if (!cancelled) setIsReady(true)
      } catch (err) {
        if (!cancelled) {
          setSessionError(getAuthErrorMessage(err))
        }
      } finally {
        if (!cancelled) setIsLoadingSession(false)
      }
    }

    void init()

    return () => {
      cancelled = true
    }
  }, [])

  const onSubmit = async (data: ResetPasswordFormData) => {
    setIsSubmitting(true)
    try {
      await authService.updatePassword(data.password)
      toast.success('Mot de passe mis à jour')
      navigate('/auth/login', { replace: true })
    } catch (err) {
      toast.error(getAuthErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingSession) {
    return (
      <AuthLayout title="Vérification du lien..." subtitle="Réinitialisation du mot de passe">
        <div className="flex flex-col items-center py-8">
          <div className="h-8 w-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
        </div>
      </AuthLayout>
    )
  }

  if (sessionError) {
    return (
      <AuthLayout title="Lien invalide" subtitle="Réinitialisation du mot de passe">
        <Link
          to="/auth/forgot-password"
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-black mb-6 -mt-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Demander un nouveau lien
        </Link>
        <p className="text-sm text-red-600 mb-6">{sessionError}</p>
        <Link
          to="/auth/forgot-password"
          className="inline-flex w-full h-[44px] items-center justify-center bg-black text-white text-sm font-bold uppercase"
        >
          Renvoyer un email
        </Link>
      </AuthLayout>
    )
  }

  if (!isReady) return null

  return (
    <AuthLayout title="Nouveau mot de passe" subtitle="Choisissez un mot de passe sécurisé">
      <div className="flex items-center gap-3 p-4 bg-gray-50 border border-gray-200 mb-6">
        <div className="h-10 w-10 bg-black text-white flex items-center justify-center shrink-0">
          <KeyRound className="h-5 w-5" />
        </div>
        <p className="text-xs text-gray-600">
          Votre lien est valide. Définissez votre nouveau mot de passe ci-dessous.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
          label="Confirmer le mot de passe"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.confirm_password?.message}
          {...register('confirm_password')}
        />

        <Button
          type="submit"
          className="w-full h-[44px] text-sm font-bold uppercase tracking-wide"
          size="lg"
          isLoading={isSubmitting}
        >
          Enregistrer le mot de passe
        </Button>
      </form>
    </AuthLayout>
  )
}
