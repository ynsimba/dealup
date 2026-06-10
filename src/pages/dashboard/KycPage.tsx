import { useState } from 'react'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Upload, CheckCircle, AlertCircle } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PhoneInput } from '@/components/auth/PhoneInput'
import { CountrySelect } from '@/components/kyc/CountrySelect'
import { CitySelect } from '@/components/kyc/CitySelect'
import { getCitiesForCountry, isValidCityForCountry } from '@/lib/cities'
import { Input, Select, VerificationBadge } from '@/components/ui'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
} from '@/components/admin/AdminWidgets'
import { kycSchema, normalizePhone, type KycFormData } from '@/lib/schemas'
import { resolveDefaultCountryCode } from '@/lib/countries'
import { KYC_DOCUMENT_NUMBER_LABELS } from '@/lib/kyc-labels'
import { kycService } from '@/services/kyc.service'
import { useAuth } from '@/hooks'
import type { KycDocumentType } from '@/types'

function KycForm() {
  const { profile, user } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [documents, setDocuments] = useState<Partial<Record<KycDocumentType, File>>>({})
  const [docErrors, setDocErrors] = useState<{ id?: string; selfie?: string }>({})

  const initialCountry = resolveDefaultCountryCode(profile?.country)
  const initialCity =
    profile?.city && isValidCityForCountry(initialCountry, profile.city)
      ? profile.city
      : ''

  const { register, handleSubmit, control, setValue, getValues, formState: { errors } } = useForm<KycFormData>({
    resolver: zodResolver(kycSchema),
    defaultValues: {
      full_name: profile?.full_name || '',
      phone: profile?.phone || '',
      country: initialCountry,
      address: profile?.address || '',
      city: initialCity,
      document_type: 'national_id',
      document_number: '',
    },
  })

  const documentType = useWatch({ control, name: 'document_type' })
  const country = useWatch({ control, name: 'country' })
  const documentNumberLabel =
    KYC_DOCUMENT_NUMBER_LABELS[documentType as Exclude<KycDocumentType, 'selfie'>]

  const handleDocUpload = (type: KycDocumentType, file: File) => {
    setDocuments((prev) => ({ ...prev, [type]: file }))
    if (type === 'selfie') {
      setDocErrors((prev) => ({ ...prev, selfie: undefined }))
    } else {
      setDocErrors((prev) => ({ ...prev, id: undefined }))
    }
  }

  const onSubmit = async (data: KycFormData) => {
    if (!user) return
    const idDoc = documents[data.document_type as KycDocumentType]
    const newDocErrors: { id?: string; selfie?: string } = {}
    if (!idDoc) newDocErrors.id = 'Document d\'identité requis'
    if (!documents.selfie) newDocErrors.selfie = 'Selfie de vérification requis'
    if (newDocErrors.id || newDocErrors.selfie) {
      setDocErrors(newDocErrors)
      toast.error('Veuillez uploader tous les documents requis')
      return
    }
    setDocErrors({})

    setIsSubmitting(true)
    try {
      await kycService.submitKyc(user.id, {
        full_name: data.full_name,
        phone: normalizePhone(data.phone),
        country: data.country,
        address: data.address,
        city: data.city,
      })
      await kycService.uploadDocument(
        user.id,
        documents[data.document_type]!,
        data.document_type,
        data.document_number
      )
      await kycService.uploadDocument(user.id, documents.selfie!, 'selfie')
      toast.success('Documents soumis pour vérification')
      window.location.reload()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la soumission')
    } finally {
      setIsSubmitting(false)
    }
  }

  const status = profile?.verification_status || 'unverified'

  if (status === 'verified') {
    return (
      <div>
        <AdminPageHeader title="Vérification d'identité (KYC)" />
        <AdminWidget>
          <AdminWidgetBody className="py-12 text-center">
            <CheckCircle className="h-12 w-12 text-black mx-auto mb-4 stroke-[1.5]" />
            <h2 className="text-base font-black text-black mb-2">Identité vérifiée</h2>
            <p className="text-xs text-gray-500">Vous avez accès à toutes les fonctionnalités de DEALUP.</p>
            <VerificationBadge status="verified" className="mt-4" />
          </AdminWidgetBody>
        </AdminWidget>
      </div>
    )
  }

  if (status === 'pending') {
    return (
      <div>
        <AdminPageHeader title="Vérification d'identité (KYC)" />
        <AdminWidget>
          <AdminWidgetBody className="py-12 text-center">
            <AlertCircle className="h-12 w-12 text-black mx-auto mb-4 stroke-[1.5]" />
            <h2 className="text-base font-black text-black mb-2">Vérification en cours</h2>
            <p className="text-xs text-gray-500">Vos documents sont en cours de vérification. Délai estimé : 24-48h.</p>
          </AdminWidgetBody>
        </AdminWidget>
      </div>
    )
  }

  return (
    <div>
      <AdminPageHeader
        title="Vérification d'identité (KYC)"
        description="Pour publier des annonces et contacter les vendeurs, vous devez vérifier votre identité."
      />

      <AdminWidget>
        <AdminWidgetBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                label="Nom légal complet"
                error={errors.full_name?.message}
                required
                {...register('full_name')}
              />

              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <PhoneInput
                    label="Téléphone"
                    value={field.value}
                    onChange={(fullPhone) => field.onChange(fullPhone)}
                    error={errors.phone?.message}
                    hint="Choisissez l'indicatif pays puis saisissez votre numéro"
                  />
                )}
              />

              <Controller
                name="country"
                control={control}
                render={({ field }) => (
                  <CountrySelect
                    label="Pays de résidence"
                    value={field.value}
                    onChange={(e) => {
                      field.onChange(e)
                      const cities = getCitiesForCountry(e.target.value)
                      const currentCity = getValues('city')
                      if (!currentCity || !cities.includes(currentCity)) {
                        setValue('city', '')
                      }
                    }}
                    onBlur={field.onBlur}
                    name={field.name}
                    error={errors.country?.message}
                  />
                )}
              />

              <Controller
                name="city"
                control={control}
                render={({ field }) => (
                  <CitySelect
                    countryCode={country}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    error={errors.city?.message}
                  />
                )}
              />

              <div className="md:col-span-2">
                <Input
                  label="Adresse"
                  placeholder="Numero, Avenue, Quartier, Commune"
                  error={errors.address?.message}
                  required
                  {...register('address')}
                />
              </div>

              <Select
                label="Type de document"
                options={[
                  { value: 'national_id', label: 'Carte d\'identité nationale' },
                  { value: 'passport', label: 'Passeport' },
                  { value: 'drivers_license', label: 'Permis de conduire' },
                ]}
                error={errors.document_type?.message}
                required
                {...register('document_type')}
              />

              <Input
                label={documentNumberLabel}
                placeholder="Ex: AB1234567"
                error={errors.document_number?.message}
                required
                {...register('document_number')}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <DocUpload
                label="Document d'identité"
                required
                onUpload={(f) => handleDocUpload(documentType as KycDocumentType, f)}
                file={documents[documentType as KycDocumentType]}
                error={docErrors.id}
              />
              <DocUpload
                label="Selfie de vérification"
                required
                onUpload={(f) => handleDocUpload('selfie', f)}
                file={documents.selfie}
                error={docErrors.selfie}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 bg-black text-white text-xs font-bold uppercase tracking-wide disabled:opacity-50"
            >
              {isSubmitting ? 'Envoi en cours...' : 'Soumettre pour vérification'}
            </button>
          </form>
        </AdminWidgetBody>
      </AdminWidget>
    </div>
  )
}

function DocUpload({
  label,
  onUpload,
  file,
  error,
  required,
}: {
  label: string
  onUpload: (f: File) => void
  file?: File
  error?: string
  required?: boolean
}) {
  return (
    <div>
      <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <div
        className={`border border-dashed bg-[#f7f7f7] p-6 text-center ${
          error ? 'border-red-500' : 'border-gray-200'
        }`}
      >
        {file ? (
          <p className="text-sm text-black font-medium">{file.name}</p>
        ) : (
          <>
            <Upload className="h-6 w-6 mx-auto text-gray-400 mb-2 stroke-[1.5]" />
            <p className="text-xs text-gray-500">JPG, PNG ou PDF</p>
          </>
        )}
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
          className="hidden"
          id={label}
        />
        <label htmlFor={label} className="inline-block mt-3 cursor-pointer">
          <span className="inline-flex items-center justify-center h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-gray-200 bg-white hover:border-black transition-colors">
            {file ? 'Changer' : 'Uploader'}
          </span>
        </label>
      </div>
      {error && <p className="text-sm text-red-500 mt-1.5">{error}</p>}
    </div>
  )
}

export function KycPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <KycForm />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
