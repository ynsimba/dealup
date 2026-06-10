import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks'
import { Skeleton } from '@/components/ui'

interface ProtectedRouteProps {
  children: React.ReactNode
  requireAuth?: boolean
  requireVerified?: boolean
  requireAdmin?: boolean
  requireConfirmed?: boolean
}

export function ProtectedRoute({
  children,
  requireAuth = true,
  requireVerified = false,
  requireAdmin = false,
  requireConfirmed = requireAuth,
}: ProtectedRouteProps) {
  const { isAuthenticated, isVerified, isAdmin, isLoading, user, profile, needsAccountVerification: needsConfirm } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="space-y-4 w-full">
        <Skeleton className="h-12 w-full rounded-sm" />
        <Skeleton className="h-48 w-full rounded-sm" />
      </div>
    )
  }

  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />
  }

  if (requireConfirmed && needsConfirm && user) {
    if (user.email && !user.email_confirmed_at) {
      return <Navigate to="/auth/check-email" state={{ email: user.email }} replace />
    }
  }

  if (requireVerified && !isLoading && isAuthenticated && profile && !isVerified) {
    return <Navigate to="/dashboard/kyc" replace />
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
