export type UploadKind = 'avatar' | 'listing' | 'kyc' | 'message'

interface UploadKindConfig {
  maxBytes: number
  allowedMimeTypes: readonly string[]
}

const UPLOAD_KINDS: Record<UploadKind, UploadKindConfig> = {
  avatar: {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  listing: {
    maxBytes: 10 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  kyc: {
    maxBytes: 10 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  },
  message: {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
}

function readHeaderBytes(file: File, length = 12): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      resolve(new Uint8Array(reader.result as ArrayBuffer))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Lecture du fichier impossible'))
    reader.readAsArrayBuffer(file.slice(0, length))
  })
}

function bytesMatch(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  return signature.every((value, index) => bytes[offset + index] === value)
}

export async function detectFileMimeType(file: File): Promise<string | null> {
  const header = await readHeaderBytes(file, 12)

  if (bytesMatch(header, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (bytesMatch(header, [0x89, 0x50, 0x4e, 0x47])) return 'image/png'
  if (bytesMatch(header, [0x25, 0x50, 0x44, 0x46])) return 'application/pdf'
  if (
    bytesMatch(header, [0x52, 0x49, 0x46, 0x46]) &&
    bytesMatch(header, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp'
  }

  return null
}

export interface ValidatedUpload {
  mimeType: string
  extension: string
}

export async function validateUploadFile(file: File, kind: UploadKind): Promise<ValidatedUpload> {
  const config = UPLOAD_KINDS[kind]

  if (!file || file.size <= 0) {
    throw new Error('Fichier vide ou invalide')
  }

  if (file.size > config.maxBytes) {
    const maxMb = Math.round(config.maxBytes / (1024 * 1024))
    throw new Error(`Fichier trop volumineux (max ${maxMb} Mo)`)
  }

  const detectedMime = await detectFileMimeType(file)
  if (!detectedMime || !config.allowedMimeTypes.includes(detectedMime)) {
    throw new Error('Type de fichier non autorisé')
  }

  const extension = MIME_TO_EXT[detectedMime]
  if (!extension) {
    throw new Error('Extension de fichier non supportée')
  }

  return { mimeType: detectedMime, extension }
}
