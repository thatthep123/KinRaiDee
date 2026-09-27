# 📋 KinRaiDee - Project Specifications & Functional Requirements

## 1. ขอบเขตระบบ (System Scope)
KinRaiDee มุ่งเน้นการแก้ปัญหา 2 มิติหลัก:
1. **มิติด้านสังคมและกลุ่มเพื่อน (Social Group Dynamics):** ลดความขัดแย้งและความเกรงใจในการเลือกร้าน/เมนูอาหารประจำวัน ด้วยกลไกการปัดการ์ดแบบเรียลไทม์
2. **มิติด้านสุขภาพส่วนบุคคล (Personal Health & Nutrition):** ช่วยให้ผู้ใช้ทราบว่าสิ่งที่ตนเองกินในแต่ละมื้อมีพลังงานและสารอาหารเท่าไร โดยไม่ต้องเสียเวลากรอกทีละรายการ

---

## 2. รายละเอียดข้อกำหนดเชิงฟังก์ชัน (Functional Requirements)

### FR-1: ระบบห้องและการเข้าร่วม (Room Management & Onboarding)
* **FR-1.1 Host Room Creation:** เจ้าของห้องสามารถกดปุ่ม "สร้างห้องใหม่" ระบบจะสุ่มรหัสห้อง 6 ตัวอักษร (เช่น `KIN888`) และสร้าง Session ในฐานข้อมูล
* **FR-1.2 Guest Quick-Join:** ผู้เข้าร่วมกรอกรหัส 6 หลัก หรือสแกน QR Code พร้อมระบุชื่อเล่น (Nickname) และเลือกไอคอนอิโมจิ (Avatar Emoji)
* **FR-1.3 Realtime Lobby Presence:** หน้าห้องจะแสดงรายชื่อและจำนวนคนที่ออนไลน์อยู่ในห้องสดๆ ผ่าน Supabase Realtime Presence

### FR-2: ตัวกรองรวมใจ (Collaborative Veto Filter)
* **FR-2.1 Personal Dietary Restrictions:** ในหน้า Lobby ผู้ใช้แต่ละคนสามารถกดเปิด/ปิดเงื่อนไขของตัวเองได้:
  * `no_spicy`: ไม่กินเผ็ด
  * `no_beef`: ไม่กินเนื้อวัว
  * `no_seafood`: แพ้อาหารทะเล
  * `vegetarian`: มังสวิรัติ
  * `halal`: ฮาลาล
  * `budget_friendly`: งบประหยัด (< 70 บาท)
* **FR-2.2 Collective Aggregation:** ระบบจะรวบรวม Tag ข้อห้ามของทุกคน (`UNION of all veto tags`) และกรองสำรับการ์ดเมนูให้อัตโนมัติ
* **FR-2.3 Neutral Auto-Fill:** หากเมนูที่ตรงเงื่อนไขเหลือน้อยกว่า 10 รายการ ระบบจะดึงเมนูที่มีแฟล็ก `is_neutral_dish = true` มาเติมสำรับให้ครบ

### FR-3: กลไกการปัดการ์ดและการแข่งขัน (Swipe & Match Mechanics)
* **FR-3.1 Swipe Actions:**
  * ปัดซ้าย (Pass): บันทึกคะแนน `0`
  * ปัดขวา (Like): บันทึกคะแนน `+1`
  * ปัดขึ้น (Swipe Up / Craving 🔥): บันทึกคะแนน `+2`
* **FR-3.2 Realtime Hype Alert:** เมื่อเกิด Swipe Up ระบบจะ Broadcast ข้อความ `{ event: 'hype_alert', user: 'ชื่อเพื่อน', dish: 'ชื่อเมนู' }` เพื่อแสดงไฟลุกบนหน้าจอเพื่อนทุกคน
* **FR-3.3 Live Reactions:** ผู้ใช้สามารถกดส่ง Floating Sticker และเสียงเอฟเฟกต์ (เช่น เสียงท้องร้อง) ระหว่างปัดได้
* **FR-3.4 Automated Match Trigger:** PostgreSQL Function `check_room_match()` จะคำนวณทันทีที่ผู้ใช้ปัดการ์ด หากทุกคนปัด Like เมนูเดียวกัน หรือมีคะแนนสูงสุดเกินเกณฑ์ ระบบจะเปลี่ยนสถานะห้องเป็น `matched` อัตโนมัติ

