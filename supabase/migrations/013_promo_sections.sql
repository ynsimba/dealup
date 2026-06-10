-- Super Deals & Top Trends : mise en avant admin sur la page d'accueil

ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS is_promo_super_deal BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_promo_top_trend BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS promo_super_deal_sort_order INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS promo_top_trend_sort_order INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS promo_super_deal_discount INT;

CREATE INDEX IF NOT EXISTS idx_listings_promo_super_deal
  ON listings (is_promo_super_deal, promo_super_deal_sort_order DESC, published_at DESC)
  WHERE is_promo_super_deal = true AND status = 'approved';

CREATE INDEX IF NOT EXISTS idx_listings_promo_top_trend
  ON listings (is_promo_top_trend, promo_top_trend_sort_order DESC, published_at DESC)
  WHERE is_promo_top_trend = true AND status = 'approved';

CREATE OR REPLACE FUNCTION set_listing_promo_feature(
  p_listing_id UUID,
  p_feature TEXT,
  p_enabled BOOLEAN,
  p_sort_order INT DEFAULT 0,
  p_discount_percent INT DEFAULT NULL
)
RETURNS listings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_listing listings%ROWTYPE;
  v_action TEXT;
BEGIN
  IF NOT is_admin_or_moderator(v_admin_id) THEN
    RAISE EXCEPTION 'Accès refusé : droits administrateur requis';
  END IF;

  IF p_feature NOT IN ('super_deal', 'top_trend') THEN
    RAISE EXCEPTION 'Type de promotion invalide';
  END IF;

  IF p_feature = 'super_deal' THEN
    UPDATE listings SET
      is_promo_super_deal = p_enabled,
      promo_super_deal_sort_order = CASE WHEN p_enabled THEN COALESCE(p_sort_order, 0) ELSE 0 END,
      promo_super_deal_discount = CASE
        WHEN p_enabled AND p_discount_percent IS NOT NULL
          THEN GREATEST(1, LEAST(90, p_discount_percent))
        WHEN p_enabled THEN promo_super_deal_discount
        ELSE NULL
      END,
      updated_at = NOW()
    WHERE id = p_listing_id
      AND status = 'approved'
    RETURNING * INTO v_listing;

    v_action := CASE WHEN p_enabled THEN 'promo_super_deal_enabled' ELSE 'promo_super_deal_disabled' END;
  ELSE
    UPDATE listings SET
      is_promo_top_trend = p_enabled,
      promo_top_trend_sort_order = CASE WHEN p_enabled THEN COALESCE(p_sort_order, 0) ELSE 0 END,
      updated_at = NOW()
    WHERE id = p_listing_id
      AND status = 'approved'
    RETURNING * INTO v_listing;

    v_action := CASE WHEN p_enabled THEN 'promo_top_trend_enabled' ELSE 'promo_top_trend_disabled' END;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Annonce introuvable ou non approuvée';
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    v_action,
    'listing',
    p_listing_id,
    jsonb_build_object(
      'feature', p_feature,
      'sort_order', p_sort_order,
      'discount_percent', p_discount_percent
    )
  );

  RETURN v_listing;
END;
$$;

GRANT EXECUTE ON FUNCTION set_listing_promo_feature(UUID, TEXT, BOOLEAN, INT, INT) TO authenticated;
