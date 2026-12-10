-- Add ownership to daily meal logs and restrict access to the signed-in owner.
-- Legacy identifiers that point to existing auth users are backfilled.
ALTER TABLE public.users_daily_logs
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

UPDATE public.users_daily_logs AS logs
SET user_id = users.id
FROM auth.users AS users
WHERE logs.user_id IS NULL
  AND logs.user_identifier = users.id::text;

DROP POLICY IF EXISTS "Public Logs Access" ON public.users_daily_logs;
DROP POLICY IF EXISTS daily_logs_select_owner ON public.users_daily_logs;
DROP POLICY IF EXISTS daily_logs_insert_owner ON public.users_daily_logs;
DROP POLICY IF EXISTS daily_logs_update_owner ON public.users_daily_logs;
DROP POLICY IF EXISTS daily_logs_delete_owner ON public.users_daily_logs;

REVOKE ALL ON public.users_daily_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users_daily_logs TO authenticated;

CREATE POLICY daily_logs_select_owner ON public.users_daily_logs
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY daily_logs_insert_owner ON public.users_daily_logs
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY daily_logs_update_owner ON public.users_daily_logs
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY daily_logs_delete_owner ON public.users_daily_logs
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE INDEX IF NOT EXISTS users_daily_logs_user_id_log_date_idx
  ON public.users_daily_logs (user_id, log_date);
