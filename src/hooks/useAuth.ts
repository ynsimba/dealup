import { useAuthStore } from '@/store'
import { authService } from '@/services/auth.service'
import { needsAccountVerification } from '@/lib/verification'

export function useAuth() {
  const { session, profile, isLoading, reset } = useAuthStore()

  const signOut = async () => {
    await authService.signOut()
    reset()
  }

  return {
    session,
    profile,
    user: session?.user ?? null,
    isLoading,
    isAuthenticated: !!session,
    needsAccountVerification: needsAccountVerification(session?.user),
    isVerified: profile?.verification_status === 'verified',
    isAdmin: profile?.role === 'admin' || profile?.role === 'moderator',
    signOut,
  }
}
