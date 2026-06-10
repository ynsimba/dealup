import { useQueries } from '@tanstack/react-query'
import { ExternalLink, FileText, Loader2 } from 'lucide-react'
import { kycService } from '@/services/kyc.service'
import {
  KYC_DOCUMENT_LABELS,
  formatFileSize,
  isPdfDocument,
} from '@/lib/kyc-labels'
import type { KycDocument } from '@/types'

interface KycDocumentsViewerProps {
  documents: KycDocument[]
}

export function KycDocumentsViewer({ documents }: KycDocumentsViewerProps) {
  const sorted = [...documents].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  const urlQueries = useQueries({
    queries: sorted.map((doc) => ({
      queryKey: ['kyc-signed-url', doc.id],
      queryFn: () =>
        kycService.getSignedDocumentUrl(doc.storage_path, {
          targetUserId: doc.user_id,
          documentId: doc.id,
        }),
      staleTime: 1000 * 60 * 50,
    })),
  })

  if (sorted.length === 0) {
    return (
      <p className="mt-4 pt-4 border-t border-gray-200 text-xs text-black bg-[#f7f7f7] px-3 py-2">
        Aucun document uploadé — demandez à l'utilisateur de resoumettre son KYC.
      </p>
    )
  }

  return (
    <div className="mt-4 pt-4 border-t border-gray-200">
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
        Documents soumis ({sorted.length})
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {sorted.map((doc, index) => {
          const query = urlQueries[index]
          const signedUrl = query.data
          const isPdf = isPdfDocument(doc)
          const label = KYC_DOCUMENT_LABELS[doc.document_type] ?? doc.document_type

          return (
            <div
              key={doc.id}
              className="border border-gray-200 rounded-none bg-[#f7f7f7] overflow-hidden"
            >
              <div className="px-3 py-2 bg-white border-b border-gray-200">
                <p className="text-xs font-bold text-black">{label}</p>
                <p className="text-[11px] text-gray-500 truncate">
                  {doc.file_name || 'Fichier'}
                  {formatFileSize(doc.file_size) ? ` · ${formatFileSize(doc.file_size)}` : ''}
                </p>
                {doc.document_number && (
                  <p className="text-[11px] text-black font-medium mt-0.5">
                    N° {doc.document_number}
                  </p>
                )}
              </div>

              <div className="p-3 min-h-[140px] flex items-center justify-center bg-[#f7f7f7]">
                {query.isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                ) : query.isError || !signedUrl ? (
                  <p className="text-xs text-red-600 text-center px-2">
                    Impossible de charger l'aperçu
                  </p>
                ) : isPdf ? (
                  <div className="text-center">
                    <FileText className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                    <p className="text-xs text-gray-500 mb-2">Document PDF</p>
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-black hover:underline uppercase tracking-wide"
                    >
                      Ouvrir le PDF
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ) : (
                  <a href={signedUrl} target="_blank" rel="noopener noreferrer" className="block w-full">
                    <img
                      src={signedUrl}
                      alt={label}
                      className="max-h-48 w-full object-contain bg-white border border-gray-200"
                    />
                  </a>
                )}
              </div>

              {signedUrl && (
                <div className="px-3 py-2 border-t border-gray-200 bg-white">
                  <a
                    href={signedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-black hover:underline uppercase tracking-wide"
                  >
                    Voir en plein écran
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
