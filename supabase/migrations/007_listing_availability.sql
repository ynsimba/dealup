-- Statut de disponibilité vendeur : disponible / indisponible / vendu

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'listing_availability') THEN
    CREATE TYPE listing_availability AS ENUM ('available', 'unavailable', 'sold');
  END IF;
END $$;

ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS availability_status listing_availability DEFAULT 'available' NOT NULL;

UPDATE listings
SET availability_status = CASE
  WHEN is_available = true THEN 'available'::listing_availability
  ELSE 'unavailable'::listing_availability
END
WHERE availability_status IS NULL;

CREATE OR REPLACE FUNCTION sync_listing_availability()
RETURNS TRIGGER AS $$
BEGIN
  NEW.is_available := (NEW.availability_status = 'available');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_listing_availability ON listings;
CREATE TRIGGER trg_sync_listing_availability
  BEFORE INSERT OR UPDATE OF availability_status ON listings
  FOR EACH ROW EXECUTE FUNCTION sync_listing_availability();
