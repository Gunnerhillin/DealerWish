-- Migration 002: Lead Sniper Feature
-- Adds sniped_by/sniped_at columns to wishes and updates notification type constraint

-- ============================================================================
-- 1. Add sniper columns to wishes table
-- ============================================================================
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS sniped_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS sniped_at TIMESTAMPTZ;
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS original_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_wishes_sniped_by ON wishes(sniped_by);
CREATE INDEX IF NOT EXISTS idx_wishes_sniped_at ON wishes(sniped_at);

-- ============================================================================
-- 2. Update notification type constraint to include lead_sniped
-- ============================================================================
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('match_exact', 'match_close', 'match_partial', 'wish_created', 'desk_log_imported', 'lead_sniped'));

-- ============================================================================
-- 3. Set admin role for gunnerhillin@outlook.com
-- ============================================================================
-- Run this AFTER registering with gunnerhillin@outlook.com:
UPDATE profiles
SET role = 'admin'
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'gunnerhillin@outlook.com'
);

-- ============================================================================
-- 4. Add admin RLS policy for wishes INSERT (so admin can take leads)
-- ============================================================================
CREATE POLICY "Admins can insert wishes" ON wishes
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- ============================================================================
-- 5. Add admin RLS policy for wishes DELETE
-- ============================================================================
CREATE POLICY "Admins can delete wishes" ON wishes
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );
