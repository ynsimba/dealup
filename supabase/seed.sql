-- DEALUP - Données de développement (local uniquement)
-- Exécuté après les migrations avec `supabase db reset`

-- Note : les profils sont créés automatiquement via auth.users
-- Pour promouvoir un admin après inscription :
-- UPDATE profiles SET role = 'admin' WHERE email = 'admin@dealup.local';

-- Annonces demo (nécessite un vendeur vérifié existant)
-- Décommentez après avoir créé un compte et l'avoir vérifié :

/*
DO $$
DECLARE
  v_seller UUID;
  v_cat UUID;
  v_listing UUID;
BEGIN
  SELECT id INTO v_seller FROM profiles WHERE verification_status = 'verified' LIMIT 1;
  SELECT id INTO v_cat FROM categories WHERE slug = 'phones' LIMIT 1;

  IF v_seller IS NOT NULL AND v_cat IS NOT NULL THEN
    INSERT INTO listings (
      seller_id, category_id, title, description, price, currency,
      listing_type, condition, status, location, city, is_available, published_at
    ) VALUES (
      v_seller, v_cat,
      'iPhone 14 Pro Max 256GB',
      'iPhone 14 Pro Max en excellent état, batterie 92%, avec boîte et accessoires d''origine.',
      650000, 'CDF', 'sale', 'very_good', 'approved',
      'Gombe, Kinshasa', 'Kinshasa', true, NOW()
    ) RETURNING id INTO v_listing;

    INSERT INTO listing_images (listing_id, storage_path, url, sort_order, is_primary)
    VALUES (
      v_listing,
      'demo/iphone.jpg',
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800',
      0, true
    );
  END IF;
END $$;
*/
