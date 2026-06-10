import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Mail, ArrowLeft } from 'lucide-react'
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/lib/schemas'
import { authService } from '@/services/auth.service'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import { maskEmail } from '@/lib/verification'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { AuthField } from '@/components/auth/AuthField'
import { Button } from '@/components/ui'

export function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [sentEmail, setSentEmail] = useState<string | null>(null)

  const { register, handleSubmit, formState: { errors } } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  })

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true)
    try {
      await authService.resetPassword(data.email)
      setSentEmail(data.email)
      toast.success('Email de réinitialisation envoyé')
    } catch (err) {
      toast.error(getAuthErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthLayout title="Mot de passe oublié" subtitle="Réinitialisation par email">
      <Link
        to="/auth/login"
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-black mb-6 -mt-2"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Retour à la connexion
      </Link>

      {sentEmail ? (
        <div>
          <div className="flex items-center gap-3 p-4 bg-gray-50 border border-gray-200 mb-6">
            <div className="h-10 w-10 bg-black text-white flex items-center justify-center shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Email envoyé à</p>
              <p className="text-sm font-medium text-black">{maskEmail(sentEmail)}</p>
            </div>
          </div>

          <ol className="space-y-3 text-sm text-gray-700 mb-6 list-decimal list-inside">
            <li>Ouvrez l&apos;email reçu de DEALUP</li>
            <li>Cliquez sur le lien de réinitialisation</li>
            <li>Choisissez un nouveau mot de passe sécurisé</li>
          </ol>

          <p className="text-xs text-gray-400 mb-6">
            Le lien expire après un certain temps. Vérifiez vos spams si besoin.
          </p>

          <Link
            to="/auth/login"
            className="inline-flex w-full h-[44px] items-center justify-center border border-gray-200 text-sm font-medium hover:border-black transition-colors"
          >
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <p className="text-xs text-gray-500 mb-2">
            Entrez l&apos;adresse email de votre compte. Vous recevrez un lien pour définir un nouveau mot de passe.
          </p>
          <AuthField
            label="Adresse email"
            type="email"
            placeholder="vous@email.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" className="w-full h-[44px] text-sm font-bold uppercase" isLoading={isLoading}>
            Envoyer le lien
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
