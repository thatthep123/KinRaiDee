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
    UPDATE public.rooms AS r SET status = 'finished', matched_menu_id = NULL, updated_at = now()
      WHERE r.id = p_room_id AND r.status = 'swiping';
    RETURN QUERY SELECT 'finished'::text, NULL::uuid;
  ELSE
    UPDATE public.rooms AS r SET status = 'matched', matched_menu_id = v_winner, updated_at = now()
      WHERE r.id = p_room_id AND r.status = 'swiping';
    RETURN QUERY SELECT 'matched'::text, v_winner;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.resolve_room_round(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_room_round(uuid, integer) TO anon, authenticated;


