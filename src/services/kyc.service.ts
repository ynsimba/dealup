import { supabase, STORAGE_BUCKETS } from '@/lib/supabase'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'
import { validateUploadFile } from '@/lib/upload-validation'
import type { KycDocument, KycDocumentType, Profile, VerificationStatus } from '@/types'

export interface PendingKycUser extends Profile {
  kyc_documents: KycDocument[]
}

export const kycService = {
  async submitKyc(
    userId: string,
    data: {
      full_name: string
      phone: string
      country: string
      address: string
      city: string
    }
  ) {
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: data.full_name,
        phone: data.phone,
        country: data.country,
        address: data.address,
        city: data.city,
        verification_status: 'pending' as VerificationStatus,
        kyc_submitted_at: new Date().toISOString(),
      })
      .eq('id', userId)
    if (error) throw error

    const { data: profile, error: profileError } = await supabase.rpc('get_my_profile')
    if (profileError) throw profileError
    return profile as Profile
  },

  async uploadDocument(
    userId: string,
    file: File,
    documentType: KycDocumentType,
    documentNumber?: string | null
  ) {
    const { extension, mimeType } = await validateUploadFile(file, 'kyc')
    const path = `${userId}/${documentType}_${Date.now()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.kyc)
      .upload(path, file, { contentType: mimeType })
    if (uploadError) throw uploadError

    const { data: urlData } = supabase.storage.from(STORAGE_BUCKETS.kyc).getPublicUrl(path)

    const { data, error } = await supabase
      .from('kyc_documents')
      .insert({
        user_id: userId,
        document_type: documentType,
        document_number:
          documentType !== 'selfie' ? documentNumber?.trim() || null : null,
        storage_path: path,
        url: urlData.publicUrl,
        file_name: file.name,
        file_size: file.size,
        mime_type: mimeType,
      })
      .select()
      .single()
    if (error) throw error
    return data as KycDocument
  },

  async getDocuments(userId: string) {
    const { data, error } = await supabase
      .from('kyc_documents')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as KycDocument[]
  },

  async getSignedDocumentUrl(
    storagePath: string,
    options?: {
      expiresIn?: number
      targetUserId?: string
      documentId?: string
    }
  ) {
    const { error: logError } = await supabase.rpc('log_admin_kyc_access', {
      p_target_user_id: options?.targetUserId ?? null,
      p_document_id: options?.documentId ?? null,
      p_storage_path: storagePath,
      p_action: 'kyc_document_view',
    })
    if (logError) throw logError

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKETS.kyc)
      .createSignedUrl(storagePath, options?.expiresIn ?? 3600)
    if (error) throw error
    return data.signedUrl
  },

  async getPendingKycUsers(): Promise<PendingKycUser[]> {
    const { data, error } = await supabase.rpc('get_pending_kyc_users')
    if (error) throw error
    return (data ?? []) as PendingKycUser[]
  },

  async reviewKyc(userId: string, approved: boolean, rejectionReason?: string) {
    const { data, error } = await supabase.rpc('review_kyc', {
      p_user_id: userId,
      p_approved: approved,
      p_rejection_reason: rejectionReason ?? null,
    })

    if (!error) return data as Profile

    throw new Error(getSupabaseErrorMessage(error))
  },
}
