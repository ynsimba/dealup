import { cn } from '@/lib/utils'
import type { HTMLAttributes, ReactNode } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'
import type { LucideIcon } from 'lucide-react'

export function AdminWidget({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('bg-white border border-gray-200 rounded-none', className)}
      {...props}
    />
  )
}

export function AdminWidgetBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...props} />
}

interface AdminStatCardProps {
  label: string
  value?: number
  icon: LucideIcon
  isLoading?: boolean
}

export function AdminStatCard({ label, value, icon: Icon, isLoading }: AdminStatCardProps) {
  return (
    <AdminWidget>
      <AdminWidgetBody className="py-4">
        {isLoading ? (
          <Skeleton className="h-14 rounded-none bg-gray-100" />
        ) : (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#f7f7f7] border border-gray-200 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5 text-black stroke-[1.5]" />
            </div>
            <div>
              <p className="text-2xl font-black text-black leading-none tabular-nums">{value ?? 0}</p>
              <p className="text-[10px] text-gray-500 mt-1.5 uppercase tracking-widest font-medium">{label}</p>
            </div>
          </div>
        )}
      </AdminWidgetBody>
    </AdminWidget>
  )
}

interface AdminPageHeaderProps {
  title: string
  description?: string
}

export function AdminPageHeader({ title, description }: AdminPageHeaderProps) {
  return (
    <div className="mb-5 px-0.5">
      <h2 className="text-base md:text-lg font-black text-black tracking-tight">{title}</h2>
      {description && <p className="text-xs text-gray-500 mt-1">{description}</p>}
    </div>
  )
}

interface AdminBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'muted'
  children: ReactNode
}

export function AdminBadge({ variant = 'default', className, children, ...props }: AdminBadgeProps) {
  const variants = {
    default: 'bg-[#f7f7f7] text-black border border-gray-200',
    muted: 'bg-white text-gray-600 border border-gray-200',
    warning: 'bg-black text-white border border-black',
    success: 'bg-black text-white border border-black',
    danger: 'bg-red-600 text-white border border-red-600',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-none',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}

export function AdminEmptyState({ children }: { children: ReactNode }) {
  return (
    <AdminWidget>
      <AdminWidgetBody className="py-12 text-center text-sm text-gray-500">{children}</AdminWidgetBody>
    </AdminWidget>
  )
}

export function AdminLoadingState() {
  return <p className="text-sm text-gray-500 px-0.5">Chargement...</p>
}

export const adminInputClass =
  'w-full h-9 px-3 rounded-none border border-gray-200 text-sm bg-white text-black placeholder:text-gray-400 outline-none focus:border-black transition-colors'
