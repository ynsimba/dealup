-- P3 Security fixes: offres, RPC sponsorisées, storage messages, profils, limites

-- ============================================================
-- PRICE OFFERS: machine à états + colonnes immuables
-- ============================================================
CREATE OR REPLACE FUNCTION protect_price_offer_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_admin_or_moderator(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.buyer_id := OLD.buyer_id;
  NEW.seller_id := OLD.seller_id;
  NEW.listing_id := OLD.listing_id;
  NEW.amount := OLD.amount;
  NEW.currency := OLD.currency;
  NEW.created_at := OLD.created_at;

  IF auth.uid() = OLD.buyer_id THEN
    IF OLD.status <> 'pending' THEN
      RAISE EXCEPTION 'Cette offre ne peut plus être modifiée';
    END IF;
    IF NEW.status <> 'withdrawn' THEN
      RAISE EXCEPTION 'L''acheteur ne peut que retirer une offre en attente';
    END IF;
    NEW.counter_amount := NULL;
    NEW.responded_at := NOW();
    RETURN NEW;
  END IF;

  IF auth.uid() = OLD.seller_id THEN
    IF OLD.status <> 'pending' THEN
      RAISE EXCEPTION 'Cette offre a déjà reçu une réponse';
    END IF;
    IF NEW.status NOT IN ('accepted', 'rejected', 'countered') THEN
      RAISE EXCEPTION 'Réponse vendeur invalide';
    END IF;
    IF NEW.status = 'countered' THEN
      IF NEW.counter_amount IS NULL OR NEW.counter_amount <= 0 THEN
        RAISE EXCEPTION 'Montant de contre-offre invalide';
      END IF;
    ELSE
      NEW.counter_amount := NULL;
    END IF;
    NEW.responded_at := NOW();
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Modification d''offre non autorisée';
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_price_offer_update ON price_offers;
CREATE TRIGGER trg_protect_price_offer_update
  BEFORE UPDATE ON price_offers
  FOR EACH ROW
  EXECUTE FUNCTION protect_price_offer_update();

-- ============================================================
-- PROFILES: ne pas exposer vendeurs avec annonces pending
-- ============================================================
DROP POLICY IF EXISTS "Anyone can view sellers of approved listings" ON profiles;
CREATE POLICY "Anyone can view sellers of approved listings"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings l
      WHERE l.seller_id = profiles.id
        AND l.status = 'approved'
    )
  );

-- ============================================================
-- RPC SPONSORISÉES: JSON filtré (sans PII)
-- ============================================================
DROP FUNCTION IF EXISTS get_sponsored_listings(INT);

CREATE OR REPLACE FUNCTION get_sponsored_listings(p_limit INT DEFAULT 8)
RETURNS TABLE (listing JSON)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit INT := LEAST(GREATEST(COALESCE(p_limit, 8), 1), 50);
BEGIN
  RETURN QUERY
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
    'is_sponsored', l.is_sponsored,
    'views_count', CASE
      WHEN can_view_listing_views(l.seller_id) THEN l.views_count
      ELSE 0
    END,
    'favorites_count', l.favorites_count,
    'created_at', l.created_at,
    'published_at', l.published_at,
    'category', (SELECT row_to_json(c) FROM categories c WHERE c.id = l.category_id),
    'seller', (SELECT row_to_json(s) FROM (
      SELECT id, full_name, avatar_url, verification_status, city, average_rating, review_count
      FROM profiles WHERE id = l.seller_id
    ) s),
    'images', (SELECT COALESCE(json_agg(row_to_json(i)), '[]'::json) FROM listing_images i WHERE i.listing_id = l.id)
  ) AS listing
  FROM listings l
  WHERE l.status = 'approved'
    AND l.is_available = true
    AND l.is_sponsored = true
    AND (l.sponsored_until IS NULL OR l.sponsored_until > NOW())
  ORDER BY l.sponsored_sort_order DESC, l.published_at DESC NULLS LAST
  LIMIT v_limit;
END;
$$;

GRANT EXECUTE ON FUNCTION get_sponsored_listings(INT) TO anon, authenticated;

GRANT EXECUTE ON FUNCTION admin_set_listing_sponsored(UUID, BOOLEAN, TIMESTAMPTZ, INT) TO authenticated;

-- ============================================================
-- SEARCH LISTINGS: plafond p_limit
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
RETURNS TABLE (listing JSON, total_count BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_limit INT := LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100);
  v_page INT := GREATEST(COALESCE(p_page, 1), 1);
  v_offset INT := (v_page - 1) * v_limit;
  v_total BIGINT;
