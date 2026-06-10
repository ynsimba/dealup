import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Camera } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Input, Textarea, Avatar } from '@/components/ui'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
} from '@/components/admin/AdminWidgets'
import { profileSchema, type ProfileFormData } from '@/lib/schemas'
import { useAuth, useUpdateProfile, useUploadAvatar } from '@/hooks'

function ProfileContent() {
  const { profile } = useAuth()
  const { mutateAsync: updateProfile, isPending } = useUpdateProfile()
  const { mutateAsync: uploadAvatar, isPending: uploadingAvatar } = useUploadAvatar()
  const fileRef = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  })

  useEffect(() => {
    if (!profile) return
    reset({
      full_name: profile.full_name ?? '',
      phone: profile.phone ?? '',
      bio: profile.bio ?? '',
      address: profile.address ?? '',
      city: profile.city ?? '',
    })
  }, [profile, reset])

  const onSubmit = async (data: ProfileFormData) => {
    try {
      await updateProfile(data)
      toast.success('Profil mis à jour')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await uploadAvatar(file)
      toast.success('Photo de profil mise à jour')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur upload')
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Mon profil"
        description="Informations visibles par les autres utilisateurs."
      />

      <AdminWidget className="mb-4">
        <AdminWidgetBody className="flex items-center gap-4">
          <div className="relative">
            <Avatar src={profile?.avatar_url} name={profile?.full_name} size="lg" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute -bottom-1 -right-1 h-8 w-8 bg-black text-white flex items-center justify-center"
              aria-label="Changer la photo"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </div>
          <div>
            <p className="text-sm font-black text-black">{profile?.full_name || 'Utilisateur'}</p>
            <p className="text-xs text-gray-500">{profile?.email}</p>
          </div>
        </AdminWidgetBody>
      </AdminWidget>

      <AdminWidget>
        <AdminWidgetBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-lg">
            <Input label="Nom complet" error={errors.full_name?.message} {...register('full_name')} />
            <Input label="Téléphone" placeholder="+243..." error={errors.phone?.message} {...register('phone')} />
            <Input label="Ville" error={errors.city?.message} {...register('city')} />
            <Input label="Adresse" error={errors.address?.message} {...register('address')} />
            <Textarea label="Bio" placeholder="Quelques mots sur vous..." error={errors.bio?.message} {...register('bio')} />

            <button
              type="submit"
              disabled={isPending}
              className="h-10 px-6 bg-black text-white text-xs font-bold uppercase tracking-wide disabled:opacity-50"
            >
              {isPending ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </form>
        </AdminWidgetBody>
      </AdminWidget>
    </div>
  )
}

export function ProfilePage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <ProfileContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
