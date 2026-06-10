import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { authService } from '@/services/auth.service'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import { AuthLayout } from '@/components/auth/AuthLayout'

export function AuthCallbackPage() {
  const navigate = useNavigate()

  useEffect(() => {
    let cancelled = false

    const handleCallback = async () => {
      try {
        const { redirectTo } = await authService.completeOAuthCallback()
        if (cancelled) return

        toast.success('Connexion réussie')
        navigate(redirectTo, { replace: true })
      } catch (err) {
        if (cancelled) return
        toast.error(getAuthErrorMessage(err))
        navigate('/auth/login', { replace: true })
      }
    }

    void handleCallback()

    return () => {
      cancelled = true
    }
  }, [navigate])

  return (
    <AuthLayout title="Connexion en cours..." subtitle="Finalisation avec Google ou Apple">
      <div className="flex flex-col items-center py-8">
        <div className="h-8 w-8 border-2 border-black border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-gray-500 mt-4">Redirection vers votre compte...</p>
      </div>
    </AuthLayout>
  )
}
