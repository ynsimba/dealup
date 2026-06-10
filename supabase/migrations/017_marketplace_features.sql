-- DEALUP: profil vendeur, avis, offres, alertes, sponsorisées, push, RGPD, brouillons

-- ============================================================
-- ENUMS
-- ============================================================
DO $$ BEGIN
  CREATE TYPE offer_status AS ENUM ('pending', 'accepted', 'rejected', 'countered', 'withdrawn', 'expired');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'offer';
ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'search_alert';
ALTER TYPE notification_type ADD VALUE IF NOT EXISTS 'review';

-- ============================================================
-- PROFILES: réputation
-- ============================================================
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS average_rating DECIMAL(3, 2) DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS review_count INT DEFAULT 0 NOT NULL;

-- bio visible publiquement pour vendeurs
GRANT SELECT (bio, average_rating, review_count, created_at) ON profiles TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view sellers of approved listings" ON profiles;
CREATE POLICY "Anyone can view sellers of approved listings"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings l
      WHERE l.seller_id = profiles.id
        AND l.status IN ('approved', 'pending')
    )
  );

CREATE OR REPLACE VIEW profiles_public AS
SELECT
  id,
  full_name,
  avatar_url,
  bio,
  verification_status,
  city,
  is_online,
  average_rating,
  review_count,
  created_at
FROM profiles;

-- ============================================================
-- LISTINGS: sponsorisées + brouillons
-- ============================================================
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS is_sponsored BOOLEAN DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS sponsored_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sponsored_sort_order INT DEFAULT 0 NOT NULL;

CREATE OR REPLACE FUNCTION protect_listing_moderation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_admin_or_moderator(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'draft' THEN
      NEW.published_at := NULL;
      NEW.moderated_by := NULL;
      NEW.moderated_at := NULL;
      NEW.rejection_reason := NULL;
    ELSE
      NEW.status := 'pending';
      NEW.published_at := NULL;
      NEW.moderated_by := NULL;
      NEW.moderated_at := NULL;
      NEW.rejection_reason := NULL;
    END IF;
    NEW.is_flash_sale := false;
    NEW.flash_sale_ends_at := NULL;
    NEW.flash_sale_badge := NULL;
    NEW.flash_sale_sort_order := 0;
    NEW.is_promo_super_deal := false;
    NEW.is_promo_top_trend := false;
    NEW.promo_super_deal_sort_order := 0;
    NEW.promo_top_trend_sort_order := 0;
    NEW.promo_super_deal_discount := NULL;
    NEW.is_sponsored := false;
    NEW.sponsored_until := NULL;
    NEW.sponsored_sort_order := 0;
    RETURN NEW;
  END IF;

  IF OLD.status = 'draft' AND NEW.status = 'pending' THEN
    NEW.published_at := NULL;
  ELSIF OLD.status <> 'draft' OR NEW.status <> 'draft' THEN
    NEW.status := OLD.status;
    NEW.published_at := OLD.published_at;
    NEW.moderated_by := OLD.moderated_by;
    NEW.moderated_at := OLD.moderated_at;
    NEW.rejection_reason := OLD.rejection_reason;
  END IF;

  NEW.views_count := OLD.views_count;
  NEW.favorites_count := OLD.favorites_count;
  NEW.is_flash_sale := OLD.is_flash_sale;
  NEW.flash_sale_ends_at := OLD.flash_sale_ends_at;
  NEW.flash_sale_badge := OLD.flash_sale_badge;
  NEW.flash_sale_sort_order := OLD.flash_sale_sort_order;
  NEW.is_promo_super_deal := OLD.is_promo_super_deal;
  NEW.is_promo_top_trend := OLD.is_promo_top_trend;
  NEW.promo_super_deal_sort_order := OLD.promo_super_deal_sort_order;
  NEW.promo_top_trend_sort_order := OLD.promo_top_trend_sort_order;
  NEW.promo_super_deal_discount := OLD.promo_super_deal_discount;
  NEW.is_sponsored := OLD.is_sponsored;
  NEW.sponsored_until := OLD.sponsored_until;
  NEW.sponsored_sort_order := OLD.sponsored_sort_order;

  RETURN NEW;
END;
$$;

-- ============================================================
-- AVIS VENDEURS
-- ============================================================
CREATE TABLE IF NOT EXISTS seller_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT seller_reviews_unique_listing UNIQUE (reviewer_id, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_seller_reviews_seller ON seller_reviews(seller_id, created_at DESC);

ALTER TABLE seller_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read seller reviews"
  ON seller_reviews FOR SELECT USING (true);

CREATE POLICY "Verified users can create reviews"
  ON seller_reviews FOR INSERT
  WITH CHECK (
    auth.uid() = reviewer_id
    AND reviewer_id <> seller_id
    AND EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.verification_status = 'verified'
    )
  );

CREATE POLICY "Reviewers can update own reviews"
  ON seller_reviews FOR UPDATE USING (auth.uid() = reviewer_id);

CREATE POLICY "Reviewers can delete own reviews"
  ON seller_reviews FOR DELETE USING (auth.uid() = reviewer_id);

CREATE OR REPLACE FUNCTION refresh_seller_rating(p_seller_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles SET
    average_rating = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 2) FROM seller_reviews WHERE seller_id = p_seller_id
    ), 0),
    review_count = (SELECT COUNT(*)::int FROM seller_reviews WHERE seller_id = p_seller_id)
  WHERE id = p_seller_id;
