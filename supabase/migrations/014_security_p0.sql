-- P0 Security: block privilege escalation on profiles and listings

-- ============================================================
-- PROFILES: protect role and KYC fields from self-modification
-- ============================================================
CREATE OR REPLACE FUNCTION protect_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_admin_or_moderator(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NULL OR auth.uid() <> OLD.id THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Modification du role non autorisée';
  END IF;

  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    IF NOT (
      NEW.verification_status = 'pending'
      AND OLD.verification_status IN ('unverified', 'rejected')
    ) THEN
      RAISE EXCEPTION 'Modification du statut de vérification non autorisée';
    END IF;
  END IF;

  IF NEW.kyc_reviewed_at IS DISTINCT FROM OLD.kyc_reviewed_at THEN
    RAISE EXCEPTION 'Modification non autorisée';
  END IF;

  IF NEW.kyc_rejection_reason IS DISTINCT FROM OLD.kyc_rejection_reason THEN
    RAISE EXCEPTION 'Modification non autorisée';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_sensitive_columns ON profiles;
CREATE TRIGGER trg_protect_profile_sensitive_columns
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION protect_profile_sensitive_columns();

-- ============================================================
-- LISTINGS: force moderation workflow, protect admin-only fields
-- ============================================================
CREATE OR REPLACE FUNCTION protect_listing_moderation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF is_admin_or_moderator(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.published_at := NULL;
    NEW.moderated_by := NULL;
    NEW.moderated_at := NULL;
    NEW.rejection_reason := NULL;
    NEW.is_flash_sale := false;
    NEW.flash_sale_ends_at := NULL;
    NEW.flash_sale_badge := NULL;
    NEW.flash_sale_sort_order := 0;
    NEW.is_promo_super_deal := false;
    NEW.is_promo_top_trend := false;
    NEW.promo_super_deal_sort_order := 0;
    NEW.promo_top_trend_sort_order := 0;
    NEW.promo_super_deal_discount := NULL;
    RETURN NEW;
  END IF;

  NEW.status := OLD.status;
  NEW.published_at := OLD.published_at;
  NEW.moderated_by := OLD.moderated_by;
  NEW.moderated_at := OLD.moderated_at;
  NEW.rejection_reason := OLD.rejection_reason;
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

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_listing_moderation ON listings;
CREATE TRIGGER trg_protect_listing_moderation
  BEFORE INSERT OR UPDATE ON listings
  FOR EACH ROW
  EXECUTE FUNCTION protect_listing_moderation();
