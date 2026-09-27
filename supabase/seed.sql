-- ====================================================================
-- KinRaiDee Seed Data
-- เมนูอาหารไทยยอดนิยม พร้อมข้อมูลโภชนาการ, Carbon Footprint และ Neutral Dishes
-- ====================================================================

-- 1. สร้างสำรับการ์ดตั้งต้น (Default Deck & Thematic Decks)
INSERT INTO public.decks (id, title, deck_code, description, is_public)
VALUES 
('d1111111-1111-1111-1111-111111111111', 'เมนูยอดฮิตมื้อเที่ยง (Office & Campus Hits)', 'LUNCH-TOP', 'รวมเมนูอาหารจานด่วนยอดนิยมรอบรั้วมหาลัยและย่านออฟฟิศ', true),
('d2222222-2222-2222-2222-222222222222', 'สายคลีน & สุขภาพ (Clean & Healthy)', 'DECK-CLEAN', 'รวมเมนูแคลอรี่ต่ำ โปรตีนสูง สำหรับสายรักสุขภาพและคุมอาหาร', true),
('d3333333-3333-3333-3333-333333333333', 'รักษ์โลก คาร์บอนต่ำ (Eco & Low Carbon)', 'DECK-ECO', 'รวมเมนูอาหารที่เป็นมิตรต่อสิ่งแวดล้อม ปล่อยคาร์บอนต่ำ ช่วยลดโลกร้อน', true),
('d4444444-4444-4444-4444-444444444444', 'ร้านเด็ดเชียงใหม่ Wongnai Users'' Choice', 'DECK-CNX', 'รวม 10 เมนูเด็ดน่าลองจากสุดยอดร้านอาหารไทยและพื้นเมืองชื่อดังในเชียงใหม่ การันตีความอร่อยระดับ Wongnai Users'' Choice', true)
ON CONFLICT (deck_code) DO NOTHING;

