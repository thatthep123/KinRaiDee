-- ====================================================================
-- KinRaiDee Seed Data
-- เมนูอาหารไทยยอดนิยม พร้อมข้อมูลโภชนาการและ Neutral Dishes
-- ====================================================================

-- 1. สร้างสำรับการ์ดตั้งต้น (Default Deck)
INSERT INTO public.decks (id, title, deck_code, description, is_public)
VALUES 
('d1111111-1111-1111-1111-111111111111', 'เมนูยอดฮิตมื้อเที่ยง (Office & Campus Hits)', 'LUNCH-TOP', 'รวมเมนูอาหารจานด่วนยอดนิยมรอบรั้วมหาลัยและย่านออฟฟิศ', true)
ON CONFLICT (deck_code) DO NOTHING;

-- 2. รายการเมนูอาหาร พร้อมคุณค่าทางโภชนาการ (Calories, Protein, Carbs, Fat, Sodium)
INSERT INTO public.menus (id, name_th, name_en, category, image_url, tags, calories, protein_g, carbs_g, fat_g, sodium_mg, is_neutral_dish)
VALUES
-- จานด่วน/อาหารตามสั่ง
('a0000001-0000-0000-0000-000000000001', 'ข้าวกะเพราหมูสับไข่ดาว', 'Pad Kra Pao Minced Pork with Fried Egg', 'a-la-carte', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/kraphao_kai_dao.jpg', ARRAY['spicy', 'pork', 'quick'], 630, 24.0, 68.0, 28.0, 950, false),
('a0000002-0000-0000-0000-000000000002', 'ข้าวมันไก่ต้ม', 'Hainanese Chicken Rice', 'chicken', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_man_kai.jpg', ARRAY['chicken', 'budget_friendly', 'halal'], 580, 28.0, 72.0, 18.0, 820, false),
('a0000003-0000-0000-0000-000000000003', 'ข้าวผัดหมูใส่ไข่', 'Pork Fried Rice with Egg', 'fried-rice', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_phat.jpg', ARRAY['pork', 'no_spicy', 'budget_friendly'], 550, 19.0, 75.0, 17.0, 780, true),
('a0000004-0000-0000-0000-000000000004', 'ข้าวไข่เจียวหมูสับทรงเครื่อง', 'Thai Omelette on Rice', 'omelette', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khai_jiao.jpg', ARRAY['pork', 'no_spicy', 'budget_friendly'], 520, 16.0, 62.0, 22.0, 650, true),
('a0000005-0000-0000-0000-000000000005', 'ส้มตำไทย + ไก่ย่าง', 'Som Tum Thai with Grilled Chicken', 'isan', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/som_tam.jpg', ARRAY['spicy', 'chicken', 'high_protein', 'halal'], 420, 32.0, 38.0, 12.0, 980, false),
('a0000006-0000-0000-0000-000000000006', 'ก๋วยเตี๋ยวต้มยำหมูมะนาวสด', 'Tom Yum Pork Noodles', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/tom_yam_noodle.jpg', ARRAY['spicy', 'pork', 'soup', 'budget_friendly'], 480, 21.0, 64.0, 14.0, 1200, false),
('a0000007-0000-0000-0000-000000000007', 'ก๋วยเตี๋ยวเรือน้ำตกเนื้อตุ๋น', 'Stewed Beef Boat Noodles', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/boat_noodles.jpg', ARRAY['beef', 'spicy', 'soup'], 510, 26.0, 60.0, 16.0, 1350, false),
('a0000008-0000-0000-0000-000000000008', 'สลัดอกไก่ย่างน้ำสลัดงาญี่ปุ่น', 'Grilled Chicken Caesar Salad', 'healthy', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/chicken_salad.jpg', ARRAY['chicken', 'healthy', 'high_protein', 'no_spicy', 'halal'], 340, 35.0, 18.0, 10.0, 480, false),
('a0000009-0000-0000-0000-000000000009', 'ผัดไทยกุ้งสด', 'Pad Thai with Fresh Prawns', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/pad_thai.jpg', ARRAY['seafood', 'prawn', 'budget_friendly'], 590, 22.0, 80.0, 18.0, 890, false),
('a0000010-0000-0000-0000-000000000010', 'ข้าวแกงกะหรี่ไก่ทอดทงคัตสึ', 'Japanese Chicken Katsu Curry Rice', 'japanese', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/katsu_curry.jpg', ARRAY['chicken', 'comfort_food', 'halal'], 750, 29.0, 95.0, 26.0, 1100, false),
('a0000011-0000-0000-0000-000000000011', 'ผัดผักรวมมิตรเต้าหู้ไข่เจ', 'Stir-Fried Mixed Vegetables with Tofu', 'vegan', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/phat_phak_ruam.jpg', ARRAY['vegetarian', 'vegan', 'no_spicy', 'budget_friendly'], 310, 14.0, 42.0, 8.0, 520, true),
('a0000012-0000-0000-0000-000000000012', 'ข้าวหน้าแซลมอนเทอริยากิ', 'Salmon Teriyaki Rice Bowl', 'japanese', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/salmon_teriyaki.jpg', ARRAY['seafood', 'fish', 'high_protein', 'no_spicy', 'healthy'], 530, 34.0, 65.0, 14.0, 720, false),
-- เมนูจานด่วนยอดฮิตเพิ่มเติม (Thai Street Food Hits - Verified Accurate Imagery)
('b0000001-0000-0000-0000-000000000001', 'ข้าวมันไก่ตอนสูตรไหหลำ', 'Hainanese Chicken Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_man_kai.jpg', ARRAY['chicken', 'comfort_food', 'budget_friendly', 'halal', 'no_spicy'], 560, 28.0, 68.0, 18.0, 850, true),
('b0000002-0000-0000-0000-000000000002', 'ข้าวขาหมูพะโล้ผักดองไข่ต้ม', 'Stewed Pork Leg with Egg on Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_kha_moo.jpg', ARRAY['pork', 'comfort_food', 'budget_friendly'], 620, 27.0, 65.0, 28.0, 1100, false),
('b0000003-0000-0000-0000-000000000003', 'ข้าวหมูแดงหมูกรอบกุนเชียง', 'BBQ & Crispy Pork with Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_moo_daeng.jpg', ARRAY['pork', 'budget_friendly'], 650, 26.0, 72.0, 26.0, 980, false),
('b0000004-0000-0000-0000-000000000004', 'ผัดซีอิ๊วเส้นใหญ่หมูนุ่ม', 'Stir-Fried Rice Noodles with Soy Sauce & Pork', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/pad_see_ew.jpg', ARRAY['pork', 'noodle', 'budget_friendly', 'no_spicy'], 540, 24.0, 62.0, 20.0, 890, true),
('b0000005-0000-0000-0000-000000000005', 'ราดหน้ายอดผักหมูหมัก', 'Noodles with Pork & Gravy', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/rad_na.jpg', ARRAY['pork', 'noodle', 'budget_friendly', 'no_spicy'], 480, 25.0, 58.0, 14.0, 950, true),
('b0000006-0000-0000-0000-000000000006', 'ข้าวคลุกกะปิทรงเครื่อง', 'Shrimp Paste Fried Rice with Condiments', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_kluk_kapi.jpg', ARRAY['pork', 'seafood', 'prawn', 'comfort_food'], 510, 23.0, 64.0, 17.0, 1050, false),
('b0000007-0000-0000-0000-000000000007', 'ข้าวซอยไก่เชียงใหม่', 'Northern Thai Curried Noodles with Chicken', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_soi.jpg', ARRAY['chicken', 'noodle', 'spicy', 'halal'], 580, 30.0, 55.0, 24.0, 1120, false),
('b0000008-0000-0000-0000-000000000008', 'บะหมี่เกี๊ยวกุ้งหมูแดงแห้ง', 'Egg Noodles with Shrimp Wonton & Pork', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/bami_kiao.jpg', ARRAY['pork', 'seafood', 'prawn', 'noodle', 'budget_friendly', 'no_spicy'], 460, 24.0, 60.0, 12.0, 870, true),
('b0000009-0000-0000-0000-000000000009', 'ข้าวมันไก่ทอดน้ำจิ้มแจ่ว', 'Crispy Fried Chicken with Oily Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/kai_thot_rice.jpg', ARRAY['chicken', 'budget_friendly', 'halal'], 640, 26.0, 69.0, 27.0, 920, false)
ON CONFLICT (id) DO UPDATE SET
  name_th = EXCLUDED.name_th,
  name_en = EXCLUDED.name_en,
  category = EXCLUDED.category,
  image_url = EXCLUDED.image_url,
  tags = EXCLUDED.tags,
  calories = EXCLUDED.calories,
  protein_g = EXCLUDED.protein_g,
  carbs_g = EXCLUDED.carbs_g,
  fat_g = EXCLUDED.fat_g,
  sodium_mg = EXCLUDED.sodium_mg,
  is_neutral_dish = EXCLUDED.is_neutral_dish;

-- 3. สำรับที่ 2: สายคลีน & สุขภาพ
INSERT INTO public.decks (id, title, deck_code, description, is_public)
VALUES 
('d2222222-2222-2222-2222-222222222222', 'สายคลีน & สุขภาพ (Clean & Healthy)', 'DECK-CLEAN', 'รวมเมนูแคลอรี่ต่ำ โปรตีนสูง สำหรับสายรักสุขภาพและคุมอาหาร', true)
ON CONFLICT (deck_code) DO NOTHING;

-- 4. แมปเมนูเข้าสู่สำรับเริ่มต้น (LUNCH-TOP)
INSERT INTO public.deck_menus (deck_id, menu_id)
SELECT 'd1111111-1111-1111-1111-111111111111', id FROM public.menus
ON CONFLICT DO NOTHING;

-- 5. แมปเมนูสุขภาพเข้าสู่สำรับสายคลีน (DECK-CLEAN)
INSERT INTO public.deck_menus (deck_id, menu_id)
SELECT 'd2222222-2222-2222-2222-222222222222', id
FROM public.menus
WHERE tags && ARRAY['vegetarian', 'halal'] OR calories <= 400
ON CONFLICT DO NOTHING;
