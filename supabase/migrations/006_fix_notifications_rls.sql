-- Sécuriser les notifications : insertion uniquement via fonctions SECURITY DEFINER

DROP POLICY IF EXISTS "System can insert notifications" ON notifications;

-- Les triggers/RPC utilisent create_notification (SECURITY DEFINER)
-- Les clients ne peuvent pas insérer directement
