-- Préférences utilisateur par conversation (épingler / masquer)
CREATE TABLE conversation_user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  pinned_at TIMESTAMPTZ,
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  hidden_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(conversation_id, user_id)
);

CREATE INDEX idx_conv_user_settings_user ON conversation_user_settings(user_id);
CREATE INDEX idx_conv_user_settings_pinned
  ON conversation_user_settings(user_id, is_pinned)
  WHERE is_pinned = true;

ALTER TABLE conversation_user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own conversation settings"
  ON conversation_user_settings FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- Réafficher la conversation si un nouveau message arrive
CREATE OR REPLACE FUNCTION unhide_conversation_on_new_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversation_user_settings
  SET is_hidden = false,
      hidden_at = NULL,
      updated_at = NOW()
  WHERE conversation_id = NEW.conversation_id
    AND user_id != NEW.sender_id
    AND is_hidden = true;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_unhide_conversation_on_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION unhide_conversation_on_new_message();
