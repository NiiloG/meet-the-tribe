-- 019: allow admins to write to the communities table
-- The initial migration only added a public SELECT policy; no write policy existed,
-- so all admin updates (visibility toggle, config saves) were silently blocked by RLS.
-- Safe to re-run: drops old policy first if it exists.

DROP POLICY IF EXISTS "communities: admin full" ON communities;

CREATE POLICY "communities: admin full"
  ON communities
  FOR ALL
  USING (current_user_role() = 'admin')
  WITH CHECK (current_user_role() = 'admin');

-- Verify: should show two policies — one SELECT (public read) and one ALL (admin full)
SELECT policyname, cmd, roles
FROM pg_policies
WHERE tablename = 'communities'
ORDER BY policyname;
