-- P1 Security: public profiles, admin-only PII, views redaction, rate limiting

-- ============================================================
-- PUBLIC PROFILE VIEW (safe columns only)
-- ============================================================
CREATE OR REPLACE VIEW profiles_public AS
SELECT
  id,
  full_name,
  avatar_url,
  verification_status,
  city,
  is_online
FROM profiles;

GRANT SELECT ON profiles_public TO anon, authenticated;

-- ============================================================
-- PROFILES: restrict row visibility and column access
-- ============================================================
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON profiles;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (is_admin_or_moderator(auth.uid()));

CREATE POLICY "Anyone can view sellers of approved listings"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings l
      WHERE l.seller_id = profiles.id
        AND l.status = 'approved'
    )
  );

CREATE POLICY "Conversation participants can view each other"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE (c.buyer_id = profiles.id OR c.seller_id = profiles.id)
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

REVOKE ALL ON profiles FROM anon, authenticated;

GRANT SELECT (
  id, full_name, avatar_url, verification_status, city, is_online
) ON profiles TO anon, authenticated;

GRANT INSERT (
  id, email, full_name, avatar_url, phone
) ON profiles TO authenticated;

GRANT UPDATE (
  full_name, phone, avatar_url, bio, address, city, country,
  latitude, longitude, verification_status, kyc_submitted_at,
  is_online, last_seen_at, email
) ON profiles TO authenticated;

