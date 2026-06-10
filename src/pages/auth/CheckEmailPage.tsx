import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { Mail, ArrowLeft } from 'lucide-react'
import { maskEmail } from '@/lib/verification'
import { authService } from '@/services/auth.service'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui'

interface CheckEmailState {
  email: string
}

export function CheckEmailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [isResending, setIsResending] = useState(false)
  const [countdown, setCountdown] = useState(0)

  const email = (location.state as CheckEmailState | null)?.email

  useEffect(() => {
    if (!email) navigate('/auth/register', { replace: true })
  }, [email, navigate])

  useEffect(() => {
    if (countdown <= 0) return
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown])

  const handleResend = async () => {
    if (!email || countdown > 0) return
    setIsResending(true)
    try {
      await authService.resendSignupConfirmation(email)
      toast.success('Email de confirmation renvoyé')
      setCountdown(60)
    } catch (err) {
      toast.error(getAuthErrorMessage(err))
    } finally {
      setIsResending(false)
    }
  }

  if (!email) return null

  return (
    <AuthLayout
      title="Vérifiez votre email"
      subtitle="Un lien de confirmation a été envoyé à votre adresse"
    >
      <Link
        to="/auth/register"
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-black mb-6 -mt-2"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Retour à l'inscription
      </Link>

      <div className="flex items-center gap-3 p-4 bg-gray-50 border border-gray-200 mb-6">
        <div className="h-10 w-10 bg-black text-white flex items-center justify-center shrink-0">
          <Mail className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs text-gray-500">Email envoyé à</p>
          <p className="text-sm font-medium text-black">{maskEmail(email)}</p>
        </div>
      </div>

      <ol className="space-y-3 text-sm text-gray-700 mb-6 list-decimal list-inside">
        <li>Ouvrez l'email reçu de Supabase / DEALUP</li>
        <li>Cliquez sur le bouton <strong>« Confirm email address »</strong></li>
        <li>Vous serez redirigé automatiquement dans l'application</li>
      </ol>

      <p className="text-xs text-gray-400 mb-6">
        Vérifiez vos spams. Sans SMTP personnalisé, Supabase envoie un lien — pas un code à 6 chiffres.
      </p>

      <Button
        type="button"
        variant="outline"
        className="w-full h-[44px] text-sm"
        onClick={handleResend}
        disabled={isResending || countdown > 0}
        isLoading={isResending}
      >
        {countdown > 0 ? `Renvoyer dans ${countdown}s` : 'Renvoyer l\'email'}
      </Button>

      <div className="mt-6 text-center">
        <Link to="/auth/login" className="text-sm text-black font-medium hover:underline">
          Déjà confirmé ? Se connecter
        </Link>
      </div>
    </AuthLayout>
  )
}