BEGIN
  SELECT COUNT(*) INTO v_total
  FROM listings l
  WHERE l.status = 'approved' AND l.is_available = true
    AND (p_category_id IS NULL OR l.category_id = p_category_id)
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (p_min_price IS NULL OR l.price >= p_min_price)
    AND (p_max_price IS NULL OR l.price <= p_max_price)
    AND (p_city IS NULL OR l.city ILIKE '%' || p_city || '%')
    AND (p_search IS NULL OR p_search = '' OR l.title ILIKE '%' || p_search || '%' OR l.description ILIKE '%' || p_search || '%');

  RETURN QUERY
  SELECT
    json_build_object(
      'id', l.id, 'seller_id', l.seller_id, 'category_id', l.category_id,
      'title', l.title, 'description', l.description, 'price', l.price,
      'currency', l.currency, 'listing_type', l.listing_type, 'condition', l.condition,
      'status', l.status, 'location', l.location, 'city', l.city,
      'is_sponsored', l.is_sponsored,
      'views_count', CASE WHEN can_view_listing_views(l.seller_id) THEN l.views_count ELSE 0 END,
      'favorites_count', l.favorites_count, 'created_at', l.created_at,
      'category', (SELECT row_to_json(c) FROM categories c WHERE c.id = l.category_id),
      'seller', (SELECT row_to_json(s) FROM (
        SELECT id, full_name, avatar_url, verification_status, city, average_rating, review_count
        FROM profiles WHERE id = l.seller_id
      ) s),
      'images', (SELECT COALESCE(json_agg(row_to_json(i)), '[]'::json) FROM listing_images i WHERE i.listing_id = l.id)
    ),
    v_total
  FROM listings l
  WHERE l.status = 'approved' AND l.is_available = true
    AND (p_category_id IS NULL OR l.category_id = p_category_id)
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_condition IS NULL OR l.condition = p_condition)
    AND (p_min_price IS NULL OR l.price >= p_min_price)
    AND (p_max_price IS NULL OR l.price <= p_max_price)
    AND (p_city IS NULL OR l.city ILIKE '%' || p_city || '%')
    AND (p_search IS NULL OR p_search = '' OR l.title ILIKE '%' || p_search || '%' OR l.description ILIKE '%' || p_search || '%')
  ORDER BY
    CASE WHEN l.is_sponsored = true AND (l.sponsored_until IS NULL OR l.sponsored_until > NOW()) THEN 0 ELSE 1 END,
    l.sponsored_sort_order DESC,
    CASE WHEN p_sort_by = 'price_asc' THEN l.price END ASC NULLS LAST,
    CASE WHEN p_sort_by = 'price_desc' THEN l.price END DESC NULLS LAST,
    CASE WHEN p_sort_by = 'popular' THEN l.views_count END DESC NULLS LAST,
    l.created_at DESC
  LIMIT v_limit OFFSET v_offset;
END;
$$;

-- ============================================================
-- STORAGE MESSAGES: chemins par conversation + participants
-- ============================================================
DROP POLICY IF EXISTS "Verified users can upload message images" ON storage.objects;
DROP POLICY IF EXISTS "Conversation participants can view message images" ON storage.objects;

CREATE POLICY "Conversation participants can upload message images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'messages'
    AND is_verified(auth.uid())
    AND auth.uid()::text = (storage.foldername(name))[2]
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id::text = (storage.foldername(name))[1]
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

CREATE POLICY "Conversation participants can view message images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'messages'
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id::text = (storage.foldername(name))[1]
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

CREATE POLICY "Conversation participants can delete message images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'messages'
    AND auth.uid()::text = (storage.foldername(name))[2]
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id::text = (storage.foldername(name))[1]
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- Path attendu: {conversation_id}/{uploader_id}/{filename}

CREATE OR REPLACE FUNCTION is_message_storage_path_allowed(p_path TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conversation_id UUID;
  v_uploader_id UUID;
  v_parts TEXT[];
BEGIN
  v_parts := string_to_array(p_path, '/');
  IF array_length(v_parts, 1) < 3 THEN
    RETURN false;
  END IF;

  BEGIN
    v_conversation_id := v_parts[1]::uuid;
    v_uploader_id := v_parts[2]::uuid;
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = v_conversation_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
      AND v_uploader_id = auth.uid()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION is_message_storage_path_allowed(TEXT) TO authenticated;
