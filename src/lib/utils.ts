import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number, currency = 'USD'): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(price)
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date()
  const target = new Date(date)
  const diffMs = now.getTime() - target.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "À l'instant"
  if (diffMins < 60) return `Il y a ${diffMins} min`
  if (diffHours < 24) return `Il y a ${diffHours}h`
  if (diffDays < 7) return `Il y a ${diffDays}j`
  return formatDate(date)
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return '?'
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export const VERIFICATION_LABELS: Record<string, string> = {
  unverified: 'Non vérifié',
  pending: 'En attente',
  verified: 'Vérifié',
  rejected: 'Rejeté',
  suspended: 'Suspendu',
}

export const CONDITION_LABELS: Record<string, string> = {
  new: 'Neuf',
  very_good: 'Très bon état',
  good: 'Bon état',
  used: 'Usagé',
}

export const LISTING_TYPE_LABELS: Record<string, string> = {
  sale: 'Vente',
  rent: 'Location',
}

export const LISTING_STATUS_LABELS: Record<string, string> = {
  draft: 'Brouillon',
  pending: 'En modération',
  approved: 'Approuvé',
  rejected: 'Rejeté',
  removed: 'Supprimé',
}

export function isVerified(status: string): boolean {
  return status === 'verified'
}

export function canUseMarketplace(status: string): boolean {
  return status === 'verified'
}

export function isAdmin(role: string): boolean {
  return role === 'admin' || role === 'moderator'
}
