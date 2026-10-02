-- ====================================================================
-- KinRaiDee Admin CRUD Policies Migration
-- Database: PostgreSQL (Supabase)
-- ====================================================================

-- 1. Allow update and delete on menus for admin management
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'menus' AND policyname = 'Public Menus Update'
  ) THEN
    CREATE POLICY "Public Menus Update" ON public.menus FOR UPDATE USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'menus' AND policyname = 'Public Menus Delete'
  ) THEN
    CREATE POLICY "Public Menus Delete" ON public.menus FOR DELETE USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'decks' AND policyname = 'Public Decks Delete'
  ) THEN
    CREATE POLICY "Public Decks Delete" ON public.decks FOR DELETE USING (true);
  END IF;
END $$;
