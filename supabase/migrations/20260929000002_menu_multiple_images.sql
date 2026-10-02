-- ====================================================================
-- KinRaiDee Menus Multiple Images Migration
-- Database: PostgreSQL (Supabase)
-- ====================================================================

-- 1. เพิ่มฟิลด์ image_urls สำหรับเก็บรูปภาพหลายรูปในตาราง menus
ALTER TABLE public.menus 
ADD COLUMN IF NOT EXISTS image_urls TEXT[] DEFAULT '{}';

-- 2. คัดลอกข้อมูล image_url เดิมที่มีอยู่เข้าสู่อาร์เรย์ image_urls
UPDATE public.menus 
SET image_urls = ARRAY[image_url] 
WHERE image_url IS NOT NULL 
  AND (image_urls IS NULL OR cardinality(image_urls) = 0);
