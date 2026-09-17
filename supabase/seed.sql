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
('m0000001-0000-0000-0000-000000000001', 'ข้าวกะเพราหมูสับไข่ดาว', 'Pad Kra Pao Minced Pork with Fried Egg', 'a-la-carte', 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=600', ARRAY['spicy', 'pork', 'quick'], 630, 24.0, 68.0, 28.0, 950, false),
('m0000002-0000-0000-0000-000000000002', 'ข้าวมันไก่ต้ม', 'Hainanese Chicken Rice', 'chicken', 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600', ARRAY['chicken', 'budget_friendly', 'halal'], 580, 28.0, 72.0, 18.0, 820, false),
('m0000003-0000-0000-0000-000000000003', 'ข้าวผัดหมูใส่ไข่', 'Pork Fried Rice with Egg', 'fried-rice', 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600', ARRAY['pork', 'no_spicy', 'budget_friendly'], 550, 19.0, 75.0, 17.0, 780, true),
('m0000004-0000-0000-0000-000000000004', 'ข้าวไข่เจียวหมูสับทรงเครื่อง', 'Thai Omelette on Rice', 'omelette', 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=600', ARRAY['pork', 'no_spicy', 'budget_friendly'], 520, 16.0, 62.0, 22.0, 650, true),
('m0000005-0000-0000-0000-000000000005', 'ส้มตำไทย + ไก่ย่าง', 'Som Tum Thai with Grilled Chicken', 'isan', 'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=600', ARRAY['spicy', 'chicken', 'high_protein', 'halal'], 420, 32.0, 38.0, 12.0, 980, false),
('m0000006-0000-0000-0000-000000000006', 'ก๋วยเตี๋ยวต้มยำหมูมะนาวสด', 'Tom Yum Pork Noodles', 'noodle', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600', ARRAY['spicy', 'pork', 'soup', 'budget_friendly'], 480, 21.0, 64.0, 14.0, 1200, false),
('m0000007-0000-0000-0000-000000000007', 'ก๋วยเตี๋ยวเรือน้ำตกเนื้อตุ๋น', 'Stewed Beef Boat Noodles', 'noodle', 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=600', ARRAY['beef', 'spicy', 'soup'], 510, 26.0, 60.0, 16.0, 1350, false),
('m0000008-0000-0000-0000-000000000008', 'สลัดอกไก่ย่างน้ำสลัดงาญี่ปุ่น', 'Grilled Chicken Caesar Salad', 'healthy', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600', ARRAY['chicken', 'healthy', 'high_protein', 'no_spicy', 'halal'], 340, 35.0, 18.0, 10.0, 480, false),
('m0000009-0000-0000-0000-000000000009', 'ผัดไทยกุ้งสด', 'Pad Thai with Fresh Prawns', 'noodle', 'https://images.unsplash.com/photo-1559847844-5315695dadae?w=600', ARRAY['seafood', 'prawn', 'budget_friendly'], 590, 22.0, 80.0, 18.0, 890, false),
('m0000010-0000-0000-0000-000000100000', 'ข้าวแกงกะหรี่ไก่ทอดทงคัตสึ', 'Japanese Chicken Katsu Curry Rice', 'japanese', 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600', ARRAY['chicken', 'comfort_food', 'halal'], 750, 29.0, 95.0, 26.0, 1100, false),
('m0000011-0000-0000-0000-000000110000', 'ผัดผักรวมมิตรเต้าหู้ไข่เจ', 'Stir-Fried Mixed Vegetables with Tofu', 'vegan', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600', ARRAY['vegetarian', 'vegan', 'no_spicy', 'budget_friendly'], 310, 14.0, 42.0, 8.0, 520, true),
('m0000012-0000-0000-0000-000000120000', 'ข้าวหน้าแซลมอนเทอริยากิ', 'Salmon Teriyaki Rice Bowl', 'japanese', 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600', ARRAY['seafood', 'fish', 'high_protein', 'no_spicy', 'healthy'], 530, 34.0, 65.0, 14.0, 720, false)
ON CONFLICT (id) DO NOTHING;

-- 3. แมปเมนูทั้งหมดเข้าสู่สำรับเริ่มต้น (LUNCH-TOP)
INSERT INTO public.deck_menus (deck_id, menu_id)
SELECT 'd1111111-1111-1111-1111-111111111111', id FROM public.menus
ON CONFLICT DO NOTHING;
