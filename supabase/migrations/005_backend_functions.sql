-- DEALUP - Backend RPC functions, triggers & automation

-- ============================================================
-- NOTIFICATION HELPER (SECURITY DEFINER)
-- ============================================================
CREATE OR REPLACE FUNCTION create_notification(
  p_user_id UUID,
  p_type notification_type,
  p_title TEXT,
  p_body TEXT,
  p_data JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO notifications (user_id, type, title, body, data)
  VALUES (p_user_id, p_type, p_title, p_body, p_data)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- ============================================================
-- NOTIFY ON NEW MESSAGE
-- ============================================================
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv conversations%ROWTYPE;
  v_recipient UUID;
  v_preview TEXT;
BEGIN
  SELECT * INTO v_conv FROM conversations WHERE id = NEW.conversation_id;
  IF NOT FOUND THEN RETURN NEW; END IF;

  v_recipient := CASE
    WHEN v_conv.buyer_id = NEW.sender_id THEN v_conv.seller_id
    ELSE v_conv.buyer_id
  END;

  v_preview := LEFT(COALESCE(NEW.content, '[Image]'), 100);

  PERFORM create_notification(
    v_recipient,
    'message',
    'Nouveau message',
    v_preview,
    jsonb_build_object('conversation_id', NEW.conversation_id, 'message_id', NEW.id)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_message_notify ON messages;
CREATE TRIGGER on_message_notify
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION notify_new_message();

-- ============================================================
-- NOTIFY ADMINS ON KYC SUBMISSION
-- ============================================================
CREATE OR REPLACE FUNCTION notify_admins_on_kyc_pending()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin RECORD;
BEGIN
  IF NEW.verification_status = 'pending'
     AND (OLD.verification_status IS DISTINCT FROM 'pending') THEN
    FOR v_admin IN
      SELECT id FROM profiles WHERE role IN ('admin', 'moderator')
    LOOP
      PERFORM create_notification(
        v_admin.id,
        'admin',
        'Nouvelle vérification KYC',
        COALESCE(NEW.full_name, NEW.email) || ' a soumis une vérification.',
        jsonb_build_object('user_id', NEW.id)
      );
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_kyc_pending_notify ON profiles;
CREATE TRIGGER on_kyc_pending_notify
  AFTER UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION notify_admins_on_kyc_pending();

-- ============================================================
-- NOTIFY ADMINS ON NEW LISTING
-- ============================================================
CREATE OR REPLACE FUNCTION notify_admins_on_listing_pending()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin RECORD;
BEGIN
  IF NEW.status = 'pending' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'pending') THEN
    FOR v_admin IN
      SELECT id FROM profiles WHERE role IN ('admin', 'moderator')
    LOOP
      PERFORM create_notification(
        v_admin.id,
        'admin',
        'Annonce en modération',
        '"' || LEFT(NEW.title, 50) || '" en attente de validation.',
        jsonb_build_object('listing_id', NEW.id)
      );
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_listing_pending_notify ON listings;
CREATE TRIGGER on_listing_pending_notify
  AFTER INSERT OR UPDATE ON listings
  FOR EACH ROW EXECUTE FUNCTION notify_admins_on_listing_pending();

-- ============================================================
-- SYNC PROFILE FROM AUTH (email/phone confirmation)
-- ============================================================
CREATE OR REPLACE FUNCTION sync_profile_from_auth()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles SET
    email = COALESCE(NEW.email, profiles.email),
    phone = COALESCE(NEW.phone, profiles.phone),
    full_name = COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      profiles.full_name
    ),
    updated_at = NOW()
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_profile_from_auth();

-- ============================================================
-- ADMIN: REVIEW KYC
-- ============================================================
CREATE OR REPLACE FUNCTION review_kyc(
  p_user_id UUID,
  p_approved BOOLEAN,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_profile profiles%ROWTYPE;
  v_status verification_status;
BEGIN
  IF NOT is_admin_or_moderator(v_admin_id) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  v_status := CASE WHEN p_approved THEN 'verified'::verification_status ELSE 'rejected'::verification_status END;

  UPDATE profiles SET
    verification_status = v_status,
    kyc_reviewed_at = NOW(),
    kyc_rejection_reason = CASE WHEN p_approved THEN NULL ELSE p_rejection_reason END,
    updated_at = NOW()
  WHERE id = p_user_id
  RETURNING * INTO v_profile;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Utilisateur introuvable';
  END IF;

  PERFORM create_notification(
    p_user_id,
    CASE WHEN p_approved THEN 'kyc_approved' ELSE 'kyc_rejected' END,
    CASE WHEN p_approved THEN 'Vérification approuvée' ELSE 'Vérification rejetée' END,
    CASE WHEN p_approved
      THEN 'Votre identité a été vérifiée. Vous pouvez utiliser toutes les fonctionnalités.'
      ELSE 'Votre vérification a été rejetée. ' || COALESCE(p_rejection_reason, 'Veuillez resoumettre vos documents.')
    END,
    jsonb_build_object('approved', p_approved)
  );

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    CASE WHEN p_approved THEN 'kyc_approved' ELSE 'kyc_rejected' END,
    'profile',
    p_user_id,
    jsonb_build_object('rejection_reason', p_rejection_reason)
  );

  RETURN v_profile;
