import { useState } from 'react'
import { toast } from 'sonner'
import { Tag } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { AdminWidget, AdminWidgetBody } from '@/components/admin/AdminWidgets'
import { useListingOffers, useCreateOffer, useRespondToOffer, useAuth } from '@/hooks'
import { formatPrice } from '@/lib/utils'
import type { Listing } from '@/types'

interface OfferPanelProps {
  listing: Listing
}

export function OfferPanel({ listing }: OfferPanelProps) {
  const { user } = useAuth()
  const { data: offers } = useListingOffers(listing.id)
  const { mutate: createOffer, isPending: creating } = useCreateOffer()
  const { mutate: respond, isPending: responding } = useRespondToOffer()
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState('')
  const [counterAmount, setCounterAmount] = useState('')

  const isOwner = user?.id === listing.seller_id
  const isBuyer = user && !isOwner

  const handleCreate = () => {
    if (!user) return
    const parsed = Number.parseFloat(amount)
    if (!parsed || parsed <= 0) {
      toast.error('Montant invalide')
      return
    }
    createOffer(
      {
        listingId: listing.id,
        buyerId: user.id,
        sellerId: listing.seller_id,
        amount: parsed,
        currency: listing.currency,
        message,
      },
      {
        onSuccess: () => {
          toast.success('Offre envoyée')
          setAmount('')
          setMessage('')
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
      }
    )
  }

  const handleRespond = (offerId: string, status: 'accepted' | 'rejected' | 'countered') => {
    const counter = status === 'countered' ? Number.parseFloat(counterAmount) : undefined
    if (status === 'countered' && (!counter || counter <= 0)) {
      toast.error('Contre-offre invalide')
      return
    }
    respond(
      { offerId, status, counterAmount: counter },
      {
        onSuccess: () => {
          toast.success('Réponse envoyée')
          setCounterAmount('')
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
      }
    )
  }

  return (
    <AdminWidget>
      <AdminWidgetBody className="space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="h-4 w-4" />
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
            Négociation
          </h3>
        </div>

        {isBuyer && (
          <div className="space-y-2">
            <Input
              label={`Votre offre (${listing.currency})`}
              type="number"
              min={0}
              step="any"
              placeholder={String(listing.price * 0.9)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Input
              label="Message (optionnel)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button className="w-full" onClick={handleCreate} disabled={creating}>
              {creating ? 'Envoi...' : 'Proposer un prix'}
            </Button>
          </div>
        )}

        {offers && offers.length > 0 && (
          <div className="space-y-2">
            {offers.map((offer) => (
              <div key={offer.id} className="border border-gray-200 p-3 text-sm space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="font-bold">{formatPrice(offer.amount, offer.currency)}</span>
                  <span className="text-[10px] uppercase tracking-wide text-gray-400">{offer.status}</span>
                </div>
                {offer.message && <p className="text-xs text-gray-600">{offer.message}</p>}
                {offer.counter_amount != null && (
                  <p className="text-xs text-black">
                    Contre-offre : {formatPrice(offer.counter_amount, offer.currency)}
                  </p>
                )}
                {isOwner && offer.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" onClick={() => handleRespond(offer.id, 'accepted')} disabled={responding}>
                      Accepter
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleRespond(offer.id, 'rejected')} disabled={responding}>
                      Refuser
                    </Button>
                    <Input
                      type="number"
                      placeholder="Contre-offre"
                      value={counterAmount}
                      onChange={(e) => setCounterAmount(e.target.value)}
                      className="max-w-[120px]"
                    />
                    <Button size="sm" variant="outline" onClick={() => handleRespond(offer.id, 'countered')} disabled={responding}>
                      Contre-offrir
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </AdminWidgetBody>
    </AdminWidget>
  )
}
