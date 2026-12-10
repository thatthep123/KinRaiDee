import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Language = 'th' | 'en';

const LANGUAGE_STORAGE_KEY = 'kinraidee.language.v1';
const ENGLISH: Record<string, string> = {
  'สุ่มอาหาร (Match)': 'Find a Meal', 'จับคู่': 'Match', 'สำรับ (Decks)': 'Decks', 'สำรับ': 'Decks',
  'สุขภาพ (Health)': 'Health', 'จัดการ': 'Admin', '🎴 จัดการสำรับอาหาร': '🎴 Food Decks',
  '🥗 สรุปโภชนาการวันนี้': '🥗 Today’s Nutrition', '⚙️ ระบบจัดการข้อมูล (Admin)': '⚙️ Admin',
  '🍽️ KinRaiDee': '🍽️ KinRaiDee',
  'ยังไม่มีเมนูที่กลุ่มชอบร่วมกัน': 'No dishes were liked by everyone', 'ลองเริ่มรอบใหม่ หรือเปลี่ยนสำรับอาหาร': 'Try another round or choose a different deck',
  'เริ่มรอบใหม่': 'Start a New Round', 'ออกจากห้อง': 'Leave Room', 'ออก': 'Exit', 'โหวตครบแล้ว': 'Everyone has voted',
  'กำลังรอเพื่อนในกลุ่มปัดให้ครบ…': 'Waiting for everyone to finish swiping…', 'ประมวลผลเมนูเรียบร้อย': 'Finishing this round…',
  'ข้าม': 'Skip', 'โภชนาการ': 'Nutrition', 'ชอบ (+1)': 'Like (+1)', 'อยากกิน (+2)': 'Craving (+2)',
  'ส่งความรู้สึกสด:': 'Send a live reaction:', 'รอเริ่มเกม': 'Waiting to start', 'รหัสห้องสำหรับชวนเพื่อน': 'Room code to invite friends',
  'แชร์ให้เพื่อน': 'Share with Friends', 'สมาชิกในห้อง': 'Room Members', 'เงื่อนไขที่ทุกคนตกลงกัน': 'Group Dietary Preferences',
  'ไม่มีข้อจำกัด ทานได้ทุกเมนู': 'No restrictions. All dishes are available.', 'เริ่มโหวตอาหาร': 'Start Swiping',
  'ชื่อผู้เล่น': 'Player Name', 'เลือกไอคอนโปรไฟล์': 'Choose an Avatar', 'ข้อจำกัดด้านอาหาร': 'Dietary Restrictions',
  'สร้างห้องใหม่': 'Create a Room', '🎴 เลือกสำรับอาหารที่จะใช้เล่น': '🎴 Choose a Food Deck', 'สร้างห้องโหวต': 'Create Room',
  'สุ่มคนเดียวทันใจ (Solo Mode)': 'Quick Solo Pick', 'เข้าร่วมห้องที่มีอยู่': 'Join an Existing Room', 'เข้าร่วม': 'Join',
  'วิธีการโหวต': 'How to Vote', 'ปัดซ้าย: ข้ามเมนูนี้ไป': 'Swipe left: Skip this dish',
  'ปัดขวา: รับประทานได้ (+1 คะแนน)': 'Swipe right: I’d eat this (+1 point)',
  'ปัดขึ้น: อยากรับประทานเป็นพิเศษ (+2 คะแนน)': 'Swipe up: Really want this (+2 points)',
  'หัวหน้าห้อง (Host)': 'Host', 'ผู้เข้าร่วม (Guest)': 'Guest', 'คัดลอกเรียบร้อย!': 'Copied!', 'คัดลอกรหัสห้อง': 'Copy Room Code',
  'ทานได้ทุกเมนู': 'All dishes are available', 'ระบบคัดกรองเมนูที่ไม่ตรงกับเงื่อนไขของทุกคนออกให้อัตโนมัติ': 'Dishes that don’t match everyone’s preferences are filtered out automatically.',
  'รอ {name} กดเริ่มโหวต...': 'Waiting for {name} to start swiping…', 'เลิกเถียงกันว่ากินอะไร ปัดให้ตรงกัน จบมื้อทันใจ': 'Stop debating what to eat. Swipe to agree and get on with your meal.',
  'เปิดห้องใหม่': 'Create a Room', 'เข้าร่วมห้อง': 'Join a Room', 'ระบุชื่อเล่นของคุณ': 'Enter your nickname',
  'เลือกสิ่งที่ไม่รับประทาน ระบบจะคัดกรองออกจากสำรับทุกคน': 'Choose foods you avoid. We’ll filter them from the group’s deck.',
  'ระบบจะสุ่มรหัสห้องให้คุณนำไปแชร์ให้เพื่อนๆ เข้ามาร่วมโหวต': 'We’ll create a room code you can share with friends.',
  'กรอกรหัสห้อง 6 หลักที่ได้รับจากเพื่อน': 'Enter the 6-character room code from your friend', 'รหัสห้อง เช่น KIN123': 'Room code, e.g. KIN123', 'เลือกสำรับอาหาร': 'Choose a food deck',
  'สำรับอาหารเฉพาะกลุ่ม': 'Custom Food Decks', 'สร้างชุดเมนูของแก๊งเพื่อน ปรับแต่งรายการอาหาร และแชร์รหัสสำรับนำไปสุ่มปัดด้วยกัน': 'Create a deck for your group, customize its dishes, and share the code to swipe together.',
  'ค้นหา': 'Search', 'ค้นหารหัสสำรับ เช่น LUNCH-TOP': 'Search deck code, e.g. LUNCH-TOP', '+ สร้างสำรับอาหารใหม่ของกลุ่มคุณ': '+ Create a Food Deck',
  'สำรับอาหารทั้งหมด ({count})': 'All Food Decks ({count})', 'กำลังโหลดสำรับอาหาร...': 'Loading food decks…', 'ไม่พบสำรับอาหาร': 'No food decks found',
  'กดปุ่ม "+ สร้างสำรับใหม่" เพื่อเริ่มสร้างสำรับแรกของคุณ': 'Tap “+ Create a Deck” to make your first deck.',
  'ยอดฮิต': 'Popular', 'สายคลีน': 'Healthy', 'รักษ์โลก': 'Eco-friendly', 'เชียงใหม่ Wongnai': 'Chiang Mai Picks', 'ของผู้ใช้': 'Community',
  'เมนู': 'dishes', 'แชร์รหัส': 'Share Code', 'สุ่มด้วยสำรับนี้': 'Use This Deck', 'รายการอาหารในสำรับ ({count} เมนู)': 'Dishes in This Deck ({count})',
  'สร้างสำรับอาหารใหม่': 'Create a Food Deck', 'ชื่อสำรับอาหาร *': 'Deck Name *', 'คำอธิบายสั้นๆ (ทางเลือก)': 'Short Description (Optional)',
  'ชื่อเมนูอาหารใหม่ *': 'New Dish Name *', 'แคลอรี่ (kcal)': 'Calories (kcal)', 'โปรตีน (g)': 'Protein (g)',
  'ป้ายกำกับข้อจำกัดอาหาร (Tags)': 'Dietary Tags', '🌍 คาร์บอนฟุตพริ้นท์ (kg CO₂e)': '🌍 Carbon Footprint (kg CO₂e)',
  '💡 ระบบประเมินค่าตามประเภทอาหารอัตโนมัติ (แก้ไขได้ตามต้องการ)': '💡 Estimated automatically by dish type (you can edit this).',
  'รูปภาพเมนูอาหาร (Supabase Storage)': 'Dish Photos', 'เปลี่ยนรูปภาพ': 'Change Photo', 'เลือกรูปจากเครื่อง / ถ่ายภาพ': 'Choose or Take a Photo',
  '+ บันทึกเมนูนี้ลงในสำรับ': '+ Add This Dish to the Deck', 'เมนูใหม่ที่เพิ่มแล้ว:': 'Newly Added Dishes:', '🎉 บันทึกและสร้างสำรับ (': '🎉 Save and Create Deck (',
  'สร้างสำรับอาหารสำเร็จ!': 'Deck Created!', 'รหัสสำรับของคุณ (Deck Code):': 'Your Deck Code:', '📤 แชร์รหัสให้เพื่อน': '📤 Share Code with Friends',
  '🎲 สุ่มอาหารทันที': '🎲 Start Swiping', 'ปิดหน้าต่างนี้': 'Close', 'เข้าสู่ระบบเพื่อสร้างสำรับ': 'Sign In to Create a Deck',
  'สำรับและเมนูที่คุณสร้างจะผูกกับบัญชี เพื่อให้จัดการและแก้ไขได้อย่างปลอดภัย': 'Your decks and dishes are saved to your account so you can manage them securely.',
  'สมุดบันทึกโภชนาการ': 'Nutrition Journal', 'สรุปสารอาหารสะสมจากมื้อที่คุณเลือกทาน': 'Nutrition summary from your selected meals',
  'กำลังโหลด...': 'Loading…', 'รีเฟรช': 'Refresh', '✓ บัญชีที่เชื่อมต่อแล้ว': '✓ Account Connected', '💡 ใช้งานแบบ Guest': '💡 Guest Mode',
  'ออกจากระบบแล้ว': 'Signed Out', 'คุณกลับสู่โหมดผู้ใช้งานทั่วไป (Guest)': 'You are now using Guest Mode.', 'เข้าสู่ระบบ': 'Sign In',
  'พลังงานรวมวันนี้': 'Today’s Calories', 'รับประทานไปแล้ว (kcal)': 'Consumed (kcal)', 'เป้าหมายทั่วไป (kcal)': 'Daily Target (kcal)',
  'สัดส่วนสารอาหารหลัก': 'Macronutrients', 'โปรตีน': 'Protein', 'คาร์โบไฮเดรต': 'Carbohydrates', 'ไขมันรวม': 'Total Fat',
  'เป้าหมาย ~50g': 'Target ~50g', 'เป้าหมาย ~300g': 'Target ~300g', 'เป้าหมาย ~65g': 'Target ~65g',
  'ผลกระทบสิ่งแวดล้อมวันนี้': 'Today’s Environmental Impact', 'ยังไม่มีข้อมูล': 'No data yet',
  'สถิติการลดคาร์บอนและป้องกันขยะอาหารจากมื้อที่คุณเลือกทาน': 'Carbon and food waste savings from your selected meals.',
  'คาร์บอนสะสม': 'Carbon Footprint', 'กรัม (g)': 'grams (g)', 'ขยะอาหารป้องกันได้': 'Food Waste Prevented', 'มื้อ': 'meals',
  'เข้าสู่ระบบเพื่อบันทึกประวัติโภชนาการของคุณอย่างถาวร': 'Sign in to save your nutrition history permanently.',
  'โหลดสำรับไม่สำเร็จ': 'Unable to load decks', 'ลองอีกครั้ง': 'Try Again',
  'ไม่มีเมนูที่ตรงกับเงื่อนไข': 'No dishes match these preferences',
  'ลองเปลี่ยนสำรับหรือปรับเงื่อนไขอาหารแล้วเริ่มใหม่': 'Choose another deck or adjust your dietary preferences and start again.',
  'โหลดเมนูไม่สำเร็จ': 'Unable to load dishes',
  'เมนูที่ได้คะแนนสูงสุดในรอบนี้': 'The highest-scoring dish in this round.',
  'ค่าคาร์บอนสะสมและประมาณขยะอาหารที่ป้องกันได้จากมื้อที่บันทึก': 'Estimated carbon footprint and food waste prevented from your logged meals.',
  'จานสะอาด Zero Waste': 'Zero-Waste Plates', 'มื้อที่บันทึกวันนี้ ({count})': 'Meals Logged Today ({count})',
  '+ บันทึกมื้อเพิ่ม': '+ Add a Meal', 'ยังไม่มีรายการที่บันทึกในวันนี้': 'No meals logged today',
  'เมื่อคุณกด "ฉันกินจานนี้" จากผลโหวต รายการจะถูกบันทึกที่นี่โดยอัตโนมัติ': 'Meals you confirm from a match will appear here automatically.',
  'มื้ออาหาร': 'Meal', 'โปรตีน ': 'Protein ', 'บันทึกมื้ออาหารเพิ่มเติม': 'Log Another Meal',
  'เลือกเมนูที่รับประทานเพื่อบันทึกคุณค่าทางโภชนาการ': 'Choose a dish to log its nutrition.', 'ท็อปปิ้งเพิ่มเติม (kcal):': 'Extra Toppings (kcal):',
  'ยกเลิก': 'Cancel', 'บันทึกข้อมูล': 'Save', 'เข้าสู่ระบบเพื่อบันทึกมื้ออาหาร': 'Sign In to Log Meals',
  'เข้าสู่ระบบหรือสร้างบัญชีใหม่เพื่อเริ่มบันทึกสารอาหารและประวัติสุขภาพของคุณ': 'Sign in or create an account to save your nutrition and meal history.',
  'ออกจากระบบ': 'Sign Out', 'ปิด': 'Close', 'ข้อมูลโภชนาการและสารอาหาร': 'Nutrition Facts', 'โซเดียม (Sodium)': 'Sodium',
  '🌍 ความยั่งยืนและคาร์บอนฟุตพริ้นท์': '🌍 Sustainability & Carbon Footprint', 'เมนูกลาง (ทานง่าย)': 'Neutral dish (mild flavor)',
  'ปิดหน้านี้': 'Close', 'ดูสารอาหาร': 'Nutrition Info', 'เมนูกลาง': 'Neutral Dish', 'มื้อที่ลงตัวที่สุด!': 'The Perfect Match!',
  'ทุกคนในห้องโหวตตรงกันเรียบร้อยแล้ว': 'Everyone in the room picked the same dish.', 'ค้นหาต่อใน Google Maps · ใช้ตำแหน่งชั่วคราว': 'Continue in Google Maps · Uses your location temporarily',
  'หาร้านเมนูนี้ใกล้ฉัน': 'Find This Dish Nearby', 'กำลังเปิดแผนที่…': 'Opening Maps…', '🌱 มื้ออาหารรักษ์โลก (Eco & Zero Waste)': '🌱 Sustainable Meal (Eco & Zero Waste)',
  'ขนาดปริมาณอาหาร (Smart Portion):': 'Portion Size:', '🍚 ขนาดปกติ': '🍚 Regular Portion', '🥗 ลดข้าว (-80 kcal / เลี่ยงเศษข้าวเหลือ)': '🥗 Less Rice (-80 kcal / Reduce leftovers)',
  '🍽️ สัญญาทานหมดเกลี้ยง (Zero Waste Plate)': '🍽️ Zero-Waste Promise', 'ติ๊กเพื่อตั้งใจทานหมดจานและสะสมสถิติรักษ์โลก': 'Check this to commit to finishing your meal and track your eco impact.',
  'ท็อปปิ้งเพิ่มเติม': 'Extra Toppings', 'บันทึกเข้าสมุดสุขภาพแล้ว': 'Saved to Health Journal', 'สุ่มรอบใหม่ (Re-roll)': 'Start a New Round',
  'กลับหน้าหลัก': 'Back to Home',
  '🔥🔥🔥': '🔥🔥🔥', 'HYPE ALERT!': 'HYPE ALERT!', 'ชอบเมนูนี้': 'likes this dish', 'อยากกิน': 'wants', 'มากเป็นพิเศษ!': 'a lot!',
  'มื้อนี้คุณช่วยลดขยะอาหาร ~': 'You prevented about ', ' และลดการเกิดก๊าซเรือนกระจก 🌍': ' of food waste and greenhouse gas emissions 🌍',
  'ป้ายกำกับ': 'Tags', 'ระบบ Admin ถูกปิดใช้งานอยู่': 'Admin is disabled', '⬅️ กลับสู่หน้าหลัก': '⬅️ Back to Home',
  'กำลังตรวจสอบสิทธิ์ผู้ดูแล…': 'Checking admin access…', 'บัญชีนี้ยังไม่มีสิทธิ์ Admin': 'This account does not have admin access',
  'เข้าสู่ระบบผู้ดูแล (Admin)': 'Admin Sign In',
  '🟢 สถานะ: กำลังเปิดใช้งาน': '🟢 Status: Active', '🔄 โหลดใหม่': '🔄 Reload', '🔒 ล็อค': '🔒 Lock',
  'กำลังดึงข้อมูล...': 'Loading data…', '➕ เพิ่มเมนูใหม่': '➕ Add Dish', 'ไม่พบเมนูอาหาร': 'No dishes found', '✏️ แก้ไข': '✏️ Edit', '🗑️ ลบ': '🗑️ Delete',
  '➕ สร้างสำรับใหม่': '➕ Create Deck', '✏️ แก้ไขสำรับ': '✏️ Edit Deck',
  'ชื่ออาหาร (ภาษาไทย) *': 'Dish Name (Thai) *', 'ชื่ออาหาร (ภาษาอังกฤษ)': 'Dish Name (English)', 'หมวดหมู่อาหาร (Category)': 'Category',
  '➕ เพิ่ม URL': '➕ Add URL', '★ รูปปก': '★ Cover Photo', 'ตั้งเป็นปก': 'Set as Cover', 'ข้อมูลโภชนาการและพลังงาน': 'Nutrition & Energy',
  'พลังงาน (kcal)': 'Calories (kcal)', 'คาร์โบไฮเดรต (g)': 'Carbohydrates (g)', 'ไขมัน (g)': 'Fat (g)', 'โซเดียม (mg)': 'Sodium (mg)',
  'แท็กอาหาร (Tags)': 'Food Tags', 'เพิ่ม': 'Add', '💾 บันทึกข้อมูล': '💾 Save', 'รหัสสำรับ (Deck Code)': 'Deck Code',
  'คำอธิบายสำรับ': 'Deck Description', 'สถานะสาธารณะ (เปิดให้ทุกคนใช้งานได้):': 'Public (available to everyone):', 'ล้างทั้งหมด': 'Clear All',
  '💾 บันทึกสำรับ': '💾 Save Deck', '🍽️ เลือกเมนูอาหารเข้าสำรับ': '🍽️ Choose Dishes for Deck', '✓ เสร็จสิ้น': '✓ Done',
  '✕ ยกเลิกทั้งหน้านี้': '✕ Clear This Page', 'ยังไม่ได้เลือกเมนูใดๆ ในสำรับนี้': 'No dishes selected for this deck yet',
  'ไม่พบเมนูอาหารที่ค้นหา': 'No matching dishes found', '👉 แตะที่นี่เพื่อดูเมนูทั้งหมดและเลือกเข้าสำรับ': '👉 Tap here to browse and add dishes',
  '✓ ในสำรับ': '✓ Added', '+ เลือก': '+ Add', 'ทุกหมวดหมู่': 'All Categories', 'ทั่วไป': 'General', 'สตรีทฟู้ด': 'Street Food',
  'ก๋วยเตี๋ยว/เส้น': 'Noodles', 'อาหารจานเดียว/ข้าว': 'Rice Dishes', 'ซีฟู้ด/ทะเล': 'Seafood', 'สุขภาพ/คลีน': 'Healthy', 'ของหวาน': 'Desserts', 'เครื่องดื่ม': 'Drinks',
  'อีเมล (Email)': 'Email', 'รหัสผ่าน (Password)': 'Password', 'ยืนยันรหัสผ่าน (Confirm Password)': 'Confirm Password',
  'อย่างน้อย 6 ตัวอักษร': 'At least 6 characters', 'พิมพ์รหัสผ่านอีกครั้ง': 'Re-enter your password', 'สมัครสมาชิกใหม่': 'Create Account', '🚀 เข้าสู่ระบบและบันทึกข้อมูล': '🚀 Sign In & Save', '✨ สมัครสมาชิกและบันทึกข้อมูล': '✨ Create Account & Save',
  '* คุณยังสามารถเล่นสุ่มอาหารกับเพื่อนได้ตามปกติโดยไม่ต้องล็อกอิน': '* You can still play with friends without signing in.',
  'อีเมลและรหัสผ่านไม่ถูกต้อง': 'Invalid email or password', 'กรุณากรอกอีเมลและรหัสผ่าน': 'Enter your email and password',
  'รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน': 'Passwords do not match', 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร': 'Password must be at least 6 characters',
  'เกิดข้อผิดพลาดในการเชื่อมต่อ': 'A connection error occurred', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง': 'Incorrect email or password',
  'อีเมลนี้ถูกลงทะเบียนไว้แล้ว กรุณากดเข้าสู่ระบบ': 'This email is already registered. Please sign in.',
  'สำเร็จ': 'Success', 'ผิดพลาด': 'Error', 'เกิดข้อผิดพลาด': 'Something went wrong', 'ข้อผิดพลาด': 'Error',
  'กรุณากรอกข้อมูล': 'Missing Information', 'แจ้งเตือน': 'Notice', 'กรุณาระบุชื่ออาหาร': 'Enter a dish name',
  'กรุณาระบุชื่อสำรับอาหาร': 'Enter a deck name', 'เมนูน้อยเกินไป': 'Not Enough Dishes',
  'กรุณาเลือกหรือเพิ่มเมนูอาหารอย่างน้อย 2 รายการสำหรับสำรับนี้': 'Select or add at least 2 dishes to this deck.',
  'ไม่สามารถสร้างสำรับได้': 'Could not create the deck', 'ไม่พบสำรับ': 'Deck Not Found', 'ไม่สามารถค้นหาสำรับได้': 'Could not search decks',
  'ต้องการสิทธิ์': 'Permission Required', 'กรุณาอนุญาตให้เข้าถึงรูปภาพเพื่อเลือกรูปอาหาร': 'Allow photo access to choose a dish photo.',
  'ไม่สามารถเปิดคลังรูปภาพได้': 'Could not open the photo library', 'อัปโหลดรูปไม่สำเร็จ แต่จะเพิ่มเมนูโดยไม่มีรูปแทน': 'Photo upload failed. The dish will be added without a photo.',
  'กรุณาระบุชื่อผู้เล่น': 'Enter a player name', 'กรุณากรอกรหัสห้อง 6 หลัก': 'Enter the 6-character room code',
  'ไม่สามารถโหลดสำรับอาหารได้': 'Could not load food decks', 'ไม่สามารถสร้างห้องได้': 'Could not create the room', 'ไม่สามารถเข้าร่วมห้องได้': 'Could not join the room', 'ไม่สามารถเริ่มได้': 'Could not start', 'ห้องสำหรับชวนเพื่อน': 'Room code to invite friends',
  'สร้างสำรับ': 'Create a Deck', 'อาหารจานนี้': 'This dish',
  'ประหยัดแคลอรี่': 'Lower calorie', 'น้อย': 'Low', 'ปานกลาง': 'Moderate', 'สูง': 'High',
  'แคลอรี่': 'Calories', 'คาร์บ': 'Carbs', 'โซเดียม': 'Sodium', 'ไขมัน': 'Fat', 'ไข่ดาว': 'Fried egg',
  'พิเศษกับข้าว': 'Extra side dish', 'ชานม': 'Milk tea', 'น้ำซุป': 'Soup', 'รสจัด': 'Spicy', 'ไม่เผ็ด': 'Mild',
  'หมู': 'Pork', 'ไก่': 'Chicken', 'เนื้อวัว': 'Beef', 'อาหารทะเล': 'Seafood', 'ฮาลาล': 'Halal',
  'มังสวิรัติ': 'Vegetarian', 'สุขภาพดี': 'Healthy', 'เส้น': 'Noodles', 'ข้าว': 'Rice', 'ซุป': 'Soup', 'ของทอด': 'Fried',
  'แคลอรี่รวมวันนี้': 'Today’s Calories', 'ได้รับพลังงานไปแล้ว ': 'You have consumed ', ' ของเป้าหมายประจำวัน': ' of your daily target', 'กรัม': 'grams', 'จานสะอาด': 'Zero-Waste Plates', 'คุณประหยัดขยะอาหารได้ ': 'You prevented ', 'มื้อที่บันทึก': 'Logged Meals', 'เลือกรับประทาน': 'Choose to Eat',
  'ยืนยันลบ': 'Confirm Delete', 'ลบข้อมูล': 'Delete', 'ยืนยันการลบ': 'Confirm deletion', 'ข้อจำกัด': 'Restrictions',
  'ระบบจัดการข้อมูล': 'Admin Dashboard', 'กำลังโหลดข้อมูล...': 'Loading data…', 'กำลังบันทึก...': 'Saving…',
  'กำลังอัปโหลด...': 'Uploading…', 'รายการอาหาร': 'Dishes', 'สำรับอาหาร': 'Food Deck', 'เมนูอาหาร': 'Dish',
  'ไม่สามารถบันทึกได้': 'Could not save', 'ไม่สามารถลบได้': 'Could not delete', 'ไม่สามารถโหลดข้อมูลได้': 'Could not load data',
  'กรุณาระบุชื่ออาหาร (ภาษาไทย)': 'Enter the dish name in Thai', 'แก้ไขเมนูเรียบร้อยแล้ว': 'Dish updated successfully',
  'เพิ่มเมนูใหม่เรียบร้อยแล้ว': 'Dish added successfully', 'ไม่สามารถบันทึกเมนูอาหารได้': 'Could not save the dish',
  'ไม่สามารถลบเมนูอาหารได้': 'Could not delete the dish', 'สามารถเพิ่มรูปได้สูงสุด 6 รูปต่อหนึ่งเมนู': 'You can add up to 6 photos per dish.',
  'กรุณาอนุญาตให้แอปเข้าถึงคลังรูปภาพเพื่อเลือกรูปอาหาร': 'Allow photo library access to choose dish photos.',
  'อัปเดตสำรับเรียบร้อยแล้ว': 'Deck updated successfully', 'สร้างสำรับใหม่เรียบร้อยแล้ว': 'Deck created successfully',
  'ไม่สามารถบันทึกสำรับได้': 'Could not save the deck', 'ไม่สามารถลบสำรับได้': 'Could not delete the deck',
  'เลือกทั้งหมดที่แสดง': 'Select all shown', 'เลือกเมนู': 'Select dishes', 'ล้างทั้งหน้า': 'Clear this page',
  'ค้นหาเมนู (ชื่อ, หมวด, แท็ก)...': 'Search dishes (name, category, tags)…',
  'ค้นหาสำรับ (ชื่อ, รหัส, คำอธิบาย)...': 'Search decks (name, code, description)…',
  'เช่น กะเพราไก่ไข่ดาว': 'e.g. Basil Chicken with Fried Egg', 'e.g. Basil Chicken with Fried Egg': 'e.g. Basil Chicken with Fried Egg',
  'หรือพิมพ์หมวดหมู่เอง': 'Or enter a custom category', 'หรือวาง Image URL (https://...)': 'Or paste an image URL (https://…)',
  'เพิ่มแท็กเฉพาะ...': 'Add a custom tag…', 'เช่น อาหารจานด่วนยอดฮิต': 'e.g. Popular quick meals',
  'เว้นว่างไว้เพื่อสร้างรหัสอัตโนมัติ (เช่น DECK-XXXX)': 'Leave blank to generate a code (e.g. DECK-XXXX)',
  'คำอธิบายสั้นๆ ของสำรับนี้...': 'A short description of this deck…',
  'เลือกแล้ว': 'Selected', 'ในสำรับนี้': 'In This Deck', 'ทั้งหมด': 'All', 'บันทึก': 'Save', 'บันทึกสำรับ': 'Save Deck',
  'ชื่อเล่นของคุณ': 'Your nickname', 'ผู้เล่น': 'Players', 'คน': 'people', 'รหัสห้อง': 'Room Code', 'ห้อง': 'Room',
  '📷 เลือกรูป': '📷 Choose Photo', 'อัปโหลดรูปไม่สำเร็จ: ': 'Photo upload failed: ', 'รูปภาพเรียบร้อยแล้ว': 'photos uploaded successfully',
  'เปิด Google Maps ไม่สำเร็จ': 'Could not open Google Maps', 'กรุณาลองเปิด Google Maps แล้วค้นหาชื่อเมนูนี้ใกล้ฉัน': 'Open Google Maps and search for this dish nearby.',
  'ค้นหาร้านอาหารเมนู': 'Find restaurants serving ', 'ใกล้ฉันใน Google Maps': ' nearby in Google Maps',
  'ค้นหาร้านอาหาร': 'Find restaurants', 'ใช้ตำแหน่งชั่วคราว': 'Uses your location temporarily', 'กรุณากรอกชื่ออาหาร': 'Enter a dish name',
  'ไม่สามารถสุ่มใหม่ได้': 'Could not start a new round', 'บันทึกสุขภาพเรียบร้อย 🎉': 'Saved to your health journal 🎉',
  'ลงในประวัติส่วนตัวของคุณแล้ว': 'to your personal history.', 'ขนาดปกติ': 'Regular Portion', 'ลดข้าว': 'Less Rice',
  'ลดขยะอาหาร': 'Reduce food waste', 'กำลังเปิดใช้งาน': 'Active',
  'หมวดหมู่': 'Category', 'แท็ก': 'Tags', 'ข้อมูลโภชนาการ': 'Nutrition Facts', 'รหัสสำรับของคุณ': 'Your Deck Code',
  'สำรับนี้': 'this deck', 'เลือกเมนูอาหาร': 'Choose Dishes', 'ไม่พบรายการ': 'No items found', 'กำลังค้นหา...': 'Searching…',
  'กำลังอัปโหลด': 'Uploading', 'เลือกแล้ว ': 'Selected ', ' เมนู': ' dishes', 'และแชร์รหัสสำรับนำไปสุ่มปัดด้วยกัน': 'and share the code to swipe together.',
  'เพิ่มรายการ': 'Add Item', 'สำเร็จ!': 'Success!', 'ระบบจะคัดกรองออกจากสำรับทุกคน': 'We’ll filter these from the group deck.',
  'ไม่กินเนื้อวัว': 'No beef', 'ไม่กินหมู': 'No pork', 'แพ้อาหารทะเล': 'Seafood allergy',
  'ฮาลาล (Halal)': 'Halal', 'มังสวิรัติ (Veggie)': 'Vegetarian', 'รักษ์โลก (Low CO₂)': 'Eco-friendly (Low CO₂)',
  'งบประหยัด (<70฿)': 'Budget-friendly (<฿70)', 'สถานะ: กำลังเปิดใช้งาน': 'Status: Active', 'สุ่มคนเดียวทันใจ': 'Quick Solo Pick', 'รับประทานได้': 'I’d eat this', 'อยากรับประทานเป็นพิเศษ': 'Really want this', 'โปรตีน (Protein)': 'Protein', 'คาร์โบไฮเดรต (Carbohydrates)': 'Carbohydrates',
  'ไขมันรวม (Total Fat)': 'Total Fat', 'คิดเป็น ': 'That’s ', ' ของเป้าหมาย 2,000 kcal ต่อวัน': ' of the 2,000 kcal daily target', 'ลดข้าว (-80 kcal / เลี่ยงเศษข้าวเหลือ)': 'Less Rice (-80 kcal / Reduce leftovers)',
  'มื้ออาหารรักษ์โลก (Eco & Zero Waste)': 'Sustainable Meal (Eco & Zero Waste)', 'สัญญาทานหมดเกลี้ยง (Zero Waste Plate)': 'Zero-Waste Promise', 'บันทึกมื้อเพิ่ม': 'Log Another Meal', 'เพิ่ม URL': 'Add URL',
  'สิทธิ์การเข้าถึง': 'Permission Required', 'เลือกเมนูอาหารเข้าสำรับ': 'Choose dishes for this deck',
  '1. เลือกจากเมนูที่มีในระบบ': '1. Choose from existing dishes', '2. หรือเพิ่มเมนูใหม่พร้อมรูปภาพอาหาร': '2. Or add a new dish with photos',
  'แชร์รหัสให้เพื่อน': 'Share the code with friends', 'สุ่มอาหารทันที': 'Start Swiping', 'กดปุ่ม': 'Tap',
  'เพิ่มเมนูนี้ลงในสำรับ': 'Add this dish to the deck',
  'ค้นหารหัสสำรับ': 'Search deck code', 'สร้างชุดเมนูของแก๊งเพื่อน': 'Create a deck for your group',
  'บอกเพื่อนว่าสำรับนี้เหมาะกับมื้อไหน...': 'Tell friends what this deck is for…',
  'เช่น ร้านเด็ดรอบออฟฟิศ, เมนูคลีนสายฟิต': 'e.g. Office Lunch Spots, Healthy Meals',
  'เช่น ข้าวหมูกรอบหน้า ม., ก๋วยเตี๋ยวต้มยำพิเศษ': 'e.g. Crispy Pork Rice, Special Tom Yum Noodles',
  'เพิ่มเมนูใหม่': 'Add a New Dish', 'เลือกสำรับอาหารที่จะใช้เล่น': 'Choose a Food Deck',
  'ค้นหาสำรับ': 'Search Decks', 'ไม่พบสำรับที่มีรหัส': 'No deck found with code', 'กรุณาเลือกเมนู': 'Choose a dish',
  'ปล่อยก๊าซเรือนกระจกต่ำมาก ดีต่อโลกสูงสุด': 'Very low greenhouse gas emissions. Best for the planet.',
  'ปล่อยก๊าซเรือนกระจกระดับมาตรฐานของมื้ออาหารทั่วไป': 'Average greenhouse gas emissions for a typical meal.',
  'ครบจำนวนแล้ว': 'Limit reached', 'ติดต่อผู้ดูแลระบบเพื่อเพิ่มบัญชีนี้ในรายชื่อ Admin': 'Contact the administrator to add this account to the Admin list.',
  'นักชิมสายลุย': 'Foodie', 'บันทึกเรียบร้อย': 'Saved', 'พร้อมสถิติรักษ์โลก 🌿': 'with eco stats 🌿',
  'ค่าต่อเมนูเป็นค่าประมาณ อาจเปลี่ยนตามสูตรและปริมาณจริง': 'Values per dish are estimates and may vary by recipe and portion size.',
  'ค่าคาร์บอนเป็นค่าประมาณจากประเภทอาหาร': 'Carbon values are estimated from the food category.',
  'ตัวเลขเป็นค่าประมาณจากเมนูที่บันทึกและอาจต่างตามสูตรหรือปริมาณจริง': 'Values are estimates based on logged dishes and may vary by recipe or portion size.',
  'ค่าคาร์บอนและขยะอาหารเป็นค่าประมาณ': 'Carbon and food-waste figures are estimates.',
  'บันทึกการโหวตไม่สำเร็จ': 'Vote not saved', 'ลองอีกครั้งได้เลย เมนูนี้ยังไม่ถูกข้าม': 'Please try again. This dish has not been skipped.',
  'ตรวจสอบอินเทอร์เน็ตแล้วลองปัดเมนูนี้อีกครั้ง': 'Check your internet connection and swipe this dish again.',
  'ส่งโหวตแล้ว': 'Vote submitted', 'ระบบกำลังรอสรุปผล โปรดรอสักครู่หรือกลับเข้าห้องอีกครั้ง': 'Waiting for the group result. Please wait or rejoin the room.',
  'ภาษาไทย': 'Thai', 'ยืนยันการลบสำรับ': 'Confirm deck deletion', 'รอเพื่อน…': 'Waiting for friends…',
  'ร้านอาหาร': 'restaurants', 'ลบสำรับ': 'Delete Deck', 'สามารถเพิ่มรูปได้สูงสุด 6 รูปต่อเมนู': 'You can add up to 6 photos per dish.',
  'สุขภาพ': 'Health', 'เข้าสู่ระบบ Admin': 'Admin Sign In', 'เข้าสู่ระบบด้วยบัญชีที่ได้รับสิทธิ์ Admin เพื่อจัดการข้อมูล': 'Sign in with an authorized Admin account to manage data.',
  'เข้าสู่ระบบเพื่อบันทึกสุขภาพ': 'Sign in to save your health data', 'ใกล้': 'near', 'ใกล้ฉัน': 'near me',
  'ใช้บัญชีที่ผู้ดูแลระบบอนุญาตไว้': 'Use an account authorized by an administrator.', 'ไม่สามารถออกจากระบบได้': 'Could not sign out',
  '✏️ แก้ไขสำรับอาหาร': '✏️ Edit Deck', '✏️ แก้ไขเมนูอาหาร': '✏️ Edit Dish',
  '➕ สร้างสำรับอาหารใหม่': '➕ Create a New Food Deck', '➕ เพิ่มเมนูอาหารใหม่': '➕ Add a New Dish',
  '🌐 สาธารณะ': '🌐 Public', '🌟 ยอดฮิต': '🌟 Popular', '🌱 รักษ์โลก': '🌱 Eco-friendly',
  '🏔️ เชียงใหม่ Wongnai': '🏔️ Chiang Mai Picks', '👥 ของผู้ใช้': '👥 Community',
  '🔍 ค้นหาสำรับ (ชื่อ, รหัส, คำอธิบาย)...': '🔍 Search decks (name, code, description)…',
  '🔍 ค้นหาเมนู (ชื่อ, หมวด, แท็ก)...': '🔍 Search dishes (name, category, tags)…', '🔒 ส่วนตัว': '🔒 Private',
  '🥗 สายคลีน': '🥗 Healthy',
  'วัตถุดิบปล่อยคาร์บอนสูง (เช่น เนื้อวัว) แนะนำสลับทานเมนูอื่น': 'High-carbon ingredients (such as beef). Consider choosing other dishes sometimes.',
  'เกรด A (คาร์บอนต่ำมาก)': 'Grade A (Very Low Carbon)', 'เกรด B (คาร์บอนปานกลาง)': 'Grade B (Medium Carbon)', 'เกรด C (คาร์บอนสูง)': 'Grade C (High Carbon)', 'มื้อที่บันทึกวันนี้': 'Meals Logged Today',
  'กรอกชื่ออาหาร (ภาษาไทย)': 'Enter the dish name in Thai', 'กดเพื่อเริ่ม': 'Tap to start',
  'สมัครสมาชิกและบันทึกข้อมูล': 'Create Account & Save', 'เข้าสู่ระบบและบันทึกข้อมูล': 'Sign In & Save',
  'คุณยังสามารถเล่นสุ่มอาหารกับเพื่อนได้ตามปกติโดยไม่ต้องล็อกอิน': 'You can still play with friends without signing in.',
  'สร้างบัญชีหรือเข้าสู่ระบบเพื่อบันทึกประวัติโภชนาการของคุณอย่างถาวร': 'Sign in to save your nutrition history permanently.',
  'จากทั้งหมด': 'of', 'ทั้งหมด (': 'All (', 'รายการ': 'items', 'รายการ):': 'items):',
  'รหัสสำรับ:': 'Deck Code:', 'กดเริ่มโหวต...': 'Tap to start swiping…', 'รอ': 'Waiting',
  'ยังไม่มีรูปภาพ (สามารถเพิ่มได้สูงสุด 6 รูป)': 'No photos yet (up to 6 photos allowed)',
  'ยังไม่มีเมนูในสำรับนี้ (แตะปุ่ม "เลือกเมนูอาหารเข้าสำรับนี้" ด้านบนเพื่อเลือก)': 'This deck has no dishes yet. Tap “Choose dishes for this deck” above.',
  'ระบบจัดการข้อมูลผู้ดูแลระบบถูกปิดอยู่ตามการตั้งค่า เพื่อความปลอดภัยในการใช้งานจริง': 'Admin tools are disabled in this build for production security.',
  'รายการอาหารในสำรับนี้ (': 'Dishes in this deck (', 'รายการอาหารในสำรับ (': 'Dishes in deck (',
  'รูปภาพเมนูอาหาร (': 'Dish photos (', 'เมนูที่เพิ่ม)': 'dishes added)', 'เมนูที่เลือกไว้แล้ว (': 'already selected (',
  'เมนู)': 'dishes)', 'เมนู (แตะเพื่อเปิดรายการเลือกแบบเต็มจอ)': 'dishes (tap to open the full-screen picker)',
  'เลือกเมนูอาหารเข้าสำรับนี้': 'Choose dishes for this deck', 'เลือกแล้ว)': 'selected)', 'แสดง': 'Show', 'โดยเปลี่ยน': 'by changing',
  '★ รูปแรกสุดคือรูปปก (Cover)': '★ The first photo is the cover', '✅ ในสำรับนี้ (': '✅ In this deck (',
  '✓ เลือกทั้งหมดที่แสดง (': '✓ Select all shown (', '✨ สร้างสำรับอาหารใหม่': '✨ Create a New Food Deck',
  '🍽️ รายการอาหาร (': '🍽️ Dishes (', '🎲 สุ่มด้วยสำรับนี้': '🎲 Use This Deck',
  '🎲 สุ่มอาหารด้วยสำรับนี้เลย': '🎲 Swipe This Deck', '🎴 สำรับอาหาร (': '🎴 Food Decks (',
  '💡 วิธีเปิดใช้งาน: แก้ไขไฟล์': '💡 To enable: edit the file', '💪 โปรตีน': '💪 Protein',
  '📤 แชร์รหัส': '📤 Share Code', '📦 จำนวนอาหารในสำรับ:': '📦 Dishes in this deck:',
  '📸 เลือกรูปจากเครื่อง (เลือกได้หลายรูป)': '📸 Choose photos from your device (multiple allowed)',
  '🔄 รีเฟรช': '🔄 Refresh', '🚗 ปล่อยก๊าซเทียบเท่าขับรถยนต์:': '🚗 Equivalent car emissions:',
  '🚗 เทียบเท่าการปล่อยก๊าซจากการขับรถยนต์ประมาณ': '🚗 Equivalent to driving about',
  'กม.': 'km', 'กรัม (': 'g (', 'มก. (': 'mg (',
  '% ของเป้าหมาย 2,000 kcal ต่อวัน': '% of the 2,000 kcal daily target', '% ของเป้าหมายประจำวัน': '% of your daily target',
  'มื้อที่บันทึกวันนี้ (': 'Meals Logged Today (', 'สำรับอาหารทั้งหมด (': 'All Food Decks (',
  '• โปรตีน': '• Protein',
};