END;
$$;

-- ============================================================
-- ADMIN: MODERATE LISTING
-- ============================================================
CREATE OR REPLACE FUNCTION moderate_listing(
  p_listing_id UUID,
  p_approved BOOLEAN,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS listings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_listing listings%ROWTYPE;
BEGIN
  IF NOT is_admin_or_moderator(v_admin_id) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  IF p_approved THEN
    UPDATE listings SET
      status = 'approved',
      published_at = NOW(),
      moderated_by = v_admin_id,
      moderated_at = NOW(),
      rejection_reason = NULL,
      updated_at = NOW()
    WHERE id = p_listing_id
    RETURNING * INTO v_listing;
  ELSE
    UPDATE listings SET
      status = 'rejected',
      moderated_by = v_admin_id,
      moderated_at = NOW(),
      rejection_reason = p_rejection_reason,
      updated_at = NOW()
    WHERE id = p_listing_id
    RETURNING * INTO v_listing;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Annonce introuvable';
  END IF;

  PERFORM create_notification(
    v_listing.seller_id,
    CASE WHEN p_approved THEN 'listing_approved' ELSE 'listing_rejected' END,
    CASE WHEN p_approved THEN 'Annonce approuvée' ELSE 'Annonce rejetée' END,
    CASE WHEN p_approved
      THEN 'Votre annonce "' || LEFT(v_listing.title, 50) || '" est maintenant visible.'
      ELSE 'Votre annonce a été rejetée. ' || COALESCE(p_rejection_reason, '')
    END,
    jsonb_build_object('listing_id', p_listing_id)
  );

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    CASE WHEN p_approved THEN 'listing_approved' ELSE 'listing_rejected' END,
    'listing',
    p_listing_id,
    jsonb_build_object('rejection_reason', p_rejection_reason)
  );

  RETURN v_listing;
END;
$$;

-- ============================================================
-- ADMIN: SUSPEND USER
-- ============================================================
CREATE OR REPLACE FUNCTION suspend_user(p_user_id UUID)
RETURNS profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_profile profiles%ROWTYPE;
BEGIN
  IF NOT is_admin_or_moderator(v_admin_id) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  UPDATE profiles SET
    verification_status = 'suspended',
    updated_at = NOW()
  WHERE id = p_user_id
  RETURNING * INTO v_profile;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Utilisateur introuvable';
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'user_suspended', 'profile', p_user_id, '{}');

  PERFORM create_notification(
    p_user_id,
    'system',
    'Compte suspendu',
    'Votre compte a été suspendu. Contactez le support pour plus d''informations.',
    jsonb_build_object('suspended', true)
  );

  RETURN v_profile;
END;
$$;

-- ============================================================
-- ADMIN: RESOLVE REPORT
-- ============================================================
CREATE OR REPLACE FUNCTION resolve_report(
  p_report_id UUID,
  p_status report_status,
  p_notes TEXT DEFAULT NULL
)
RETURNS reports
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_report reports%ROWTYPE;
BEGIN
  IF NOT is_admin_or_moderator(v_admin_id) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  UPDATE reports SET
    status = p_status,
    resolved_by = v_admin_id,
    resolution_notes = p_notes,
    resolved_at = NOW()
  WHERE id = p_report_id
  RETURNING * INTO v_report;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Signalement introuvable';
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    'report_resolved',
    'report',
    p_report_id,
    jsonb_build_object('status', p_status, 'notes', p_notes)
  );

  RETURN v_report;
END;
$$;

-- ============================================================
-- ADMIN: GET STATS
-- ============================================================
CREATE OR REPLACE FUNCTION get_admin_stats()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  RETURN json_build_object(
    'total_users', (SELECT COUNT(*) FROM profiles),
    'verified_users', (SELECT COUNT(*) FROM profiles WHERE verification_status = 'verified'),
    'pending_kyc', (SELECT COUNT(*) FROM profiles WHERE verification_status = 'pending'),
    'total_listings', (SELECT COUNT(*) FROM listings),
    'pending_listings', (SELECT COUNT(*) FROM listings WHERE status = 'pending'),
    'approved_listings', (SELECT COUNT(*) FROM listings WHERE status = 'approved'),
    'total_conversations', (SELECT COUNT(*) FROM conversations),
    'pending_reports', (SELECT COUNT(*) FROM reports WHERE status = 'pending')
  );
