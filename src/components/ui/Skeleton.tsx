import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800',
        className
      )}
    />
  )
}

export function ListingCardSkeleton() {
  return (
    <div className="bg-white rounded-sm overflow-hidden">
      <div className="aspect-[3/4] bg-gray-100 animate-pulse" />
      <div className="px-1.5 py-2 space-y-1.5">
        <div className="h-3 w-1/2 bg-gray-100 animate-pulse" />
        <div className="h-2.5 w-full bg-gray-100 animate-pulse" />
      </div>
    </div>
  )
}

export function ListingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <ListingCardSkeleton key={i} />
      ))}
    </div>
  )
}
