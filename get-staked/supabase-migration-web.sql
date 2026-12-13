-- ═══════════════════════════════════════════════════════════════
-- GetStaked Web — supplemental migration
-- Run AFTER get-staked-mobile/SETUP-DATABASE.sql in the Supabase SQL Editor.
-- Adds a public, anonymous-safe platform stats function for the
-- landing page (pools table is authenticated-only via RLS).
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION get_platform_stats()
RETURNS TABLE(active_pools bigint, sol_staked numeric, players bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COUNT(*)::bigint                                       AS active_pools,
    COALESCE(SUM(pot_size), 0)                             AS sol_staked,
    COALESCE(SUM(current_players), 0)::bigint              AS players
  FROM pools
  WHERE status IN ('waiting', 'active')
    AND COALESCE(is_private, false) = false;
$$;

-- Allow anonymous (logged-out) visitors to call it
GRANT EXECUTE ON FUNCTION get_platform_stats() TO anon;
GRANT EXECUTE ON FUNCTION get_platform_stats() TO authenticated;
