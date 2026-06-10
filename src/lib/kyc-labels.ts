import type { KycDocumentType } from '@/types'

export const KYC_DOCUMENT_LABELS: Record<KycDocumentType, string> = {
  national_id: "Carte d'identité nationale",
  passport: 'Passeport',
  drivers_license: 'Permis de conduire',
  selfie: 'Selfie de vérification',
}

export const KYC_DOCUMENT_NUMBER_LABELS: Record<
  Exclude<KycDocumentType, 'selfie'>,
  string
> = {
  national_id: "Numéro de carte d'identité",
  passport: 'Numéro de passeport',
  drivers_license: 'Numéro de permis de conduire',
}

export function isPdfDocument(doc: { mime_type?: string | null; file_name?: string | null }) {
  return (
    doc.mime_type === 'application/pdf' ||
    doc.file_name?.toLowerCase().endsWith('.pdf') === true
  )
}

export function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) return null
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}