END;
$$;

CREATE OR REPLACE FUNCTION trg_refresh_seller_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM refresh_seller_rating(COALESCE(NEW.seller_id, OLD.seller_id));
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_seller_reviews_rating ON seller_reviews;
CREATE TRIGGER trg_seller_reviews_rating
  AFTER INSERT OR UPDATE OR DELETE ON seller_reviews
  FOR EACH ROW EXECUTE FUNCTION trg_refresh_seller_rating();

-- ============================================================
-- OFFRES DE PRIX
-- ============================================================
CREATE TABLE IF NOT EXISTS price_offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  counter_amount DECIMAL(12, 2) CHECK (counter_amount IS NULL OR counter_amount > 0),
  currency TEXT NOT NULL DEFAULT 'XAF',
  message TEXT,
  status offer_status DEFAULT 'pending' NOT NULL,
  responded_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_price_offers_listing ON price_offers(listing_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_price_offers_seller ON price_offers(seller_id, status);
CREATE INDEX IF NOT EXISTS idx_price_offers_buyer ON price_offers(buyer_id, status);

ALTER TABLE price_offers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view offers"
  ON price_offers FOR SELECT
  USING (auth.uid() IN (buyer_id, seller_id) OR is_admin_or_moderator(auth.uid()));

CREATE POLICY "Verified buyers can create offers"
  ON price_offers FOR INSERT
  WITH CHECK (
    auth.uid() = buyer_id
    AND buyer_id <> seller_id
    AND EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = listing_id AND l.seller_id = seller_id AND l.status = 'approved'
    )
    AND EXISTS (
      SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.verification_status = 'verified'
    )
  );

CREATE POLICY "Participants can update offers"
  ON price_offers FOR UPDATE
  USING (auth.uid() IN (buyer_id, seller_id));

-- ============================================================
-- ALERTES RECHERCHE
-- ============================================================
CREATE TABLE IF NOT EXISTS search_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  filters JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT true NOT NULL,
  last_notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_search_alerts_user ON search_alerts(user_id, is_active);

ALTER TABLE search_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own search alerts"
  ON search_alerts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- PUSH SUBSCRIPTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE (user_id, endpoint)
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own push subscriptions"
  ON push_subscriptions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- RPC: profil vendeur public
-- ============================================================
CREATE OR REPLACE FUNCTION get_seller_public_profile(p_seller_id UUID)
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSON;
BEGIN
  SELECT json_build_object(
    'id', p.id,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'bio', p.bio,
    'city', p.city,
    'verification_status', p.verification_status,
    'average_rating', p.average_rating,
    'review_count', p.review_count,
    'member_since', p.created_at,
    'listings_count', (
      SELECT COUNT(*) FROM listings l
      WHERE l.seller_id = p.id AND l.status = 'approved' AND l.is_available = true
    )
  ) INTO v_result
  FROM profiles p
  WHERE p.id = p_seller_id;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Vendeur introuvable';
  END IF;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_seller_public_profile(UUID) TO anon, authenticated;

