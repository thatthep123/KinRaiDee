-- Secure ownership for user-created content and health logs.
-- Preserve guest access to rooms, participants and swipes for multiplayer.

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_users TO authenticated;
CREATE POLICY admin_users_read_self ON public.admin_users FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

ALTER TABLE public.decks ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.menus ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.users_daily_logs ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
UPDATE public.users_daily_logs
SET user_id = user_identifier::uuid
WHERE user_id IS NULL AND user_identifier ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

-- Remove permissive legacy policies on these tables before defining role-scoped policies.
DO $$ DECLARE p record; BEGIN
  FOR p IN SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename IN ('menus','decks','deck_menus','users_daily_logs')
  LOOP EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename); END LOOP;
END $$;

CREATE POLICY menus_read ON public.menus FOR SELECT TO anon, authenticated USING (
  owner_id IS NULL OR owner_id = (SELECT auth.uid()) OR EXISTS (
    SELECT 1 FROM public.deck_menus dm JOIN public.decks d ON d.id = dm.deck_id
    WHERE dm.menu_id = menus.id AND d.is_public
  ) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid()))
);
CREATE POLICY menus_insert_owner_or_admin ON public.menus FOR INSERT TO authenticated WITH CHECK (
  owner_id = (SELECT auth.uid()) OR (owner_id IS NULL AND EXISTS
    (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())))
);
CREATE POLICY menus_update_owner_or_admin ON public.menus FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())))
  WITH CHECK (owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())));
CREATE POLICY menus_delete_owner_or_admin ON public.menus FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())));

CREATE POLICY decks_read_public_owner_admin ON public.decks FOR SELECT TO anon, authenticated USING (
  is_public OR owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid()))
);
CREATE POLICY decks_insert_owner_or_admin ON public.decks FOR INSERT TO authenticated WITH CHECK (
  owner_id = (SELECT auth.uid()) OR (owner_id IS NULL AND EXISTS
    (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())))
);
CREATE POLICY decks_update_owner_or_admin ON public.decks FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())))
  WITH CHECK (owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())));
CREATE POLICY decks_delete_owner_or_admin ON public.decks FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid())));

CREATE POLICY deck_menus_read_public ON public.deck_menus FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY deck_menus_insert_owner_or_admin ON public.deck_menus FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.decks d WHERE d.id = deck_menus.deck_id AND
    (d.owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid()))))
);
CREATE POLICY deck_menus_delete_owner_or_admin ON public.deck_menus FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.decks d WHERE d.id = deck_menus.deck_id AND
    (d.owner_id = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = (SELECT auth.uid()))))
);

REVOKE ALL ON public.users_daily_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users_daily_logs TO authenticated;
CREATE POLICY daily_logs_select_owner ON public.users_daily_logs FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY daily_logs_insert_owner ON public.users_daily_logs FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY daily_logs_update_owner ON public.users_daily_logs FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY daily_logs_delete_owner ON public.users_daily_logs FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

-- Keep image reads public; require a signed-in user to upload images.
DO $$ DECLARE p record; BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND (qual ILIKE '%dish-images%' OR with_check ILIKE '%dish-images%')
  LOOP EXECUTE format('DROP POLICY %I ON storage.objects', p.policyname); END LOOP;
END $$;
CREATE POLICY dish_images_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'dish-images');
CREATE POLICY dish_images_insert_authenticated ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'dish-images');

-- Resolve a round only after each current participant has voted on every menu.
CREATE OR REPLACE FUNCTION public.resolve_room_round(p_room_id uuid, p_menu_count integer)
RETURNS TABLE(status text, matched_menu_id uuid)
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE v_participants integer; v_complete integer; v_winner uuid;
BEGIN
  IF p_menu_count IS NULL OR p_menu_count < 1 THEN RAISE EXCEPTION 'menu_count must be positive'; END IF;
  SELECT count(*) INTO v_participants FROM public.participants WHERE room_id = p_room_id;
  IF v_participants = 0 THEN RETURN QUERY SELECT 'swiping'::text, NULL::uuid; RETURN; END IF;
  SELECT count(*) INTO v_complete FROM (
    SELECT participant_id FROM public.swipes WHERE room_id = p_room_id
    GROUP BY participant_id HAVING count(DISTINCT menu_id) >= p_menu_count
  ) completed;
  IF v_complete < v_participants THEN RETURN QUERY SELECT 'swiping'::text, NULL::uuid; RETURN; END IF;
  SELECT s.menu_id INTO v_winner FROM public.swipes s WHERE s.room_id = p_room_id
  GROUP BY s.menu_id HAVING sum(s.score_weight) > 0
  ORDER BY sum(s.score_weight) DESC, s.menu_id LIMIT 1;
  IF v_winner IS NULL THEN
    UPDATE public.rooms SET status = 'finished', matched_menu_id = NULL, updated_at = now()
      WHERE id = p_room_id AND status = 'swiping';
    RETURN QUERY SELECT 'finished'::text, NULL::uuid;
  ELSE
    UPDATE public.rooms SET status = 'matched', matched_menu_id = v_winner, updated_at = now()
      WHERE id = p_room_id AND status = 'swiping';
    RETURN QUERY SELECT 'matched'::text, v_winner;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.resolve_room_round(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_room_round(uuid, integer) TO anon, authenticated;
