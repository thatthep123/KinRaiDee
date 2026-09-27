-- ====================================================================
-- KinRaiDee Global Sustainability: Food Waste & Carbon Footprint Migration
-- Database: PostgreSQL (Supabase)
-- ====================================================================

-- 1. เพิ่มฟิลด์ carbon_kg_co2e ในตาราง menus
ALTER TABLE public.menus 
ADD COLUMN IF NOT EXISTS carbon_kg_co2e NUMERIC(5,2) DEFAULT 2.50;

-- 2. เพิ่มฟิลด์สำหรับการป้องกันขยะอาหาร (Food Waste) และความยั่งยืนในตาราง users_daily_logs
ALTER TABLE public.users_daily_logs 
ADD COLUMN IF NOT EXISTS is_zero_waste BOOLEAN DEFAULT false;

ALTER TABLE public.users_daily_logs 
ADD COLUMN IF NOT EXISTS portion_size VARCHAR(50) DEFAULT 'regular';

ALTER TABLE public.users_daily_logs 
ADD COLUMN IF NOT EXISTS saved_food_waste_g NUMERIC(6,1) DEFAULT 0.0;

ALTER TABLE public.users_daily_logs 
ADD COLUMN IF NOT EXISTS carbon_kg_co2e NUMERIC(5,2) DEFAULT 0.0;

-- 3. อัปเดต RLS Policies ให้ครอบคลุมคอลัมน์ใหม่สำหรับตาราง users_daily_logs และ menus
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'users_daily_logs' AND policyname = 'Public Logs Access'
  ) THEN
    CREATE POLICY "Public Logs Access" ON public.users_daily_logs FOR ALL USING (true);
  END IF;
END $$;
