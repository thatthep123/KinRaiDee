-- SELECT policies for public menus/decks reference this membership table.
-- RLS remains enabled, with a self-only policy TO authenticated.
-- The anon role can evaluate policy lookups but receives zero membership rows.
GRANT SELECT ON public.admin_users TO anon;
