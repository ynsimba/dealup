import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Upload, X, ArrowLeft } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PhoneInput } from '@/components/auth/PhoneInput'
import { Input, Textarea, Select, Skeleton } from '@/components/ui'
import { AdminWidget, AdminWidgetBody, AdminPageHeader } from '@/components/admin/AdminWidgets'
import { listingSchema, normalizePhone, type ListingFormData } from '@/lib/schemas'
import { CURRENCIES, getCurrencyLabel } from '@/lib/currencies'
import { useCategories, useListing, useUpdateListing, useAuth } from '@/hooks'
import { listingService } from '@/services/listing.service'

function EditListingForm() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: listing, isLoading } = useListing(id ?? '')
  const { data: categories } = useCategories()
  const { mutateAsync: updateListing } = useUpdateListing()
  const [newImages, setNewImages] = useState<File[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, control, reset, watch, formState: { errors } } = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
  })

  const currency = watch('currency')

  useEffect(() => {
    if (!listing) return
    reset({
      title: listing.title,
      description: listing.description,
      price: listing.price,
      currency: listing.currency as ListingFormData['currency'],
      category_id: listing.category_id,
      listing_type: listing.listing_type,
      condition: listing.condition,
      location: listing.location,
      city: listing.city ?? '',
      contact_phone: listing.contact_phone ?? '',
      delivery_option: listing.delivery_option,
    })
  }, [listing, reset])

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48 rounded-none" />
        <Skeleton className="h-64 w-full rounded-none" />
      </div>
    )
  }

  if (!listing || !user || listing.seller_id !== user.id) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-gray-500 mb-4">Annonce introuvable ou accès refusé.</p>
        <Link to="/dashboard/listings" className="text-sm font-bold hover:underline">
          Retour à mes annonces
        </Link>
      </div>
    )
  }

  const existingImages = listing.images ?? []

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const total = existingImages.length + newImages.length + e.target.files.length
      if (total > 10) {
        toast.error('Maximum 10 photos par annonce')
        return
      }
      setNewImages((prev) => [...prev, ...Array.from(e.target.files!)])
    }
  }

  const onSubmit = async (data: ListingFormData) => {
    setIsSubmitting(true)
    try {
      await updateListing({
        id: listing.id,
        updates: {
          ...data,
          contact_phone: data.contact_phone?.trim()
            ? normalizePhone(data.contact_phone)
            : null,
          city: data.city?.trim() || null,
        },
      })
      if (newImages.length > 0) {
        await listingService.uploadImages(listing.id, user.id, newImages)
      }
      toast.success('Annonce mise à jour')
      navigate('/dashboard/listings')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la mise à jour')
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
      <Link
        to="/dashboard/listings"
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-black mb-4"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Mes annonces
      </Link>

      <AdminPageHeader
        title="Modifier l'annonce"
        description={listing.title}
      />

      <AdminWidget>
        <AdminWidgetBody>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <Input label="Titre" error={errors.title?.message} {...register('title')} />
            <Textarea label="Description" error={errors.description?.message} {...register('description')} />
            <div className="grid md:grid-cols-2 gap-4">
              <Select label="Devise" options={currencyOptions} error={errors.currency?.message} {...register('currency')} />
              <Input
                label={`Prix (${getCurrencyLabel(currency)})`}
                type="number"
                min={0}
                step="any"
                error={errors.price?.message}
                {...register('price', { valueAsNumber: true })}
              />
              <Select label="Catégorie" options={categoryOptions} error={errors.category_id?.message} {...register('category_id')} />
              <Select label="Type" options={[{ value: 'sale', label: 'Vente' }, { value: 'rent', label: 'Location' }]} {...register('listing_type')} />
              <Select label="État" options={[
                { value: 'new', label: 'Neuf' },
                { value: 'very_good', label: 'Très bon' },
                { value: 'good', label: 'Bon' },
                { value: 'used', label: 'Usagé' },
              ]} {...register('condition')} />
              <Input label="Localisation" error={errors.location?.message} {...register('location')} />
              <Input label="Ville" {...register('city')} />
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
                    />
                  )}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">Photos</label>
              {existingImages.length > 0 && (
                <div className="flex gap-2 mb-3 flex-wrap">
                  {existingImages.map((img) => (
                    <img key={img.id} src={img.url} alt="" className="h-20 w-20 object-cover border border-gray-200" />
                  ))}
                </div>
              )}
              <div className="border border-dashed border-gray-200 bg-[#f7f7f7] p-6 text-center">
                <Upload className="h-6 w-6 mx-auto text-gray-400 mb-2 stroke-[1.5]" />
                <p className="text-xs text-gray-500 mb-3">Ajouter des photos (max 10 au total)</p>
                <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" id="edit-images" />
                <label htmlFor="edit-images" className="inline-block cursor-pointer">
                  <span className="inline-flex items-center justify-center h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-gray-200 bg-white hover:border-black transition-colors">
                    Ajouter
                  </span>
                </label>
              </div>
              {newImages.length > 0 && (
                <div className="flex gap-2 mt-3 flex-wrap">
                  {newImages.map((file, i) => (
                    <div key={i} className="relative">
                      <img src={URL.createObjectURL(file)} alt="" className="h-20 w-20 object-cover border border-gray-200" />
                      <button
                        type="button"
                        onClick={() => setNewImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute -top-1 -right-1 h-5 w-5 bg-red-600 text-white flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 bg-black text-white text-xs font-bold uppercase tracking-wide disabled:opacity-50"
            >
              {isSubmitting ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </form>
        </AdminWidgetBody>
      </AdminWidget>
    </div>
  )
}

export function EditListingPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute requireVerified>
        <EditListingForm />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
