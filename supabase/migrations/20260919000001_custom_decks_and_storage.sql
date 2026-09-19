-- ====================================================================
-- KinRaiDee Custom Decks & Storage Policies Migration
-- ====================================================================

-- 1. Enable RLS on deck_menus
ALTER TABLE public.deck_menus ENABLE ROW LEVEL SECURITY;

-- 2. Policies for deck_menus
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'deck_menus' AND policyname = 'Public Deck Menus Access'
  ) THEN
    CREATE POLICY "Public Deck Menus Access" ON public.deck_menus FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 3. Allow insert/update on decks for custom decks
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'decks' AND policyname = 'Public Decks Insert'
  ) THEN
    CREATE POLICY "Public Decks Insert" ON public.decks FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'decks' AND policyname = 'Public Decks Update'
  ) THEN
    CREATE POLICY "Public Decks Update" ON public.decks FOR UPDATE USING (true);
  END IF;
END $$;

-- 4. Allow insert on menus for custom dish additions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'menus' AND policyname = 'Public Menus Insert'
  ) THEN
    CREATE POLICY "Public Menus Insert" ON public.menus FOR INSERT WITH CHECK (true);
  END IF;
END $$;

-- 5. Create dish-images bucket in storage
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dish-images',
  'dish-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 6. Storage policies for dish-images
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Dish Images Read'
  ) THEN
    CREATE POLICY "Public Dish Images Read" ON storage.objects FOR SELECT USING (bucket_id = 'dish-images');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Dish Images Insert'
  ) THEN
    CREATE POLICY "Public Dish Images Insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'dish-images');
  END IF;
END $$;
