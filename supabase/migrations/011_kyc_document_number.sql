-- Numéro de pièce d'identité sur les documents KYC
ALTER TABLE kyc_documents
  ADD COLUMN IF NOT EXISTS document_number TEXT;

COMMENT ON COLUMN kyc_documents.document_number IS 'Numéro CNI, passeport ou permis (hors selfie)';
