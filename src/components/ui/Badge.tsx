import { cn } from '@/lib/utils'
import type { HTMLAttributes } from 'react'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'verified'
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    danger: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    verified: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium',
        variants[variant],
        className
      )}
      {...props}
    />
  )
}

export function VerificationBadge({ status, className }: { status: string; className?: string }) {
  const config: Record<string, { variant: BadgeProps['variant']; label: string }> = {
    verified: { variant: 'verified', label: '✓ Vérifié' },
    pending: { variant: 'warning', label: 'En attente' },
    rejected: { variant: 'danger', label: 'Rejeté' },
    suspended: { variant: 'danger', label: 'Suspendu' },
    unverified: { variant: 'default', label: 'Non vérifié' },
  }
  const { variant, label } = config[status] || config.unverified
  return <Badge variant={variant} className={className}>{label}</Badge>
}