-- ============================================================
-- LISTING VIEWS: visibility helper + rate limiting
-- ============================================================
CREATE OR REPLACE FUNCTION can_view_listing_views(p_seller_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    is_admin_or_moderator(auth.uid())
    OR (auth.uid() IS NOT NULL AND auth.uid() = p_seller_id);
$$;

CREATE TABLE IF NOT EXISTS listing_view_throttle (
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  viewer_key TEXT NOT NULL,
  last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (listing_id, viewer_key)
);

CREATE INDEX IF NOT EXISTS idx_listing_view_throttle_last_viewed
  ON listing_view_throttle (last_viewed_at);

ALTER TABLE listing_view_throttle ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION increment_listing_views(listing_uuid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_viewer_key TEXT;
  v_last TIMESTAMPTZ;
  v_cooldown INTERVAL := INTERVAL '1 hour';
  v_headers JSON;
BEGIN
  IF listing_uuid IS NULL THEN
    RETURN;
  END IF;

  BEGIN
    v_headers := NULLIF(current_setting('request.headers', true), '')::json;
  EXCEPTION
    WHEN OTHERS THEN
      v_headers := NULL;
  END;

  v_viewer_key := COALESCE(
    auth.uid()::text,
    'anon:' || COALESCE(
      NULLIF(TRIM(SPLIT_PART(COALESCE(
        v_headers->>'x-real-ip',
        v_headers->>'x-forwarded-for',
        ''
      ), ',', 1)), ''),
      'unknown'
    )
  );

  SELECT last_viewed_at INTO v_last
  FROM listing_view_throttle
  WHERE listing_id = listing_uuid
    AND viewer_key = v_viewer_key;

  IF v_last IS NOT NULL AND v_last > NOW() - v_cooldown THEN
    RETURN;
  END IF;

  INSERT INTO listing_view_throttle (listing_id, viewer_key, last_viewed_at)
  VALUES (listing_uuid, v_viewer_key, NOW())
  ON CONFLICT (listing_id, viewer_key)
  DO UPDATE SET last_viewed_at = EXCLUDED.last_viewed_at;

  UPDATE listings
  SET views_count = views_count + 1
  WHERE id = listing_uuid
    AND status = 'approved';
END;
$$;

-- ============================================================
-- SEARCH LISTINGS: redact views_count for non-owners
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
      'views_count', CASE
        WHEN can_view_listing_views(l.seller_id) THEN l.views_count
        ELSE 0
      END,
      'favorites_count', l.favorites_count,
      'created_at', l.created_at,
      'category', (SELECT row_to_json(c) FROM categories c WHERE c.id = l.category_id),
      'seller', (SELECT row_to_json(s) FROM (
        SELECT id, full_name, avatar_url, verification_status, city
        FROM profiles WHERE id = l.seller_id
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
-- ADMIN RPCs (full PII, admin-only)
-- ============================================================
CREATE OR REPLACE FUNCTION get_my_profile()
RETURNS profiles
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile profiles%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;

  SELECT * INTO v_profile FROM profiles WHERE id = auth.uid();
  RETURN v_profile;
END;
$$;

CREATE OR REPLACE FUNCTION get_admin_users(p_search TEXT DEFAULT NULL)
RETURNS SETOF profiles
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  RETURN QUERY
  SELECT p.*
  FROM profiles p
  WHERE p_search IS NULL OR TRIM(p_search) = ''
    OR p.full_name ILIKE '%' || TRIM(p_search) || '%'
    OR p.email ILIKE '%' || TRIM(p_search) || '%'
    OR p.phone ILIKE '%' || TRIM(p_search) || '%'
  ORDER BY p.created_at DESC
  LIMIT 100;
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
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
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

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION get_pending_kyc_users()
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  RETURN COALESCE((
    SELECT json_agg(row_data ORDER BY sort_key ASC NULLS LAST)
    FROM (
      SELECT
        p.kyc_submitted_at AS sort_key,
        (
          to_jsonb(p) || jsonb_build_object(
            'kyc_documents', COALESCE((
              SELECT json_agg(to_jsonb(d) ORDER BY d.created_at)
              FROM kyc_documents d
              WHERE d.user_id = p.id
            ), '[]'::json)
          )
        )::json AS row_data
      FROM profiles p
      WHERE p.verification_status = 'pending'
    ) pending_rows
  ), '[]'::json);
END;
$$;

CREATE OR REPLACE FUNCTION get_admin_reports()
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  RETURN COALESCE((
    SELECT json_agg(row_data ORDER BY sort_key DESC)
    FROM (
      SELECT
        r.created_at AS sort_key,
        (
          to_jsonb(r) || jsonb_build_object(
            'reporter', (SELECT to_jsonb(p) FROM profiles p WHERE p.id = r.reporter_id),
            'reported_user', (SELECT to_jsonb(p) FROM profiles p WHERE p.id = r.reported_user_id),
            'reported_listing', (SELECT to_jsonb(l) FROM listings l WHERE l.id = r.reported_listing_id)
          )
        )::json AS row_data
      FROM reports r
    ) report_rows
  ), '[]'::json);
END;
$$;

CREATE OR REPLACE FUNCTION admin_listing_to_json(l listings)
RETURNS JSON
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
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
    'latitude', l.latitude,
    'longitude', l.longitude,
    'contact_phone', l.contact_phone,
    'contact_email', l.contact_email,
    'is_available', l.is_available,
    'availability_status', l.availability_status,
    'delivery_option', l.delivery_option,
    'views_count', l.views_count,
    'favorites_count', l.favorites_count,
    'rejection_reason', l.rejection_reason,
    'moderated_by', l.moderated_by,
    'moderated_at', l.moderated_at,
    'published_at', l.published_at,
    'created_at', l.created_at,
    'updated_at', l.updated_at,
    'is_flash_sale', l.is_flash_sale,
    'flash_sale_ends_at', l.flash_sale_ends_at,
    'flash_sale_badge', l.flash_sale_badge,
    'flash_sale_sort_order', l.flash_sale_sort_order,
    'is_promo_super_deal', l.is_promo_super_deal,
    'is_promo_top_trend', l.is_promo_top_trend,
    'promo_super_deal_sort_order', l.promo_super_deal_sort_order,
    'promo_top_trend_sort_order', l.promo_top_trend_sort_order,
    'promo_super_deal_discount', l.promo_super_deal_discount,
    'category', (SELECT row_to_json(c) FROM categories c WHERE c.id = l.category_id),
    'seller', (SELECT row_to_json(s) FROM (
      SELECT id, full_name, email, phone, verification_status, city
      FROM profiles WHERE id = l.seller_id
    ) s),
    'images', (SELECT COALESCE(json_agg(row_to_json(i) ORDER BY i.sort_order), '[]'::json)
               FROM listing_images i WHERE i.listing_id = l.id)
  );
$$;

CREATE OR REPLACE FUNCTION get_admin_listings(p_status TEXT DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  IF p_status = 'pending' THEN
    RETURN COALESCE((
      SELECT json_agg(admin_listing_to_json(l) ORDER BY l.created_at ASC)
      FROM listings l
      WHERE l.status = 'pending'
    ), '[]'::json);
  END IF;

  RETURN COALESCE((
    SELECT json_agg(admin_listing_to_json(l) ORDER BY l.created_at DESC)
    FROM listings l
    WHERE p_status IS NULL OR p_status = 'all' OR l.status::text = p_status
    LIMIT 100
  ), '[]'::json);
END;
$$;

CREATE OR REPLACE FUNCTION get_admin_flash_sale_candidates()
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  RETURN COALESCE((
    SELECT json_agg(admin_listing_to_json(l) ORDER BY l.created_at DESC)
    FROM listings l
    WHERE l.status = 'approved'
      AND l.is_flash_sale = false
    LIMIT 50
  ), '[]'::json);
END;
$$;

CREATE OR REPLACE FUNCTION get_admin_promo_listings(
  p_feature TEXT,
  p_enabled BOOLEAN DEFAULT true,
  p_limit INT DEFAULT 50
)
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  IF p_feature NOT IN ('super_deal', 'top_trend') THEN
    RAISE EXCEPTION 'Type de promotion invalide';
  END IF;

  IF p_feature = 'super_deal' THEN
    RETURN COALESCE((
      SELECT json_agg(admin_listing_to_json(l) ORDER BY l.promo_super_deal_sort_order DESC, l.published_at DESC)
      FROM listings l
      WHERE l.status = 'approved'
        AND l.is_promo_super_deal = p_enabled
      LIMIT p_limit
    ), '[]'::json);
  END IF;

  RETURN COALESCE((
    SELECT json_agg(admin_listing_to_json(l) ORDER BY l.promo_top_trend_sort_order DESC, l.published_at DESC)
    FROM listings l
    WHERE l.status = 'approved'
      AND l.is_promo_top_trend = p_enabled
    LIMIT p_limit
  ), '[]'::json);
END;
$$;

-- ============================================================
-- GRANTS
-- ============================================================
GRANT EXECUTE ON FUNCTION can_view_listing_views(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_my_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_users(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_user_detail(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_pending_kyc_users() TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_reports() TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_listings(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_flash_sale_candidates() TO authenticated;
GRANT EXECUTE ON FUNCTION get_admin_promo_listings(TEXT, BOOLEAN, INT) TO authenticated;
