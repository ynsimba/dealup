-- DEALUP - Row Level Security Policies

-- ============================================================
-- PROFILES
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE
  USING (is_admin_or_moderator(auth.uid()));

-- ============================================================
-- CATEGORIES
-- ============================================================
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories are viewable by everyone"
  ON categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage categories"
  ON categories FOR ALL
  USING (is_admin_or_moderator(auth.uid()));

-- ============================================================
-- LISTINGS
-- ============================================================
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved listings are public"
  ON listings FOR SELECT
  USING (
    status = 'approved'
    OR seller_id = auth.uid()
    OR is_admin_or_moderator(auth.uid())
  );

CREATE POLICY "Verified users can create listings"
  ON listings FOR INSERT
  WITH CHECK (
    auth.uid() = seller_id
    AND is_verified(auth.uid())
  );

CREATE POLICY "Sellers can update own listings"
  ON listings FOR UPDATE
  USING (
    seller_id = auth.uid()
    OR is_admin_or_moderator(auth.uid())
  );

CREATE POLICY "Sellers and admins can delete listings"
  ON listings FOR DELETE
  USING (
    seller_id = auth.uid()
    OR is_admin_or_moderator(auth.uid())
  );

-- ============================================================
-- LISTING IMAGES
-- ============================================================
ALTER TABLE listing_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Listing images follow listing visibility"
  ON listing_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = listing_id
      AND (l.status = 'approved' OR l.seller_id = auth.uid() OR is_admin_or_moderator(auth.uid()))
    )
  );

CREATE POLICY "Verified sellers can add images"
  ON listing_images FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = listing_id AND l.seller_id = auth.uid() AND is_verified(auth.uid())
    )
  );

CREATE POLICY "Sellers can manage own listing images"
  ON listing_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = listing_id AND (l.seller_id = auth.uid() OR is_admin_or_moderator(auth.uid()))
    )
  );

-- ============================================================
-- CONVERSATIONS
-- ============================================================
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view conversations"
  ON conversations FOR SELECT
  USING (
    buyer_id = auth.uid()
    OR seller_id = auth.uid()
    OR is_admin_or_moderator(auth.uid())
  );

CREATE POLICY "Verified users can create conversations"
  ON conversations FOR INSERT
  WITH CHECK (
    auth.uid() = buyer_id
    AND is_verified(auth.uid())
  );

-- ============================================================
-- MESSAGES
-- ============================================================
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Conversation participants can view messages"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid() OR is_admin_or_moderator(auth.uid()))
    )
  );

CREATE POLICY "Verified participants can send messages"
  ON messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()
    AND is_verified(auth.uid())
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

CREATE POLICY "Participants can mark messages as read"
  ON messages FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- ============================================================
-- FAVORITES
-- ============================================================
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own favorites"
  ON favorites FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Authenticated users can add favorites"
  ON favorites FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can remove own favorites"
  ON favorites FOR DELETE
  USING (user_id = auth.uid());

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- KYC DOCUMENTS
-- ============================================================
ALTER TABLE kyc_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own KYC documents"
  ON kyc_documents FOR SELECT
  USING (
    user_id = auth.uid()
    OR is_admin_or_moderator(auth.uid())
  );

CREATE POLICY "Users can upload own KYC documents"
  ON kyc_documents FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own KYC documents"
  ON kyc_documents FOR DELETE
  USING (
    user_id = auth.uid()
    AND NOT is_verified(auth.uid())
  );

-- ============================================================
-- REPORTS
-- ============================================================
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reports"
  ON reports FOR INSERT
  WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "Users can view own reports"
  ON reports FOR SELECT
  USING (
    reporter_id = auth.uid()
    OR is_admin_or_moderator(auth.uid())
  );

CREATE POLICY "Admins can manage reports"
  ON reports FOR UPDATE
  USING (is_admin_or_moderator(auth.uid()));

-- ============================================================
-- ADMIN LOGS
-- ============================================================
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view admin logs"
  ON admin_logs FOR SELECT
  USING (is_admin_or_moderator(auth.uid()));

CREATE POLICY "Admins can create admin logs"
  ON admin_logs FOR INSERT
  WITH CHECK (is_admin_or_moderator(auth.uid()));