### FR-4: สุขภาพและโภชนาการประจำวัน (Health & Nutrition Tracker)
* **FR-4.1 Nutrition Quick Badge:** ทุกการ์ดแสดงค่าพลังงาน (แคลอรี่) และโปรตีน
* **FR-4.2 Nutrition Details Sheet:** แตะการ์ดเพื่อเปิดดู Carbs, Fat, Sodium และสัดส่วนเทียบกับมาตรฐานพลังงาน 2,000 kcal ต่อวัน
* **FR-4.3 One-Tap Intake Logging:** หลังได้เมนูสรุป สามารถกดปุ่ม "ฉันกินจานนี้" พร้อมตัวเลือกเสริม (เช่น เพิ่มไข่ดาว +70 kcal)
* **FR-4.4 Daily Nutrition Dashboard:** แสดงวงแหวนแคลอรี่ประจำวันและการกระจายตัวของสารอาหาร (Macro Ratio)

### FR-5: สำรับการ์ดเฉพาะกลุ่ม (Custom Decks)
* **FR-5.1 Create Custom Deck:** ตั้งชื่อเด็ค ใส่คำอธิบาย และเลือกเมนูเดิมหรือเพิ่มเมนูใหม่
* **FR-5.2 Photo Upload:** ถ่ายรูปหรือเลือกรูปอาหาร อัปโหลดขึ้น Supabase Storage Bucket `dish-images`
* **FR-5.3 Deck Sharing:** แชร์ Deck Code ให้เพื่อนนำไปเล่นในห้องของกลุ่มตนเองได้

### FR-6: ความยั่งยืนระดับสากลและป้องกันขยะอาหาร (Global Sustainability: Carbon Footprint & Food Waste Prevention)
* **FR-6.1 Carbon Footprint Indicator:** ทุกเมนูจัดเก็บและแสดงค่าก๊าซเรือนกระจก `carbon_kg_co2e` (kg CO₂e) พร้อม Eco-Tier Badge (🟢 เกรด A คาร์บอนต่ำ / 🟡 เกรด B ปานกลาง / 🔴 เกรด C สูง)
* **FR-6.2 Collaborative Low Carbon Filter:** ตัวกรอง Veto "🌿 รักษ์โลก (Low CO₂)" ในห้องสุ่ม ช่วยให้กลุ่มเพื่อนคัดกรองเฉพาะเมนูที่เป็นมิตรต่อสิ่งแวดล้อม
* **FR-6.3 Smart Portion Control:** หน้าบันทึกมื้ออาหารเปิดให้เลือก "ลดข้าว/พอดีอิ่ม" ช่วยลดพลังงานส่วนเกินและป้องกันเศษอาหารเหลือทิ้ง
* **FR-6.4 Zero Waste Pledge & Tracking:** กลไกสัญญาใจ "🍽️ ทานหมดเกลี้ยง (Zero Waste Plate)" คำนวณปริมาณขยะอาหารที่ช่วยป้องกันได้จริง (~160-220g ต่อมื้อ) ช่วยลดการเกิดก๊าซมีเทน
* **FR-6.5 Daily Eco Impact Dashboard:** แดชบอร์ดสรุปผลกระทบสิ่งแวดล้อมประจำวันในหน้าสุขภาพ แสดงคาร์บอนสะสม, ปริมาณขยะอาหารที่ป้องกันได้, และระยะทางขับรถยนต์เทียบเท่า
* **FR-6.6 Thematic Eco Deck & Custom Dish Auto-Estimation:** มีสำรับอาหารคาร์บอนต่ำ `DECK-ECO` และระบบคำนวณคาร์บอนฟุตพริ้นท์อัตโนมัติตามส่วนผสมเมื่อสร้างเมนูใหม่

---

## 3. ข้อกำหนดที่ไม่ใช่เชิงฟังก์ชัน (Non-Functional Requirements)
* **Performance:** ความหน่วงในการกระจาย Realtime Broadcast ระหว่างผู้ใช้ไม่เกิน 500ms
* **Reliability:** รองรับการปัดพร้อมกันของผู้ใช้หลายคน (Concurrency) โดยข้อมูลคะแนนไม่สูญหาย
* **Usability:** UI ออกแบบตามหลัก Thumb Zone บนสมาร์ทโฟน ใช้งานมือเดียวได้สะดวก