-- 2. รายการเมนูอาหาร พร้อมคุณค่าทางโภชนาการ (Calories, Protein, Carbs, Fat, Sodium) และ Carbon Footprint (kg CO₂e)
INSERT INTO public.menus (id, name_th, name_en, category, image_url, tags, calories, protein_g, carbs_g, fat_g, sodium_mg, is_neutral_dish, carbon_kg_co2e)
VALUES
-- จานด่วน/อาหารตามสั่ง
('a0000001-0000-0000-0000-000000000001', 'ข้าวกะเพราหมูสับไข่ดาว', 'Pad Kra Pao Minced Pork with Fried Egg', 'a-la-carte', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/kraphao_kai_dao.jpg', ARRAY['spicy', 'pork', 'quick'], 630, 24.0, 68.0, 28.0, 950, false, 4.20),
('a0000002-0000-0000-0000-000000000002', 'ข้าวมันไก่ต้ม', 'Hainanese Chicken Rice', 'chicken', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_man_kai.jpg', ARRAY['chicken', 'budget_friendly', 'halal', 'low_carbon'], 580, 28.0, 72.0, 18.0, 820, false, 1.80),
('a0000003-0000-0000-0000-000000000003', 'ข้าวผัดหมูใส่ไข่', 'Pork Fried Rice with Egg', 'fried-rice', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_phat.jpg', ARRAY['pork', 'no_spicy', 'budget_friendly'], 550, 19.0, 75.0, 17.0, 780, true, 3.60),
('a0000004-0000-0000-0000-000000000004', 'ข้าวไข่เจียวหมูสับทรงเครื่อง', 'Thai Omelette on Rice', 'omelette', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khai_jiao.jpg', ARRAY['pork', 'no_spicy', 'budget_friendly'], 520, 16.0, 62.0, 22.0, 650, true, 3.20),
('a0000005-0000-0000-0000-000000000005', 'ส้มตำไทย + ไก่ย่าง', 'Som Tum Thai with Grilled Chicken', 'isan', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/som_tam.jpg', ARRAY['spicy', 'chicken', 'high_protein', 'halal', 'low_carbon'], 420, 32.0, 38.0, 12.0, 980, false, 1.60),
('a0000006-0000-0000-0000-000000000006', 'ก๋วยเตี๋ยวต้มยำหมูมะนาวสด', 'Tom Yum Pork Noodles', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/tom_yam_noodle.jpg', ARRAY['spicy', 'pork', 'soup', 'budget_friendly'], 480, 21.0, 64.0, 14.0, 1200, false, 3.50),
('a0000007-0000-0000-0000-000000000007', 'ก๋วยเตี๋ยวเรือน้ำตกเนื้อตุ๋น', 'Stewed Beef Boat Noodles', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/boat_noodles.jpg', ARRAY['beef', 'spicy', 'soup'], 510, 26.0, 60.0, 16.0, 1350, false, 16.50),
('a0000008-0000-0000-0000-000000000008', 'สลัดอกไก่ย่างน้ำสลัดงาญี่ปุ่น', 'Grilled Chicken Caesar Salad', 'healthy', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/chicken_salad.jpg', ARRAY['chicken', 'healthy', 'high_protein', 'no_spicy', 'halal', 'low_carbon'], 340, 35.0, 18.0, 10.0, 480, false, 1.20),
('a0000009-0000-0000-0000-000000000009', 'ผัดไทยกุ้งสด', 'Pad Thai with Fresh Prawns', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/pad_thai.jpg', ARRAY['seafood', 'prawn', 'budget_friendly'], 590, 22.0, 80.0, 18.0, 890, false, 2.10),
('a0000010-0000-0000-0000-000000000010', 'ข้าวแกงกะหรี่ไก่ทอดทงคัตสึ', 'Japanese Chicken Katsu Curry Rice', 'japanese', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/katsu_curry.jpg', ARRAY['chicken', 'comfort_food', 'halal'], 750, 29.0, 95.0, 26.0, 1100, false, 2.40),
('a0000011-0000-0000-0000-000000000011', 'ผัดผักรวมมิตรเต้าหู้ไข่เจ', 'Stir-Fried Mixed Vegetables with Tofu', 'vegan', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/phat_phak_ruam.jpg', ARRAY['vegetarian', 'vegan', 'no_spicy', 'budget_friendly', 'low_carbon'], 310, 14.0, 42.0, 8.0, 520, true, 0.60),
('a0000012-0000-0000-0000-000000000012', 'ข้าวหน้าแซลมอนเทอริยากิ', 'Salmon Teriyaki Rice Bowl', 'japanese', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/salmon_teriyaki.jpg', ARRAY['seafood', 'fish', 'high_protein', 'no_spicy', 'healthy'], 530, 34.0, 65.0, 14.0, 720, false, 2.30),
-- เมนูจานด่วนยอดฮิตเพิ่มเติม (Thai Street Food Hits - Verified Accurate Imagery)
('b0000001-0000-0000-0000-000000000001', 'ข้าวมันไก่ตอนสูตรไหหลำ', 'Hainanese Chicken Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_man_kai.jpg', ARRAY['chicken', 'comfort_food', 'budget_friendly', 'halal', 'no_spicy', 'low_carbon'], 560, 28.0, 68.0, 18.0, 850, true, 1.80),
('b0000002-0000-0000-0000-000000000002', 'ข้าวขาหมูพะโล้ผักดองไข่ต้ม', 'Stewed Pork Leg with Egg on Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_kha_moo.jpg', ARRAY['pork', 'comfort_food', 'budget_friendly'], 620, 27.0, 65.0, 28.0, 1100, false, 4.80),
('b0000003-0000-0000-0000-000000000003', 'ข้าวหมูแดงหมูกรอบกุนเชียง', 'BBQ & Crispy Pork with Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_moo_daeng.jpg', ARRAY['pork', 'budget_friendly'], 650, 26.0, 72.0, 26.0, 980, false, 4.50),
('b0000004-0000-0000-0000-000000000004', 'ผัดซีอิ๊วเส้นใหญ่หมูนุ่ม', 'Stir-Fried Rice Noodles with Soy Sauce & Pork', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/pad_see_ew.jpg', ARRAY['pork', 'noodle', 'budget_friendly', 'no_spicy'], 540, 24.0, 62.0, 20.0, 890, true, 3.60),
('b0000005-0000-0000-0000-000000000005', 'ราดหน้ายอดผักหมูหมัก', 'Noodles with Pork & Gravy', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/rad_na.jpg', ARRAY['pork', 'noodle', 'budget_friendly', 'no_spicy'], 480, 25.0, 58.0, 14.0, 950, true, 3.40),
('b0000006-0000-0000-0000-000000000006', 'ข้าวคลุกกะปิทรงเครื่อง', 'Shrimp Paste Fried Rice with Condiments', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_kluk_kapi.jpg', ARRAY['pork', 'seafood', 'prawn', 'comfort_food'], 510, 23.0, 64.0, 17.0, 1050, false, 3.80),
('b0000007-0000-0000-0000-000000000007', 'ข้าวซอยไก่เชียงใหม่', 'Northern Thai Curried Noodles with Chicken', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_soi.jpg', ARRAY['chicken', 'noodle', 'spicy', 'halal', 'low_carbon'], 580, 30.0, 55.0, 24.0, 1120, false, 2.00),
('b0000008-0000-0000-0000-000000000008', 'บะหมี่เกี๊ยวกุ้งหมูแดงแห้ง', 'Egg Noodles with Shrimp Wonton & Pork', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/bami_kiao.jpg', ARRAY['pork', 'seafood', 'prawn', 'noodle', 'budget_friendly', 'no_spicy'], 460, 24.0, 60.0, 12.0, 870, true, 3.20),
('b0000009-0000-0000-0000-000000000009', 'ข้าวมันไก่ทอดน้ำจิ้มแจ่ว', 'Crispy Fried Chicken with Oily Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/kai_thot_rice.jpg', ARRAY['chicken', 'budget_friendly', 'halal'], 640, 26.0, 69.0, 27.0, 920, false, 2.20),
-- เมนูอาหารไทยยอดนิยมเพิ่มเติม 20 เมนู (Expansion - 100% Authentic Imagery)
('c0000001-0000-0000-0000-000000000001', 'ต้มยำกุ้งน้ำข้น', 'Creamy Tom Yum Kung', 'soup', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/tom_yum_goong.jpg', ARRAY['spicy', 'soup', 'seafood', 'prawn'], 320, 26.0, 14.0, 18.0, 1150, false, 2.10),
('c0000002-0000-0000-0000-000000000002', 'แกงเขียวหวานไก่ยอดมะพร้าว', 'Green Curry with Chicken', 'curry', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/gaeng_keow_wan_kai.jpg', ARRAY['chicken', 'curry', 'spicy', 'halal', 'low_carbon'], 480, 24.0, 22.0, 34.0, 920, false, 2.00),
('c0000003-0000-0000-0000-000000000003', 'ลาบหมูคั่ว + ข้าวเหนียว', 'Spicy Minced Pork Salad with Sticky Rice', 'isan', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/larb_moo.jpg', ARRAY['pork', 'spicy', 'isan', 'high_protein'], 450, 28.0, 48.0, 16.0, 890, false, 3.40),
('c0000004-0000-0000-0000-000000000004', 'คั่วกลิ้งหมูสับผักสด', 'Southern Dry Spicy Pork', 'south', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khua_kling.jpg', ARRAY['pork', 'spicy', 'south', 'high_protein'], 380, 30.0, 12.0, 24.0, 940, false, 3.50),
('c0000005-0000-0000-0000-000000000005', 'แกงส้มชะอมไข่กุ้งสด', 'Sour Curry with Acacia Omelet & Prawns', 'soup', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/gaeng_som_cha_om.jpg', ARRAY['soup', 'seafood', 'prawn', 'spicy', 'low_carbon'], 310, 22.0, 18.0, 16.0, 980, false, 1.90),
('c0000006-0000-0000-0000-000000000006', 'ต้มข่าไก่หัวปลี', 'Chicken Coconut Soup', 'soup', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/tom_kha_gai.jpg', ARRAY['chicken', 'soup', 'comfort_food', 'halal', 'no_spicy', 'low_carbon'], 390, 22.0, 16.0, 28.0, 860, true, 1.80),
('c0000007-0000-0000-0000-000000000007', 'หอยทอดกระทะร้อนแป้งกรอบ', 'Crispy Mussel Omelette', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/hoy_thot.jpg', ARRAY['seafood', 'street_food', 'comfort_food', 'budget_friendly'], 580, 20.0, 52.0, 32.0, 840, true, 2.40),
('c0000008-0000-0000-0000-000000000008', 'ข้าวผัดอเมริกัน', 'American Fried Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_phat_american.jpg', ARRAY['chicken', 'pork', 'comfort_food', 'budget_friendly', 'no_spicy'], 670, 25.0, 82.0, 26.0, 990, true, 3.60),
('c0000009-0000-0000-0000-000000000009', 'กวยจั๊บน้ำข้นหมูกรอบ', 'Rolled Rice Noodles with Crispy Pork', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/kuay_jab.jpg', ARRAY['pork', 'noodle', 'soup', 'budget_friendly'], 520, 24.0, 62.0, 20.0, 1100, false, 4.20),
('c0000010-0000-0000-0000-000000000010', 'เย็นตาโฟต้มยำทะเลทรงเครื่อง', 'Pink Noodle Soup with Seafood', 'noodle', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/yen_ta_fo.jpg', ARRAY['seafood', 'noodle', 'soup', 'spicy', 'budget_friendly'], 430, 23.0, 58.0, 12.0, 1280, false, 2.20),
('c0000011-0000-0000-0000-000000000011', 'ผัดมาม่าทรงเครื่องหมูสับไข่ลวก', 'Stir-Fried Instant Noodles with Pork & Egg', 'quick', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/mama_phat.jpg', ARRAY['pork', 'noodle', 'comfort_food', 'budget_friendly', 'quick'], 540, 18.0, 65.0, 24.0, 1350, true, 3.40),
('c0000012-0000-0000-0000-000000000012', 'สุกี้น้ำรวมมิตรทะเล', 'Mixed Seafood Suki Soup', 'healthy', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/suki_nam.jpg', ARRAY['seafood', 'healthy', 'soup', 'high_protein', 'budget_friendly', 'low_carbon'], 290, 27.0, 32.0, 6.0, 890, false, 1.80),
('c0000013-0000-0000-0000-000000000013', 'สุกี้แห้งไก่นุ่มผักรวม', 'Stir-Fried Suki with Chicken', 'healthy', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/suki_haeng.jpg', ARRAY['chicken', 'healthy', 'high_protein', 'budget_friendly', 'halal', 'low_carbon'], 360, 28.0, 38.0, 10.0, 780, false, 1.50),
('c0000014-0000-0000-0000-000000000014', 'ข้าวต้มปลากะพงทรงเครื่อง', 'Rice Porridge with Sea Bass', 'soup', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_tom_pla.jpg', ARRAY['seafood', 'fish', 'soup', 'healthy', 'comfort_food', 'no_spicy', 'low_carbon'], 280, 25.0, 38.0, 4.0, 720, true, 1.40),
('c0000015-0000-0000-0000-000000000015', 'แกงมัสมั่นไก่น่องโต', 'Massaman Curry with Chicken', 'curry', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/massaman_kai.jpg', ARRAY['chicken', 'curry', 'halal', 'comfort_food'], 610, 29.0, 42.0, 36.0, 860, false, 2.30),
('c0000016-0000-0000-0000-000000000016', 'หมูกรอบคั่วพริกเกลือราดข้าว', 'Crispy Pork with Salt & Chili on Rice', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/moo_krop_phrik_kluea.jpg', ARRAY['pork', 'spicy', 'street_food', 'comfort_food'], 640, 22.0, 68.0, 32.0, 950, false, 4.50),
('c0000017-0000-0000-0000-000000000017', 'ผัดกะเพราปลาหมึกไข่ดาว', 'Spicy Basil Squid with Fried Egg', 'a-la-carte', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/kraphao_pla_muek.jpg', ARRAY['seafood', 'spicy', 'quick', 'a-la-carte'], 560, 26.0, 64.0, 22.0, 1020, false, 2.20),
('c0000018-0000-0000-0000-000000000018', 'ข้าวผัดต้มยำทะเลกุ้งหมึก', 'Tom Yum Fried Rice with Seafood', 'fried-rice', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_phat_tom_yam.jpg', ARRAY['seafood', 'prawn', 'spicy', 'fried-rice'], 530, 24.0, 72.0, 16.0, 980, false, 2.40),
('c0000019-0000-0000-0000-000000000019', 'ข้าวหน้าหมูทอดคัตสึด้ง', 'Katsudon (Pork Cutlet Rice Bowl)', 'japanese', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/katsudon.jpg', ARRAY['pork', 'japanese', 'comfort_food', 'no_spicy'], 690, 28.0, 85.0, 25.0, 1080, true, 4.40),
('c0000020-0000-0000-0000-000000000020', 'ข้าวยำไก่แซ่บมะนาวสด', 'Spicy Crispy Chicken Rice Bowl', 'street_food', 'https://mlwedcunucaamfygxwzp.supabase.co/storage/v1/object/public/dish-images/dishes/khao_yam_kai_saap.jpg', ARRAY['chicken', 'spicy', 'halal', 'street_food', 'budget_friendly'], 590, 25.0, 68.0, 24.0, 1040, false, 2.10),
-- ร้านอาหารไทยและพื้นเมืองยอดนิยมเชียงใหม่ (Wongnai Users' Choice Chiang Mai Listing)
('d0000001-0000-0000-0000-000000000001', 'ข้าว 5 สีกับปลาทอดยำตะไคร้ (ร้านมีนา มีข้าว)', '5-Color Rice with Crispy Fish & Lemongrass Salad (Meena Rice Based Cuisine)', 'healthy', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', ARRAY['northern', 'healthy', 'fish', 'low_carbon', 'no_spicy', 'wongnai_choice'], 520, 28.0, 65.0, 14.0, 620, false, 1.80),
('d0000002-0000-0000-0000-000000000002', 'แกงฮังเลหมูนุ่มสูตรล้านนา (ร้านเฮือนใจ๋ยอง)', 'Lanna Slow-Cooked Pork Hung Lay Curry (Huen Jai Yong)', 'curry', 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&w=800&q=80', ARRAY['northern', 'pork', 'curry', 'rich', 'wongnai_choice'], 560, 26.0, 22.0, 38.0, 950, false, 3.80),
('d0000003-0000-0000-0000-000000000003', 'ลาบหมูคั่วสมุนไพรเมือง (ร้านเฮือนใจ๋ยอง)', 'Northern Spiced Roasted Pork Larb (Huen Jai Yong)', 'single_dish', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80', ARRAY['northern', 'pork', 'spicy', 'high_protein', 'wongnai_choice'], 420, 32.0, 12.0, 22.0, 890, false, 3.40),
('d0000004-0000-0000-0000-000000000004', 'ชุดของว่างไทยโบราณ ช่อม่วง & ล่าเตียง (ครัวอาจารย์สายหยุด & หมอทราย)', 'Royal Thai Appetizer Platter - Chor Muang & La Tiang (Ajarn Saiyud Kitchen)', 'appetizer', 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&w=800&q=80', ARRAY['royal_thai', 'appetizer', 'no_spicy', 'low_carbon', 'wongnai_choice'], 380, 16.0, 48.0, 12.0, 540, true, 1.50),
('d0000005-0000-0000-0000-000000000005', 'แกงคั่วหอยขมใบชะพลู (ร้านสามเสนวิลล่า เชียงใหม่)', 'River Snail Curry with Wild Betel Leaves (Samsen Villa Chiang Mai)', 'curry', 'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=800&q=80', ARRAY['curry', 'seafood', 'spicy', 'traditional', 'wongnai_choice'], 410, 22.0, 18.0, 24.0, 920, false, 2.10),
('d0000006-0000-0000-0000-000000000006', 'ซี่โครงหมูอบไวน์แดงสูตรพิเศษ (ร้านบ้านลันได Baan Landai)', 'Signature Red Wine Braised Pork Ribs (Baan Landai Fine Thai)', 'single_dish', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', ARRAY['fine_thai', 'pork', 'comfort_food', 'wongnai_choice'], 620, 34.0, 24.0, 36.0, 880, false, 4.60),
('d0000007-0000-0000-0000-000000000007', 'ข้าวซอยไก่น่องโตสูตรโบราณ (ข้าวซอยลำดวน ฟ้าฮ่าม)', 'Original Northern Chicken Khao Soi (Khao Soi Lamduan Faham)', 'noodle', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80', ARRAY['northern', 'chicken', 'noodle', 'curry', 'spicy', 'halal', 'low_carbon', 'wongnai_choice'], 580, 30.0, 58.0, 24.0, 1150, false, 1.90),
('d0000008-0000-0000-0000-000000000008', 'อ่องปูนา & แคบหมูน้ำพริกหนุ่ม (ร้านต๋องเต็มโต๊ะ นิมมาน)', 'Ong Pu (Crab Roe Dip) & Northern Nam Prik Num with Pork Crackling (Tong Tem Toh)', 'single_dish', 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=800&q=80', ARRAY['northern', 'pork', 'spicy', 'seafood', 'wongnai_choice'], 480, 20.0, 28.0, 28.0, 1050, false, 2.50),
('d0000009-0000-0000-0000-000000000009', 'สลัดผลไม้ออร์แกนิคกุ้งย่าง (สวนผัก โอ้กะจู๋ เชียงใหม่)', 'Organic Fruit Salad with Grilled Prawns (Ohkajhu Organic Farm Chiang Mai)', 'healthy', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80', ARRAY['healthy', 'salad', 'seafood', 'prawn', 'low_carbon', 'no_spicy', 'wongnai_choice'], 350, 24.0, 32.0, 10.0, 480, true, 1.60),
('d0000010-0000-0000-0000-000000000010', 'ข้าวซอยเนื้อน่องลายตุ๋นกาดก้อม (ข้าวซอยลุงประกิจกาดก้อม)', 'Braised Beef Shank Khao Soi (Khao Soi Lung Prakit Kad Kom)', 'noodle', 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80', ARRAY['northern', 'beef', 'noodle', 'curry', 'spicy', 'wongnai_choice'], 610, 35.0, 56.0, 26.0, 1280, false, 16.50)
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
  is_neutral_dish = EXCLUDED.is_neutral_dish,
  carbon_kg_co2e = EXCLUDED.carbon_kg_co2e;

-- 3. แมปเมนูเข้าสู่สำรับเริ่มต้น (LUNCH-TOP)
INSERT INTO public.deck_menus (deck_id, menu_id)
SELECT 'd1111111-1111-1111-1111-111111111111', id FROM public.menus
ON CONFLICT DO NOTHING;

-- 4. แมปเมนูสุขภาพเข้าสู่สำรับสายคลีน (DECK-CLEAN)
INSERT INTO public.deck_menus (deck_id, menu_id)
SELECT 'd2222222-2222-2222-2222-222222222222', id
FROM public.menus
WHERE tags && ARRAY['vegetarian', 'halal'] OR calories <= 400
ON CONFLICT DO NOTHING;

-- 5. แมปเมนูคาร์บอนต่ำเข้าสู่สำรับรักษ์โลก (DECK-ECO)
INSERT INTO public.deck_menus (deck_id, menu_id)
SELECT 'd3333333-3333-3333-3333-333333333333', id
FROM public.menus
WHERE tags && ARRAY['low_carbon'] OR carbon_kg_co2e <= 2.00
ON CONFLICT DO NOTHING;

-- 6. แมปเมนูเชียงใหม่ Wongnai Users' Choice เข้าสู่สำรับ (DECK-CNX)
INSERT INTO public.deck_menus (deck_id, menu_id)
SELECT 'd4444444-4444-4444-4444-444444444444', id
FROM public.menus
WHERE id IN (
  'd0000001-0000-0000-0000-000000000001',
  'd0000002-0000-0000-0000-000000000002',
  'd0000003-0000-0000-0000-000000000003',
  'd0000004-0000-0000-0000-000000000004',
  'd0000005-0000-0000-0000-000000000005',
  'd0000006-0000-0000-0000-000000000006',
  'd0000007-0000-0000-0000-000000000007',
  'd0000008-0000-0000-0000-000000000008',
  'd0000009-0000-0000-0000-000000000009',
  'd0000010-0000-0000-0000-000000000010'
)
ON CONFLICT DO NOTHING;
