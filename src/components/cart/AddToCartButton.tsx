import { ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui'
import { useCart } from '@/hooks/useCart'
import { cn } from '@/lib/utils'
import type { Listing } from '@/types'

interface AddToCartButtonProps {
  listing: Pick<Listing, 'id' | 'title' | 'price' | 'currency' | 'listing_type' | 'images'>
  variant?: 'icon' | 'button'
  className?: string
  showLabel?: boolean
}

export function AddToCartButton({
  listing,
  variant = 'icon',
  className,
  showLabel = true,
}: AddToCartButtonProps) {
  const { addListing, isInCart } = useCart()
  const inCart = isInCart(listing.id)

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (inCart) {
      toast.info('Déjà dans le panier')
      return
    }
    addListing(listing)
    toast.success('Ajouté au panier')
  }

  if (variant === 'button') {
    return (
      <Button
        type="button"
        variant={inCart ? 'outline' : 'primary'}
        size="lg"
        className={cn('w-full', className)}
        onClick={handleClick}
      >
        <ShoppingCart className="h-5 w-5" />
        {showLabel && (inCart ? 'Dans le panier' : 'Ajouter au panier')}
      </Button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={inCart ? 'Dans le panier' : 'Ajouter au panier'}
      aria-label={inCart ? 'Dans le panier' : 'Ajouter au panier'}
      className={cn(
        'flex items-center justify-center rounded-full bg-white/90 hover:bg-white transition-colors shadow-sm',
        inCart ? 'text-black ring-1 ring-black' : 'text-gray-700 hover:text-black',
        className
      )}
    >
      <ShoppingCart className={cn('h-3.5 w-3.5', inCart && 'fill-black')} />
    </button>
  )
}
