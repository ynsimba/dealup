import { supabase, STORAGE_BUCKETS } from '@/lib/supabase'
import { validateUploadFile } from '@/lib/upload-validation'
import { sanitizeRedirectPath } from '@/lib/safe-redirect'
import type { Profile } from '@/types'
import type { Provider, User } from '@supabase/supabase-js'

const AUTH_CALLBACK_URL = `${window.location.origin}/auth/callback`
export const OAUTH_REDIRECT_KEY = 'dealup_oauth_redirect'

type OAuthProvider = Extract<Provider, 'google'>

function getOAuthRedirectPath() {
  return sanitizeRedirectPath(sessionStorage.getItem(OAUTH_REDIRECT_KEY))
}

export function setOAuthRedirectPath(path: string) {
  sessionStorage.setItem(OAUTH_REDIRECT_KEY, sanitizeRedirectPath(path))
}

export function clearOAuthRedirectPath() {
  sessionStorage.removeItem(OAUTH_REDIRECT_KEY)
}

export const authService = {
  /** Inscription email : envoie un code OTP (pas un lien seul) */
  async sendEmailOtp(email: string, fullName?: string, createUser = true) {
    const { data, error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: createUser,
        data: fullName ? { full_name: fullName } : undefined,
      },
    })
    if (error) throw error
    return data
  },

  /** @deprecated Préférer sendEmailOtp pour l'inscription */
  async signUp(email: string, password: string, fullName: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: AUTH_CALLBACK_URL,
      },
    })
    if (error) throw error
    return data
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  },

  async signInWithOAuth(provider: OAuthProvider, redirectAfterAuth = '/') {
    setOAuthRedirectPath(redirectAfterAuth)

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: AUTH_CALLBACK_URL,
        skipBrowserRedirect: false,
        scopes: 'email profile',
        queryParams: { prompt: 'select_account' },
      },
    })
    if (error) throw error
    return data
  },

  async completeOAuthCallback() {
    const queryParams = new URLSearchParams(window.location.search)
    const oauthError = queryParams.get('error_description') || queryParams.get('error')
    if (oauthError) {
      throw new Error(decodeURIComponent(oauthError.replace(/\+/g, ' ')))
    }

    const code = queryParams.get('code')
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) throw error
    } else {
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const accessToken = hashParams.get('access_token')
      if (accessToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: hashParams.get('refresh_token') || '',
        })
        if (error) throw error
      }
    }

    const { data: { session }, error } = await supabase.auth.getSession()
    if (error) throw error
    if (!session?.user) {
      throw new Error('Session introuvable après connexion OAuth')
    }

    await profileService.syncFromAuthUser(session.user)

    const redirectTo = getOAuthRedirectPath()
    clearOAuthRedirectPath()

    window.history.replaceState({}, document.title, AUTH_CALLBACK_URL)

    return { session, redirectTo }
  },

  async resendSignupConfirmation(email: string) {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: AUTH_CALLBACK_URL },
    })
    if (error) throw error
  },

  async verifyEmailOtp(email: string, token: string) {
    const emailAttempt = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    if (!emailAttempt.error) return emailAttempt.data

    const signupAttempt = await supabase.auth.verifyOtp({ email, token, type: 'signup' })
    if (!signupAttempt.error) return signupAttempt.data

    throw emailAttempt.error ?? signupAttempt.error
  },

  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },

  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    if (error) throw error
  },

  /** Établit la session après clic sur le lien de réinitialisation */
  async completePasswordRecovery() {
    const queryParams = new URLSearchParams(window.location.search)
    const authError = queryParams.get('error_description') || queryParams.get('error')
    if (authError) {
      throw new Error(decodeURIComponent(authError.replace(/\+/g, ' ')))
    }

    const code = queryParams.get('code')
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) throw error
    } else {
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const accessToken = hashParams.get('access_token')
      if (accessToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: hashParams.get('refresh_token') || '',
        })
        if (error) throw error
      }
    }

    const { data: { session }, error } = await supabase.auth.getSession()
    if (error) throw error
    if (!session?.user) {
      throw new Error('Lien de réinitialisation invalide ou expiré. Demandez un nouvel email.')
    }

    window.history.replaceState({}, document.title, '/auth/reset-password')

    return session
  },

  async updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
  },

  async changePassword(email: string, currentPassword: string, newPassword: string) {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    })
    if (signInError) {
      throw new Error('Mot de passe actuel incorrect')
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    return data.session
  },

  onAuthStateChange(callback: Parameters<typeof supabase.auth.onAuthStateChange>[0]) {
    return supabase.auth.onAuthStateChange(callback)
  },
}

function extractOAuthProfile(user: User) {
  const meta = user.user_metadata ?? {}
  const fullName =
    meta.full_name ||
    meta.name ||
    [meta.given_name, meta.family_name].filter(Boolean).join(' ').trim() ||
    undefined
  const avatarUrl = meta.avatar_url || meta.picture || undefined

  return { fullName, avatarUrl }
}

export const profileService = {
  async syncFromAuthUser(user: User) {
    const { fullName, avatarUrl } = extractOAuthProfile(user)
    if (!fullName && !avatarUrl) return null

    const profile = await profileService.getProfile(user.id)
    if (!profile) return null

    const updates: Partial<Profile> = {}
    if (fullName && !profile.full_name?.trim()) updates.full_name = fullName
    if (avatarUrl && !profile.avatar_url?.trim()) updates.avatar_url = avatarUrl

    if (Object.keys(updates).length === 0) return profile
    return profileService.updateProfile(user.id, updates)
  },

  async ensureProfile(user: User) {
    const { fullName, avatarUrl } = extractOAuthProfile(user)
    const meta = user.user_metadata ?? {}

    const email =
      user.email?.trim() ||
      (typeof meta.email === 'string' ? meta.email.trim() : '') ||
      `${user.id}@dealup.local`

    const { error } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        email,
        full_name: fullName || (typeof meta.full_name === 'string' ? meta.full_name : '') || '',
        avatar_url: avatarUrl ?? null,
        phone: user.phone ?? null,
      },
      { onConflict: 'id' }
    )

    if (error) throw error
    return profileService.getProfile(user.id)
  },

  async getProfile(userId: string): Promise<Profile | null> {
    const { data: sessionData } = await supabase.auth.getSession()
    if (sessionData.session?.user.id === userId) {
      const { data, error } = await supabase.rpc('get_my_profile')
      if (error) throw error
      return (data as Profile | null) ?? null
    }

    const { data, error } = await supabase
      .from('profiles_public')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    if (!data) return null

    return data as Profile
  },

  async updateProfile(userId: string, updates: Partial<Profile>) {
    const { error } = await supabase.from('profiles').update(updates).eq('id', userId)
    if (error) throw error
    const profile = await profileService.getProfile(userId)
    if (!profile) throw new Error('Profil introuvable')
    return profile
  },

  async uploadAvatar(userId: string, file: File) {
    const { extension, mimeType } = await validateUploadFile(file, 'avatar')
    const path = `${userId}/avatar.${extension}`
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.avatars)
      .upload(path, file, { upsert: true, contentType: mimeType })
    if (uploadError) throw uploadError

    const { data: urlData } = supabase.storage.from(STORAGE_BUCKETS.avatars).getPublicUrl(path)
    return profileService.updateProfile(userId, { avatar_url: urlData.publicUrl })
  },

  async setOnlineStatus(userId: string, isOnline: boolean) {
    await supabase
      .from('profiles')
      .update({ is_online: isOnline, last_seen_at: new Date().toISOString() })
      .eq('id', userId)
  },
}
