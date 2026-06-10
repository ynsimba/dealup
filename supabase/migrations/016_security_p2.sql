-- P2 Security: KYC admin access audit logs

CREATE OR REPLACE FUNCTION log_admin_kyc_access(
  p_target_user_id UUID DEFAULT NULL,
  p_document_id UUID DEFAULT NULL,
  p_storage_path TEXT DEFAULT NULL,
  p_action TEXT DEFAULT 'kyc_document_view'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
BEGIN
  IF NOT is_admin_or_moderator(v_admin_id) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    COALESCE(NULLIF(TRIM(p_action), ''), 'kyc_document_view'),
    'kyc_document',
    COALESCE(p_document_id, p_target_user_id),
    jsonb_build_object(
      'target_user_id', p_target_user_id,
      'document_id', p_document_id,
      'storage_path', p_storage_path
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION get_admin_user_detail(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSON;
  v_admin_id UUID := auth.uid();
BEGIN
  IF NOT is_admin_or_moderator(v_admin_id) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  SELECT (
    to_jsonb(p) || jsonb_build_object(
      'kyc_documents', COALESCE((
        SELECT json_agg(to_jsonb(d) ORDER BY d.created_at)
        FROM kyc_documents d
        WHERE d.user_id = p.id
      ), '[]'::json)
    )
  )::json
  INTO v_result
  FROM profiles p
  WHERE p.id = p_user_id;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Utilisateur introuvable';
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    'admin_user_detail_view',
    'profile',
    p_user_id,
    jsonb_build_object(
      'has_kyc_documents', jsonb_array_length(COALESCE(v_result->'kyc_documents', '[]'::json)) > 0
    )
  );

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION log_admin_kyc_access(UUID, UUID, TEXT, TEXT) TO authenticated;
