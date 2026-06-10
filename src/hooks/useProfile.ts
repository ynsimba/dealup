import { useMutation } from '@tanstack/react-query'
import { profileService } from '@/services/auth.service'
import { useAuthStore } from '@/store'
import { useAuth } from './useAuth'
import type { ProfileFormData } from '@/lib/schemas'

export function useUpdateProfile() {
  const { user } = useAuth()
  const setProfile = useAuthStore((s) => s.setProfile)

  return useMutation({
    mutationFn: (data: ProfileFormData) => profileService.updateProfile(user!.id, data),
    onSuccess: (profile) => setProfile(profile),
  })
}

export function useUploadAvatar() {
  const { user } = useAuth()
  const setProfile = useAuthStore((s) => s.setProfile)

  return useMutation({
    mutationFn: (file: File) => profileService.uploadAvatar(user!.id, file),
    onSuccess: (profile) => setProfile(profile),
  })
}