-- ============================================================
-- RPC: annonces sponsorisées
-- ============================================================
CREATE OR REPLACE FUNCTION get_sponsored_listings(p_limit INT DEFAULT 8)
RETURNS SETOF listings
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.*
  FROM listings l
  WHERE l.status = 'approved'
    AND l.is_available = true
    AND l.is_sponsored = true
    AND (l.sponsored_until IS NULL OR l.sponsored_until > NOW())
  ORDER BY l.sponsored_sort_order DESC, l.published_at DESC NULLS LAST
  LIMIT GREATEST(p_limit, 1);
$$;

GRANT EXECUTE ON FUNCTION get_sponsored_listings(INT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION admin_set_listing_sponsored(
  p_listing_id UUID,
  p_enabled BOOLEAN,
  p_until TIMESTAMPTZ DEFAULT NULL,
  p_sort_order INT DEFAULT 0
)
RETURNS listings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_listing listings%ROWTYPE;
BEGIN
  IF NOT is_admin_or_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Accès refusé';
  END IF;

  UPDATE listings SET
    is_sponsored = p_enabled,
    sponsored_until = CASE WHEN p_enabled THEN p_until ELSE NULL END,
    sponsored_sort_order = CASE WHEN p_enabled THEN p_sort_order ELSE 0 END
  WHERE id = p_listing_id
  RETURNING * INTO v_listing;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Annonce introuvable';
  END IF;

  RETURN v_listing;
END;
$$;

-- ============================================================
-- SEARCH LISTINGS: priorité sponsorisées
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
  v_offset INT := GREATEST((p_page - 1) * p_limit, 0);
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
  LIMIT p_limit OFFSET v_offset;
END;
$$;

-- ============================================================
-- NOTIFICATIONS: offres + alertes
-- ============================================================
CREATE OR REPLACE FUNCTION notify_offer_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_listing_title TEXT;
  v_target UUID;
  v_title TEXT;
  v_body TEXT;
BEGIN
  SELECT title INTO v_listing_title FROM listings WHERE id = NEW.listing_id;

  IF TG_OP = 'INSERT' THEN
    v_target := NEW.seller_id;
    v_title := 'Nouvelle offre reçue';
    v_body := 'Offre de ' || NEW.amount || ' ' || NEW.currency || ' pour « ' || v_listing_title || ' »';
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    v_target := NEW.buyer_id;
    v_title := CASE NEW.status
      WHEN 'accepted' THEN 'Offre acceptée'
      WHEN 'rejected' THEN 'Offre refusée'
      WHEN 'countered' THEN 'Contre-offre reçue'
      ELSE 'Mise à jour offre'
    END;
    v_body := CASE NEW.status
      WHEN 'countered' THEN 'Contre-offre : ' || COALESCE(NEW.counter_amount::text, '') || ' ' || NEW.currency
      ELSE v_title || ' pour « ' || v_listing_title || ' »'
    END;
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO notifications (user_id, type, title, body, data)
  VALUES (v_target, 'offer', v_title, v_body, jsonb_build_object('offer_id', NEW.id, 'listing_id', NEW.listing_id));

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_offer ON price_offers;
CREATE TRIGGER trg_notify_offer
  AFTER INSERT OR UPDATE OF status ON price_offers
  FOR EACH ROW EXECUTE FUNCTION notify_offer_event();

CREATE OR REPLACE FUNCTION match_search_alerts_for_listing()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_alert RECORD;
  v_match BOOLEAN;
BEGIN
  IF NEW.status <> 'approved' OR NOT NEW.is_available THEN
    RETURN NEW;
  END IF;

  FOR v_alert IN
    SELECT * FROM search_alerts WHERE is_active = true
  LOOP
    v_match := true;
    IF v_alert.filters ? 'category_id' AND (v_alert.filters->>'category_id')::uuid IS DISTINCT FROM NEW.category_id THEN
      v_match := false;
    END IF;
    IF v_match AND v_alert.filters ? 'listing_type' AND v_alert.filters->>'listing_type' IS DISTINCT FROM NEW.listing_type::text THEN
      v_match := false;
    END IF;
    IF v_match AND v_alert.filters ? 'city' AND NEW.city NOT ILIKE '%' || (v_alert.filters->>'city') || '%' THEN
      v_match := false;
    END IF;
    IF v_match AND v_alert.filters ? 'min_price' AND NEW.price < (v_alert.filters->>'min_price')::decimal THEN
      v_match := false;
    END IF;
    IF v_match AND v_alert.filters ? 'max_price' AND NEW.price > (v_alert.filters->>'max_price')::decimal THEN
      v_match := false;
    END IF;
    IF v_match AND v_alert.filters ? 'search' THEN
      IF NEW.title NOT ILIKE '%' || (v_alert.filters->>'search') || '%'
         AND NEW.description NOT ILIKE '%' || (v_alert.filters->>'search') || '%' THEN
        v_match := false;
      END IF;
    END IF;

    IF v_match AND (v_alert.last_notified_at IS NULL OR v_alert.last_notified_at < NOW() - INTERVAL '1 hour') THEN
      INSERT INTO notifications (user_id, type, title, body, data)
      VALUES (
        v_alert.user_id, 'search_alert',
        'Alerte : nouvelle annonce',
        '« ' || NEW.title || ' » correspond à votre alerte « ' || v_alert.name || ' »',
        jsonb_build_object('listing_id', NEW.id, 'alert_id', v_alert.id)
      );
      UPDATE search_alerts SET last_notified_at = NOW() WHERE id = v_alert.id;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_match_search_alerts ON listings;
CREATE TRIGGER trg_match_search_alerts
  AFTER INSERT OR UPDATE OF status, is_available ON listings
  FOR EACH ROW EXECUTE FUNCTION match_search_alerts_for_listing();

-- ============================================================
-- RGPD: export + suppression compte
-- ============================================================
CREATE OR REPLACE FUNCTION export_user_data()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_result JSON;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;

  SELECT json_build_object(
    'exported_at', NOW(),
    'profile', (SELECT row_to_json(p) FROM profiles p WHERE p.id = v_uid),
    'listings', COALESCE((SELECT json_agg(row_to_json(l)) FROM listings l WHERE l.seller_id = v_uid), '[]'::json),
    'favorites', COALESCE((SELECT json_agg(row_to_json(f)) FROM favorites f WHERE f.user_id = v_uid), '[]'::json),
    'messages_sent', COALESCE((
      SELECT json_agg(row_to_json(m)) FROM messages m WHERE m.sender_id = v_uid
    ), '[]'::json),
    'reviews_written', COALESCE((
      SELECT json_agg(row_to_json(r)) FROM seller_reviews r WHERE r.reviewer_id = v_uid
    ), '[]'::json),
    'search_alerts', COALESCE((
      SELECT json_agg(row_to_json(a)) FROM search_alerts a WHERE a.user_id = v_uid
    ), '[]'::json),
    'offers', COALESCE((
      SELECT json_agg(row_to_json(o)) FROM price_offers o WHERE o.buyer_id = v_uid OR o.seller_id = v_uid
    ), '[]'::json)
  ) INTO v_result;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (v_uid, 'gdpr_export', 'profile', v_uid, jsonb_build_object('self_service', true));

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION export_user_data() TO authenticated;

CREATE OR REPLACE FUNCTION delete_user_account(p_confirmation TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Non authentifié';
  END IF;

  IF p_confirmation IS DISTINCT FROM 'SUPPRIMER MON COMPTE' THEN
    RAISE EXCEPTION 'Confirmation invalide';
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (v_uid, 'gdpr_delete_request', 'profile', v_uid, jsonb_build_object('self_service', true));

  DELETE FROM auth.users WHERE id = v_uid;
END;
$$;

GRANT EXECUTE ON FUNCTION delete_user_account(TEXT) TO authenticated;

-- ============================================================
-- RLS: brouillons visibles par le vendeur
-- ============================================================
DROP POLICY IF EXISTS "Sellers can view own listings" ON listings;
CREATE POLICY "Sellers can view own listings"
  ON listings FOR SELECT
  USING (auth.uid() = seller_id);
