# 🍽️ KinRaiDee (กินไรดี)
> **Realtime Social Food Matching & Personal Nutrition Tracker**  
> *"เลิกเถียงกันว่าเที่ยงนี้กินอะไร ปัดให้ตรงกัน จบมื้อทันใจ ได้สุขภาพครบถ้วน"*

---

## 📱 เกี่ยวกับโปรเจกต์ (Project Overview)
**KinRaiDee** เป็นแอปพลิเคชันมือถือและเว็บที่พัฒนาด้วย **Expo (React Native)** และ **Supabase** ออกแบบมาเพื่อแก้ปัญหาคลาสสิกของคนทำงานและนักศึกษา คือภาวะ **Decision Fatigue ("เที่ยงนี้กินอะไรดี?")** และความขัดแย้งในกลุ่มเวลาเลือกร้านอาหาร 

แอปพลิเคชันนี้ใช้กลไกการปัดการ์ดจับคู่แบบ **Tinder-Style (Swipe & Match)** ผสานกับการโต้ตอบแบบเรียลไทม์ (Realtime Hype & Live Reactions) พร้อมทั้งระบบสุขภาพอัจฉริยะที่ช่วยคำนวณสารอาหารและแคลอรี่ประจำวันอัตโนมัติ

---

## 🌟 ฟีเจอร์เด่น (Key Features)

### 1. 👥 Pre-Match & Onboarding
* **Guest Quick-Join:** เข้าร่วมห้องทันทีด้วยรหัส 6 หลัก หรือสแกน QR Code โดยไม่ต้องลงทะเบียน
* **Collaborative Veto Filter:** สมาชิกแต่ละคนระบุข้อจำกัดของตัวเอง (เช่น ไม่เผ็ด, ไม่กินเนื้อ, แพ้อาหารทะเล, ฮาลาล, เจ, งบประหยัด) ระบบจะรวบรวมข้อจำกัดทุกคนมาคัดกรองเมนูออกให้อัตโนมัติ
* **Neutral Dishes Auto-fill:** หากข้อจำกัดของทุกคนแน่นเกินไป ระบบจะดึงเมนูกลางที่ปลอดภัย (เช่น ข้าวผัด, เมนูไข่) มาเติมสำรับอัตโนมัติ

### 2. ⚡ Swiping & Realtime Live Interaction
* **Tinder-Style Food Deck:**
  * ⬅️ ปัดซ้าย (Pass): ไม่ค่อยอยากกิน
  * ➡️ ปัดขวา (Like): กินได้ (+1 คะแนน)
  * ⬆️ ปัดขึ้น (Swipe Up / Craving 🔥): อยากกินมากเป็นพิเศษ! (+2 คะแนน)
* **Realtime Hype Alert:** เมื่อมีคนปัดขึ้น จะมีเอฟเฟกต์ไฟลุก 🔥 และแจ้งเตือนทุกคนในห้องแบบสดๆ
* **Live Reactions & Audio FX:** ส่งสติกเกอร์ลอย (🤤, 😋, 🌶️) พร้อมเสียง Sound Effect กวนๆ (เสียงท้องร้อง, เสียงเคี้ยว) แบบ Realtime
* **Automated Match Detection:** ตรวจจับผล Match อัตโนมัติผ่าน Supabase Database Trigger

### 3. 🎉 Post-Match & Re-roll
* **Confetti Celebration:** จุดพลุฉลองเมนูที่ชนะพร้อมแสดงผลคะแนน
* **Instant Re-roll:** สุ่มใหม่/ปัดรอบสองได้ทันทีหากเปลี่ยนใจ
* **Match History:** บันทึกประวัติเมนูที่เคยโหวตได้ในแต่ละวัน

### 4. 🥗 Personal Health & Daily Nutrition Tracker
* **Smart Nutrition Badges & Modal:** แสดงแคลอรี่ (kcal) และโปรตีน (g) บนการ์ด พร้อมแตะดูรายละเอียด คาร์บ, ไขมัน, โซเดียมเชิงลึก
* **One-Tap "ฉันกินจานนี้":** บันทึกสารอาหารของเมนูที่ได้เข้าสู่สมุดสุขภาพประจำวัน พร้อมปรับแต่งท็อปปิ้ง (เช่น เพิ่มไข่ดาว +70 kcal)
* **Daily Calorie & Macro Ring:** หน้าแดชบอร์ดสรุปแคลอรี่และสารอาหารสะสมประจำวันเทียบเป้าหมาย

### 5. 🎴 Hybrid Custom Decks
* **สร้างสำรับการ์ดเอง:** สร้างเด็คเฉพาะกลุ่ม เช่น "ร้านเด็ดหลังมอ", "ของกินเยาวราช"
* **Supabase Storage:** อัปโหลดรูปเมนูอาหารและร้านลับของตัวเอง
* **Deck Sharing:** แชร์ Deck Code ให้เพื่อนนำไปเปิดห้องเล่นได้

---

## 🛠️ เทคโนโลยีที่ใช้ (Tech Stack)
* **Frontend:** Expo (React Native), React Native Reanimated, Expo Haptics, Expo AV
* **Backend & Database:** Supabase Cloud
  * PostgreSQL Database
  * Supabase Realtime (Presence & Broadcast)
  * Supabase Storage (เก็บรูปอาหารและสำรับการ์ด)
  * Database Functions & Triggers (คำนวณ Match อัตโนมัติ)
* **Design Language:** Warm Appetite Palette (ส้ม Tangerine `#FF6B35`, ครีม `#FFF8F0`, ชาร์โคล `#2B2D42`)

---

## 📂 โครงสร้างโฟลเดอร์ (Directory Structure)
```
D:\kinraidee\
├── README.md                     # ข้อมูลภาพรวมและการใช้งาน
├── docs\
│   ├── PROJECT_SPEC.md           # รายละเอียดข้อกำหนดเชิงลึกของแต่ละฟีเจอร์
│   ├── SYSTEM_DESIGN.md          # สถาปัตยกรรมระบบ, Sequence Diagram, State Machine
│   └── CRITERIA_EVALUATION.md    # ตารางวิเคราะห์ตอบโจทย์เกณฑ์การประเมิน 7 มิติ (45 คะแนน)
└── supabase\
    ├── migrations\
    │   └── 20260917000001_init_kinraidee.sql  # SQL Schema, Triggers, RLS Policies
    └── seed.sql                  # ข้อมูลเมนูอาหารไทยตั้งต้นพร้อมข้อมูลโภชนาการ
```
