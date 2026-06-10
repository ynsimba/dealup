import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { registerSchema, STRONG_PASSWORD_HINT, type RegisterFormData } from '@/lib/schemas'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import { authService } from '@/services/auth.service'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { AuthField } from '@/components/auth/AuthField'
import { OAuthButtons, AuthDivider } from '@/components/auth/OAuthButtons'
import { Button } from '@/components/ui'

export function RegisterPage() {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true)
    try {
      await authService.signUp(data.email, data.password, data.full_name)
      toast.success('Consultez votre email et cliquez sur le lien de confirmation')
      navigate('/auth/check-email', {
        replace: true,
        state: { email: data.email },
      })
    } catch (err) {
      toast.error(getAuthErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Inscription"
      subtitle="Créez votre compte avec email ou Google"
    >
      <div className="flex border-b border-gray-200 mb-6 -mt-2 -mx-2 md:-mx-4 px-2 md:px-4">
        <Link
          to="/auth/login"
          className="flex-1 text-center py-3 text-sm text-gray-500 hover:text-black transition-colors"
        >
          Connexion
        </Link>
        <span className="flex-1 text-center py-3 text-sm font-bold text-black border-b-2 border-black">
          Inscription
        </span>
      </div>

      <OAuthButtons mode="register" redirectTo="/dashboard" />
      <AuthDivider />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <AuthField
          label="Nom complet"
          placeholder="Prénom et Nom"
          autoComplete="name"
          error={errors.full_name?.message}
          {...register('full_name')}
        />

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
          className="w-full h-[44px] text-sm font-bold uppercase tracking-wide mt-2"
          size="lg"
          isLoading={isLoading}
        >
          S'inscrire
        </Button>
      </form>

      <div className="mt-6 pt-6 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-500">
          Déjà un compte ?{' '}
          <Link to="/auth/login" className="text-black font-semibold hover:underline underline-offset-2">
            Se connecter
          </Link>
        </p>
      </div>

      <p className="mt-4 text-[10px] text-gray-400 text-center leading-relaxed">
        En vous inscrivant, vous acceptez nos{' '}
        <Link to="/terms" className="underline hover:text-black">Conditions d'utilisation</Link>
        {' '}et notre{' '}
        <Link to="/privacy" className="underline hover:text-black">Politique de confidentialité</Link>.
      </p>
    </AuthLayout>
  )
}
