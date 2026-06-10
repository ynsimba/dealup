-- Ventes flash : promotion admin sur les annonces utilisateurs
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS is_flash_sale BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS flash_sale_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS flash_sale_badge TEXT,
  ADD COLUMN IF NOT EXISTS flash_sale_sort_order INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_listings_flash_sale
  ON listings (is_flash_sale, flash_sale_sort_order DESC, published_at DESC)
  WHERE is_flash_sale = true AND status = 'approved';

-- RPC admin : activer / désactiver une vente flash
CREATE OR REPLACE FUNCTION set_listing_flash_sale(
  p_listing_id UUID,
  p_enabled BOOLEAN,
  p_ends_at TIMESTAMPTZ DEFAULT NULL,
  p_badge TEXT DEFAULT NULL,
  p_sort_order INT DEFAULT 0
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

  UPDATE listings SET
    is_flash_sale = p_enabled,
    flash_sale_ends_at = CASE WHEN p_enabled THEN p_ends_at ELSE NULL END,
    flash_sale_badge = CASE WHEN p_enabled THEN COALESCE(NULLIF(TRIM(p_badge), ''), 'VENTE FLASH') ELSE NULL END,
    flash_sale_sort_order = CASE WHEN p_enabled THEN COALESCE(p_sort_order, 0) ELSE 0 END,
    updated_at = NOW()
  WHERE id = p_listing_id
    AND status = 'approved'
  RETURNING * INTO v_listing;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Annonce introuvable ou non approuvée';
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    CASE WHEN p_enabled THEN 'flash_sale_enabled' ELSE 'flash_sale_disabled' END,
    'listing',
    p_listing_id,
    jsonb_build_object(
      'flash_sale_ends_at', p_ends_at,
      'flash_sale_badge', p_badge,
      'flash_sale_sort_order', p_sort_order
    )
  );

  RETURN v_listing;
END;
$$;

GRANT EXECUTE ON FUNCTION set_listing_flash_sale(UUID, BOOLEAN, TIMESTAMPTZ, TEXT, INT) TO authenticated;
