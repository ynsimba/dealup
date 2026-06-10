import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { loginSchema, type LoginFormData } from '@/lib/schemas'
import { needsAccountVerification } from '@/lib/verification'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import { sanitizeRedirectPath } from '@/lib/safe-redirect'
import { authService } from '@/services/auth.service'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { AuthField } from '@/components/auth/AuthField'
import { OAuthButtons, AuthDivider } from '@/components/auth/OAuthButtons'
import { Button } from '@/components/ui'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [isLoading, setIsLoading] = useState(false)
  const from = sanitizeRedirectPath(
    (location.state as { from?: { pathname: string } })?.from?.pathname
  )

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    try {
      const result = await authService.signIn(data.email, data.password)
      if (result.user && needsAccountVerification(result.user)) {
        toast.info('Confirmez votre email en cliquant sur le lien reçu')
        navigate('/auth/check-email', {
          replace: true,
          state: { email: data.email },
        })
        return
      }
      toast.success('Connexion réussie')
      navigate(from, { replace: true })
    } catch (err) {
      const message = getAuthErrorMessage(err)
      if (message.toLowerCase().includes('email not confirmed')) {
        toast.info('Confirmez votre email en cliquant sur le lien reçu')
        navigate('/auth/check-email', {
          replace: true,
          state: { email: data.email },
        })
        return
      }
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Connexion"
      subtitle="Connectez-vous avec email ou Google"
    >
      <div className="flex border-b border-gray-200 mb-6 -mt-2 -mx-2 md:-mx-4 px-2 md:px-4">
        <span className="flex-1 text-center py-3 text-sm font-bold text-black border-b-2 border-black">
          Connexion
        </span>
        <Link
          to="/auth/register"
          className="flex-1 text-center py-3 text-sm text-gray-500 hover:text-black transition-colors"
        >
          Inscription
        </Link>
      </div>

      <OAuthButtons mode="login" redirectTo={from} />
      <AuthDivider />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <AuthField
          label="Adresse email"
          type="email"
          placeholder="vous@email.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <AuthField
          label="Mot de passe"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-end pt-1">
          <Link
            to="/auth/forgot-password"
            className="text-xs text-gray-600 hover:text-black hover:underline underline-offset-2"
          >
            Mot de passe oublié ?
          </Link>
        </div>

        <Button
          type="submit"
          className="w-full h-[44px] text-sm font-bold uppercase tracking-wide mt-2"
          size="lg"
          isLoading={isLoading}
        >
          Se connecter
        </Button>
      </form>

      <div className="mt-6 pt-6 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-500">
          Pas encore de compte ?{' '}
          <Link to="/auth/register" className="text-black font-semibold hover:underline underline-offset-2">
            Créer un compte
          </Link>
        </p>
      </div>

      <p className="mt-4 text-[10px] text-gray-400 text-center leading-relaxed">
        En vous connectant, vous acceptez nos{' '}
        <Link to="/terms" className="underline hover:text-black">Conditions d'utilisation</Link>
        {' '}et notre{' '}
        <Link to="/privacy" className="underline hover:text-black">Politique de confidentialité</Link>.
      </p>
    </AuthLayout>
  )
}
