export interface ShareContent {
  title: string
  url: string
  text?: string
  imageUrl?: string
}

export type SharePlatformId =
  | 'whatsapp'
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'twitter'
  | 'telegram'
  | 'linkedin'
  | 'pinterest'
  | 'copy'
  | 'native'

export interface SharePlatform {
  id: SharePlatformId
  label: string
  /** Copie le lien (IG / TikTok n'ont pas d'URL de partage web) */
  copyOnly?: boolean
}

export const SHARE_PLATFORMS: SharePlatform[] = [
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram', copyOnly: true },
  { id: 'tiktok', label: 'TikTok', copyOnly: true },
  { id: 'twitter', label: 'X (Twitter)' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'pinterest', label: 'Pinterest' },
  { id: 'copy', label: 'Copier le lien' },
]

function shareMessage(content: ShareContent): string {
  const line = content.text?.trim() || content.title
  return `${line}\n${content.url}`
}

export function buildShareUrl(platform: SharePlatformId, content: ShareContent): string | null {
  const url = encodeURIComponent(content.url)
  const text = encodeURIComponent(content.text?.trim() || content.title)
  const message = encodeURIComponent(shareMessage(content))

  switch (platform) {
    case 'whatsapp':
      return `https://wa.me/?text=${message}`
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${url}`
    case 'twitter':
      return `https://twitter.com/intent/tweet?url=${url}&text=${text}`
    case 'telegram':
      return `https://t.me/share/url?url=${url}&text=${text}`
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
    case 'pinterest':
      if (!content.imageUrl) return null
      return `https://pinterest.com/pin/create/button/?url=${url}&media=${encodeURIComponent(content.imageUrl)}&description=${text}`
    case 'instagram':
    case 'tiktok':
    case 'copy':
    case 'native':
      return null
    default:
      return null
  }
}

export async function copyShareLink(content: ShareContent): Promise<void> {
  await navigator.clipboard.writeText(shareMessage(content))
}

export function canNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function'
}

export async function nativeShare(content: ShareContent): Promise<boolean> {
  if (!canNativeShare()) return false
  try {
    await navigator.share({
      title: content.title,
      text: content.text ?? content.title,
      url: content.url,
    })
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return false
    throw error
  }
}

export function openShareWindow(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer,width=640,height=480')
}
