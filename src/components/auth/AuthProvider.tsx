import { useEffect } from 'react'
import { useAuthStore } from '@/store'
import { authService, profileService } from '@/services/auth.service'
import type { Session } from '@supabase/supabase-js'

function useAuthInit() {
  const { setSession, setProfile, setLoading } = useAuthStore()

  useEffect(() => {
    let mounted = true

    const syncUser = async (nextSession: Session | null) => {
      if (!mounted) return

      setSession(nextSession)

      if (nextSession?.user) {
        try {
          let p = await profileService.getProfile(nextSession.user.id)
          if (!p) {
            try {
              p = await profileService.ensureProfile(nextSession.user)
            } catch {
              // Profil absent — l'app reste utilisable
            }
          }
          if (mounted) setProfile(p ?? null)
        } catch {
          if (mounted) setProfile(null)
        }
      } else if (mounted) {
        setProfile(null)
      }

      if (mounted) setLoading(false)
    }

    setLoading(true)

    const {
      data: { subscription },
    } = authService.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return

      if (event === 'TOKEN_REFRESHED') {
        setSession(nextSession)
        return
      }

      if (event === 'SIGNED_OUT') {
        setSession(null)
        setProfile(null)
        setLoading(false)
        return
      }

      await syncUser(nextSession)
    })

    const safetyTimer = window.setTimeout(() => {
      if (mounted) setLoading(false)
    }, 5000)

    return () => {
      mounted = false
      window.clearTimeout(safetyTimer)
      subscription.unsubscribe()
    }
  }, [setSession, setProfile, setLoading])
}

function useOnlinePresence() {
  const session = useAuthStore((s) => s.session)

  useEffect(() => {
    const userId = session?.user?.id
    if (!userId) return

    profileService.setOnlineStatus(userId, true)
    const handleUnload = () => profileService.setOnlineStatus(userId, false)
    window.addEventListener('beforeunload', handleUnload)
    return () => window.removeEventListener('beforeunload', handleUnload)
  }, [session?.user?.id])
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useAuthInit()
  useOnlinePresence()
  return children
}