END;
$$;

-- ============================================================
-- SEARCH LISTINGS (full-text + filters)
-- ============================================================
CREATE OR REPLACE FUNCTION search_listings(
  p_search TEXT DEFAULT NULL,
  p_category_id UUID DEFAULT NULL,
  p_listing_type listing_type DEFAULT NULL,
  p_condition listing_condition DEFAULT NULL,
  p_min_price DECIMAL DEFAULT NULL,
  p_max_price DECIMAL DEFAULT NULL,
  p_city TEXT DEFAULT NULL,
  p_sort_by TEXT DEFAULT 'newest',
  p_page INT DEFAULT 1,
  p_limit INT DEFAULT 20
)
RETURNS TABLE (
  listing JSON,
  total_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_offset INT := GREATEST((p_page - 1) * p_limit, 0);
  v_total BIGINT;
BEGIN
  SELECT COUNT(*) INTO v_total
  FROM listings l
  WHERE l.status = 'approved'
    AND l.is_available = true
    AND (p_category_id IS NULL OR l.category_id = p_category_id)
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (p_min_price IS NULL OR l.price >= p_min_price)
    AND (p_max_price IS NULL OR l.price <= p_max_price)
    AND (p_city IS NULL OR l.city ILIKE '%' || p_city || '%')
    AND (
      p_search IS NULL OR p_search = ''
      OR l.title ILIKE '%' || p_search || '%'
      OR l.description ILIKE '%' || p_search || '%'
    );

  RETURN QUERY
  SELECT
    json_build_object(
      'id', l.id,
      'seller_id', l.seller_id,
      'category_id', l.category_id,
      'title', l.title,
      'description', l.description,
      'price', l.price,
      'currency', l.currency,
      'listing_type', l.listing_type,
      'condition', l.condition,
      'status', l.status,
      'location', l.location,
      'city', l.city,
      'views_count', l.views_count,
      'favorites_count', l.favorites_count,
      'created_at', l.created_at,
      'category', (SELECT row_to_json(c) FROM categories c WHERE c.id = l.category_id),
      'seller', (SELECT row_to_json(s) FROM (
        SELECT id, full_name, avatar_url, verification_status, city FROM profiles WHERE id = l.seller_id
      ) s),
      'images', (SELECT COALESCE(json_agg(row_to_json(i)), '[]'::json) FROM listing_images i WHERE i.listing_id = l.id)
    ) AS listing,
    v_total AS total_count
  FROM listings l
  WHERE l.status = 'approved'
    AND l.is_available = true
    AND (p_category_id IS NULL OR l.category_id = p_category_id)
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (p_min_price IS NULL OR l.price >= p_min_price)
    AND (p_max_price IS NULL OR l.price <= p_max_price)
    AND (p_city IS NULL OR l.city ILIKE '%' || p_city || '%')
    AND (
      p_search IS NULL OR p_search = ''
      OR l.title ILIKE '%' || p_search || '%'
      OR l.description ILIKE '%' || p_search || '%'
    )
  ORDER BY
    CASE WHEN p_sort_by = 'price_asc' THEN l.price END ASC,
    CASE WHEN p_sort_by = 'price_desc' THEN l.price END DESC,
    CASE WHEN p_sort_by = 'popular' THEN l.views_count END DESC,
    l.created_at DESC
  LIMIT p_limit OFFSET v_offset;
END;
$$;

-- ============================================================
-- MARK MESSAGES READ (batch)
-- ============================================================
CREATE OR REPLACE FUNCTION mark_conversation_read(p_conversation_id UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_count INT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM conversations
    WHERE id = p_conversation_id
    AND (buyer_id = v_user_id OR seller_id = v_user_id)
  ) THEN
    RAISE EXCEPTION 'Conversation introuvable';
  END IF;

  UPDATE messages SET
    is_read = true,
    read_at = NOW()
  WHERE conversation_id = p_conversation_id
    AND sender_id != v_user_id
    AND is_read = false;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ============================================================
-- GRANTS
-- ============================================================
GRANT EXECUTE ON FUNCTION increment_listing_views(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION is_verified(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION is_admin_or_moderator(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION review_kyc(UUID, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION moderate_listing(UUID, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION suspend_user(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION resolve_report(UUID, report_status, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION search_listings(TEXT, UUID, listing_type, listing_condition, DECIMAL, DECIMAL, TEXT, TEXT, INT, INT) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION mark_conversation_read(UUID) TO authenticated;