let activeLanguage: Language = 'th';
let languagePersistence: Promise<void> = Promise.resolve();

export function translateText(value: string, language: Language = activeLanguage): string {
  if (language === 'th') return value;
  const exact = ENGLISH[value];
  if (exact) return exact;

  const normalized = value.replace(/\s+/g, ' ').trim();
  const translated = ENGLISH[normalized];
  if (translated) {
    const leading = value.match(/^\s*/)?.[0] ?? '';
    const trailing = value.match(/\s*$/)?.[0] ?? '';
    return `${leading}${translated}${trailing}`;
  }

  const patterns: Array<[RegExp, string]> = [
    [/^ฉันกินจานนี้ \((.+) kcal\)$/, 'I Ate This ($1 kcal)'],
    [/^ประมาณขยะอาหารที่ป้องกันได้ ~(.+)g 🌍$/, 'Estimated food waste prevented: ~$1g 🌍'],
    [/^ห้อง (.+)$/, 'Room $1'],
    [/^รอ (.+) กดเริ่มโหวต\.\.\.$/, 'Waiting for $1 to start swiping…'],
    [/^(.+) คน$/, '$1 people'],
    [/^สมาชิกในห้อง \((\d+)\)$/, 'Room Members ($1)'],
    [/^สำรับอาหารทั้งหมด \((\d+)\)$/, 'All Food Decks ($1)'],
    [/^รายการอาหารในสำรับ \((\d+) เมนู\)$/, 'Dishes in This Deck ($1)'],
    [/^มื้อที่บันทึกวันนี้ \((\d+)\)$/, 'Meals Logged Today ($1)'],
    [/^เลือกแล้ว (\d+) เมนู$/, '$1 dishes selected'],
    [/^โปรตีน (.+)g$/, 'Protein $1g'],
    [/^คาร์บ (.+)g$/, 'Carbs $1g'],
    [/^เพิ่ม "(.+)" เรียบร้อยแล้ว$/, 'Added "$1" successfully.'],
    [/^บันทึก "(.+)" เรียบร้อยแล้ว$/, 'Saved "$1" successfully.'],
    [/^บันทึก "(.+)" \((.+) kcal\)(.*) ลงในประวัติส่วนตัวของคุณแล้ว$/, 'Saved "$1" ($2 kcal)$3 to your personal history.'],
    [/^ไม่พบสำรับที่มีรหัส "(.+)"$/, 'No deck found with code "$1".'],
    [/^สร้างบัญชีหรือเข้าสู่ระบบเพื่อบันทึก (.+) \((.+) kcal\) เข้าสู่ประวัติสุขภาพส่วนตัวของคุณ$/, 'Create an account or sign in to save $1 ($2 kcal) to your personal health history.'],
    [/^ยืนยันการลบเมนู "(.+)" หรือไม่\?$/, 'Delete dish "$1"?'],
    [/^ยืนยันการลบสำรับ "(.+)" หรือไม่\?$/, 'Delete deck "$1"?'],
    [/^คุณแน่ใจหรือไม่ว่าต้องการลบเมนู "(.+)"\?$/, 'Are you sure you want to delete "$1"?'],
    [/^คุณแน่ใจหรือไม่ว่าต้องการลบสำรับ "(.+)"\?$/, 'Are you sure you want to delete the deck "$1"?'],
    [/^สำรับอาหาร: (.+)$/, 'Food Deck: $1'],
    [/^🍽️ มาสุ่มอาหารด้วยสำรับ "(.+)" บนแอป KinRaiDee กัน!\s*ใส่รหัสสำรับ: (.+)$/, '🍽️ Let’s swipe through "$1" on KinRaiDee!\nEnter deck code: $2'],
    [/^เข้าร่วมห้องเลือกอาหารใน KinRaiDee! รหัสห้อง: (.+)$/, 'Join my KinRaiDee food room! Room code: $1'],
    [/^🎉 บันทึกและสร้างสำรับ \((\d+) เมนู\)$/, '🎉 Save and Create Deck ($1 dishes)'],
    [/^ได้รับพลังงานไปแล้ว (\d+)% ของเป้าหมายประจำวัน$/, 'You’ve reached $1% of your daily calorie target'],
    [/^🚗 ปล่อยก๊าซเทียบเท่าขับรถยนต์: ~(.+) กม\.$/, '🚗 Equivalent to driving ~ $1 km'],
    [/^🌱 ลดขยะฝังกลบ (.+)g$/, '🌱 Prevented $1g from going to landfill'],
    [/^(.+) เมนู$/, '$1 dishes'],
    [/^(.+) kcal$/, '$1 kcal'],
    [/^ยืนยันการลบ$/, 'Confirm deletion'],
    [/^(.+) ชอบเมนูนี้$/, '$1 likes this dish'],
    [/^สำรับอาหารทั้งหมด \((\d+)\)$/, 'All Food Decks ($1)'],
    [/^🍽️ (\d+) เมนู$/, '🍽️ $1 dishes'],
    [/^โปรตีน (.+)g$/, 'Protein $1g'],
    [/^คาร์โบไฮเดรต (.+) กรัม \((\d+)%\)$/, 'Carbohydrates $1 g ($2%)'],
    [/^ไขมันรวม (.+) กรัม \((\d+)%\)$/, 'Total fat $1 g ($2%)'],
    [/^โซเดียม (.+) มก\. \((\d+)%\)$/, 'Sodium $1 mg ($2%)'],
    [/^🚗 เทียบเท่าการปล่อยก๊าซจากการขับรถยนต์ประมาณ (.+) กม\.$/, '🚗 Equivalent to driving about $1 km'],
  ];
  for (const [pattern, replacement] of patterns) {
    if (pattern.test(normalized)) return normalized.replace(pattern, replacement);
  }
  const enumTranslations: Record<string, string> = {
    general: 'General', street_food: 'Street Food', noodles: 'Noodles', rice_dishes: 'Rice Dishes',
    seafood: 'Seafood', healthy: 'Healthy', dessert: 'Desserts', beverage: 'Drinks', all: 'All',
    spicy: 'Spicy', non_spicy: 'Mild', pork: 'Pork', chicken: 'Chicken', beef: 'Beef',
    halal: 'Halal', vegetarian: 'Vegetarian',
  };
  if (enumTranslations[normalized]) {
    const leading = value.match(/^\s*/)?.[0] ?? '';
    const trailing = value.match(/\s*$/)?.[0] ?? '';
    return `${leading}${enumTranslations[normalized]}${trailing}`;
  }
  return value;
}

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => Promise<void>;
  ready: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('th');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((saved) => {
        if (!mounted) return;
        const next: Language = saved === 'en' ? 'en' : 'th';
        activeLanguage = next;
        setLanguageState(next);
      })
      .catch(() => {
        activeLanguage = 'th';
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => { mounted = false; };
  }, []);

  const setLanguage = useCallback(async (next: Language) => {
    activeLanguage = next;
    setLanguageState(next);
    languagePersistence = languagePersistence
      .catch(() => undefined)
      .then(() => AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next));
    try {
      await languagePersistence;
    } catch {
      // Keep the in-memory choice for this session if persistence is unavailable.
    }
  }, []);

  const value = useMemo(() => ({ language, setLanguage, ready }), [language, setLanguage, ready]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
}

export function getCurrentLanguage(): Language {
  return activeLanguage;
}

export function getMenuName(menu: { name_th: string; name_en?: string | null }, language: Language): string {
  return language === 'en' ? menu.name_en?.trim() || menu.name_th : menu.name_th;
}




