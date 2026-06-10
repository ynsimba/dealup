import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  size?: 'sm' | 'md'
  readonly?: boolean
}

export function StarRating({ value, onChange, size = 'md', readonly = false }: StarRatingProps) {
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5'

  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly || !onChange}
          onClick={() => onChange?.(star)}
          className={cn(
            'transition-colors',
            readonly || !onChange ? 'cursor-default' : 'cursor-pointer hover:scale-110'
          )}
          aria-label={`${star} étoile${star > 1 ? 's' : ''}`}
        >
          <Star
            className={cn(
              iconClass,
              star <= Math.round(value) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            )}
          />
        </button>
      ))}
    </div>
  )
}

export function RatingBadge({ rating, count }: { rating: number; count: number }) {
  if (count === 0) {
    return <span className="text-xs text-gray-400">Aucun avis</span>
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-gray-600">
      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
      <span className="font-bold text-black">{rating.toFixed(1)}</span>
      <span>({count})</span>
    </span>
  )
}
