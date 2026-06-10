import { cn, getInitials } from '@/lib/utils'

interface AvatarProps {
  src?: string | null
  name?: string | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  isOnline?: boolean
  className?: string
}

export function Avatar({ src, name, size = 'md', isOnline, className }: AvatarProps) {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-xl',
  }

  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      {src ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          className={cn('rounded-full object-cover ring-2 ring-white dark:ring-slate-900', sizes[size])}
        />
      ) : (
        <div
          className={cn(
            'rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center',
            'font-semibold text-indigo-600 dark:text-indigo-400 ring-2 ring-white dark:ring-slate-900',
            sizes[size]
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {isOnline !== undefined && (
        <span
          className={cn(
            'absolute bottom-0 right-0 block rounded-full ring-2 ring-white dark:ring-slate-900',
            size === 'sm' ? 'h-2 w-2' : 'h-3 w-3',
            isOnline ? 'bg-emerald-500' : 'bg-slate-400'
          )}
        />
      )}
    </div>
  )
}
