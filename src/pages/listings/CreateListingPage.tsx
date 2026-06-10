import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Upload, X } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PhoneInput } from '@/components/auth/PhoneInput'
import { Input, Textarea, Select } from '@/components/ui'
import { AdminWidget, AdminWidgetBody, AdminPageHeader } from '@/components/admin/AdminWidgets'
import { listingSchema, normalizePhone, type ListingFormData } from '@/lib/schemas'
import { CURRENCIES, DEFAULT_CURRENCY, getCurrencyLabel } from '@/lib/currencies'
import { useCategories, useCreateListing, useAuth } from '@/hooks'
import { listingService } from '@/services/listing.service'

function CreateListingForm() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { data: categories } = useCategories()
  const { mutateAsync: createListing } = useCreateListing()
  const [images, setImages] = useState<File[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, control, setValue, watch, formState: { errors } } = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      listing_type: 'sale',
      condition: 'good',
      delivery_option: 'pickup',
      currency: DEFAULT_CURRENCY,
      contact_phone: '',
    },
  })

  const currency = watch('currency')

  useEffect(() => {
    if (profile?.phone) {
      setValue('contact_phone', profile.phone)
    }
  }, [profile?.phone, setValue])

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages((prev) => [...prev, ...Array.from(e.target.files!)].slice(0, 10))
    }
  }

  const onSubmit = async (data: ListingFormData, asDraft = false) => {
    if (!user) return
    setIsSubmitting(true)
    try {
      const listing = await createListing({
        listing: {
          ...data,
          contact_phone: data.contact_phone?.trim()
            ? normalizePhone(data.contact_phone)
            : undefined,
          seller_id: user.id,
        },
        asDraft,
      })
      if (images.length > 0) {
        await listingService.uploadImages(listing.id, user.id, images)
      }
      toast.success(
        asDraft
          ? 'Brouillon enregistré'
          : 'Annonce soumise ! Elle sera visible après validation.'
      )
      navigate('/dashboard/listings')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la création')
    } finally {
      setIsSubmitting(false)
    }
  }

  const categoryOptions = categories?.map((c) => ({ value: c.id, label: c.name })) || []
  const currencyOptions = CURRENCIES.map((c) => ({
    value: c.code,
    label: `${c.symbol} — ${c.name} (${c.code})`,
  }))

  return (
    <div>
      <AdminPageHeader
        title="Créer une annonce"
        description="Publiez un article à la vente ou à la location."
      />
      <AdminWidget>
        <AdminWidgetBody>
          <form onSubmit={handleSubmit((data) => onSubmit(data, false))} className="space-y-6">
            <Input label="Titre" placeholder="Ex: iPhone 15 Pro Max 256GB" error={errors.title?.message} {...register('title')} />
            <Textarea label="Description" placeholder="Décrivez votre produit en détail..." error={errors.description?.message} {...register('description')} />
            <div className="grid md:grid-cols-2 gap-4">
              <Select
                label="Devise"
                options={currencyOptions}
                error={errors.currency?.message}
                {...register('currency')}
              />
              <Input
                label={`Prix (${getCurrencyLabel(currency)})`}
                type="number"
                min={0}
                step="any"
                error={errors.price?.message}
                {...register('price', { valueAsNumber: true })}
              />
              <Select label="Catégorie" options={[{ value: '', label: 'Choisir...' }, ...categoryOptions]} error={errors.category_id?.message} {...register('category_id')} />
              <Select label="Type" options={[{ value: 'sale', label: 'Vente' }, { value: 'rent', label: 'Location' }]} {...register('listing_type')} />
              <Select label="État" options={[
                { value: 'new', label: 'Neuf' },
                { value: 'very_good', label: 'Très bon' },
                { value: 'good', label: 'Bon' },
                { value: 'used', label: 'Usagé' },
              ]} {...register('condition')} />
              <Input label="Localisation" placeholder="Quartier, ville" error={errors.location?.message} {...register('location')} />
              <Input label="Ville" placeholder="Kinshasa" {...register('city')} />
              <Select label="Livraison" options={[
                { value: 'pickup', label: 'Retrait sur place' },
                { value: 'delivery', label: 'Livraison' },
                { value: 'both', label: 'Les deux' },
              ]} {...register('delivery_option')} />
              <div className="md:col-span-2">
                <Controller
                  name="contact_phone"
                  control={control}
                  render={({ field }) => (
                    <PhoneInput
                      label="Téléphone contact (optionnel)"
                      value={field.value}
                      onChange={(fullPhone) => field.onChange(fullPhone)}
                      error={errors.contact_phone?.message}
                      hint="Ex: {dial} 812 345 678 — Visible par les acheteurs vérifiés"
                    />
                  )}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Photos (max 10)</label>
              <div className="border border-dashed border-gray-200 bg-[#f7f7f7] p-8 text-center">
                <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2 stroke-[1.5]" />
                <p className="text-xs text-gray-500 mb-3">Glissez vos photos ou cliquez pour sélectionner</p>
                <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" id="images" />
                <label htmlFor="images" className="inline-block cursor-pointer">
                  <span className="inline-flex items-center justify-center h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-gray-200 bg-white hover:border-black transition-colors">
                    Sélectionner
                  </span>
                </label>
              </div>
              {images.length > 0 && (
                <div className="flex gap-2 mt-3 flex-wrap">
                  {images.map((file, i) => (
                    <div key={i} className="relative">
                      <img src={URL.createObjectURL(file)} alt="" className="h-20 w-20 object-cover border border-gray-200" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute -top-1 -right-1 h-5 w-5 bg-red-600 text-white flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 h-10 bg-black text-white text-xs font-bold uppercase tracking-wide disabled:opacity-50"
              >
                {isSubmitting ? 'Publication...' : "Publier l'annonce"}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmit((data) => onSubmit(data, true))}
                className="flex-1 h-10 border border-gray-200 text-xs font-bold uppercase tracking-wide hover:border-black disabled:opacity-50"
              >
                Enregistrer brouillon
              </button>
            </div>
          </form>
        </AdminWidgetBody>
      </AdminWidget>
    </div>
  )
}

export function CreateListingPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute requireVerified>
        <CreateListingForm />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
