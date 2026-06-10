import { useState } from 'react'
import { toast } from 'sonner'
import { StarRating } from '@/components/seller/StarRating'
import { Button, Textarea } from '@/components/ui'
import { AdminWidget, AdminWidgetBody } from '@/components/admin/AdminWidgets'
import { useSellerReviews, useCreateReview, useAuth } from '@/hooks'
import { formatRelativeTime } from '@/lib/utils'

interface SellerReviewsProps {
  sellerId: string
  listingId?: string
}

export function SellerReviews({ sellerId, listingId }: SellerReviewsProps) {
  const { user, isVerified } = useAuth()
  const { data: reviews, isLoading } = useSellerReviews(sellerId)
  const { mutate: createReview, isPending } = useCreateReview()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [showForm, setShowForm] = useState(false)

  const canReview = isVerified && user && user.id !== sellerId

  const handleSubmit = () => {
    if (!user) return
    createReview(
      { sellerId, reviewerId: user.id, listingId, rating, comment },
      {
        onSuccess: () => {
          toast.success('Avis publié')
          setComment('')
          setShowForm(false)
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
      }
    )
  }

  return (
    <div className="space-y-3">
      {canReview && (
        <AdminWidget>
          <AdminWidgetBody>
            {!showForm ? (
              <Button variant="outline" className="w-full" onClick={() => setShowForm(true)}>
                Laisser un avis
              </Button>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Note</p>
                  <StarRating value={rating} onChange={setRating} />
                </div>
                <Textarea
                  label="Commentaire (optionnel)"
                  placeholder="Partagez votre expérience avec ce vendeur..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button onClick={handleSubmit} disabled={isPending} className="flex-1">
                    {isPending ? 'Envoi...' : 'Publier'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowForm(false)}>
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </AdminWidgetBody>
        </AdminWidget>
      )}

      {isLoading ? (
        <p className="text-xs text-gray-500">Chargement des avis...</p>
      ) : reviews?.length === 0 ? (
        <p className="text-xs text-gray-500">Aucun avis pour le moment.</p>
      ) : (
        reviews?.map((review) => (
          <AdminWidget key={review.id}>
            <AdminWidgetBody>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-black">
                    {review.reviewer?.full_name || 'Utilisateur'}
                  </p>
                  <StarRating value={review.rating} readonly size="sm" />
                </div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide shrink-0">
                  {formatRelativeTime(review.created_at)}
                </p>
              </div>
              {review.comment && (
                <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">{review.comment}</p>
              )}
            </AdminWidgetBody>
          </AdminWidget>
        ))
      )}
    </div>
  )
}
