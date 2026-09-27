# 🏆 KinRaiDee - การตอบโจทย์เกณฑ์การประเมินผลโครงการ (Assessment Criteria Mapping)

เอกสารฉบับนี้จัดทำขึ้นเพื่อแสดงหลักฐานความสอดคล้องของแอปพลิเคชัน **KinRaiDee (กินไรดี)** กับเกณฑ์การให้คะแนนทั้ง 7 มิติ รวม 45 คะแนนเต็ม

---

### เกณฑ์ที่ 1: Problem Analysis and Requirement Gathering (5 คะแนน)
* **การระบุผู้ใช้ (Target Persona):** นักศึกษา, พนักงานออฟฟิศ, และกลุ่มเพื่อนที่ต้องตัดสินใจเรื่องอาหารร่วมกันทุกวัน
* **ปัญหาที่ชัดเจน (Clear Pain Point):** 
  * ภาวะเหนื่อยล้าในการตัดสินใจ (Decision Fatigue) จากคำถาม "เที่ยงนี้กินอะไรดี?"
  * ความเกรงใจในกลุ่มจนไม่มีใครกล้าฟันธง
  * ข้อจำกัดทางอาหาร (Dietary Restrictions & Allergies) ที่มักตกหล่นเวลาสั่งอาหารรวม
  * ขาดการรับรู้เรื่องผลกระทบต่อสิ่งแวดล้อม (Carbon Footprint) และปัญหาขยะอาหาร (Food Waste) ที่มักสั่งเกินพอดีจนเหลือทิ้ง
* **วัตถุประสงค์ (Objectives):** สร้างกระบวนการตัดสินใจที่รวดเร็ว สนุกสนาน เคารพข้อจำกัดของทุกคน ช่วยบันทึกสุขภาพ และส่งเสริมพฤติกรรมการบริโภคที่ยั่งยืน (Sustainable Eating: Zero Food Waste & Low Carbon)

---

### เกณฑ์ที่ 2: System Design and Planning (10 คะแนน)
* **สถาปัตยกรรมระบบ (Application Architecture):** แบ่งเป็น Client Tier (Expo React Native) และ Backend Tier (Supabase BaaS) เชื่อมต่อด้วย RESTful API และ WebSockets
* **โครงสร้างฐานข้อมูล (Database Structure):** 
  * ออกแบบแบบ Relational Database ครอบคลุม 6 ตารางหลัก (`rooms`, `participants`, `menus`, `swipes`, `decks`, `users_daily_logs`)
  * มีฟิลด์รองรับ Carbon Footprint (`carbon_kg_co2e`), Zero Waste Flag (`is_zero_waste`), และขยะอาหารที่ป้องกันได้ (`saved_food_waste_g`)
* **เอกสารประกอบการออกแบบ (Planning Documents):** 
  * มี [PROJECT_SPEC.md](./PROJECT_SPEC.md) สำหรับ Functional Requirements
  * มี [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md) สำหรับ State Machine และ Data Flow
  * มี Schema Migration SQL ในโฟลเดอร์ `supabase/migrations`

---

### เกณฑ์ที่ 3: User Interface and User Experience (UI/UX) Design (10 คะแนน)
* **ความง่ายในการใช้งาน (User-Friendly):** ไม่บังคับลงทะเบียน (Guest Quick-Join ด้วยรหัส 6 หลัก) ใช้งานง่ายเวลาหิว
* **เอกลักษณ์และการมองเห็น (Aesthetics & Consistency):** 
  * ใช้ธีมสี **Warm Appetite** (Tangerine Orange `#FF6B35` + Warm Milk `#FFF8F0` + Dark Charcoal `#2B2D42`) ผสานกับ Green Eco Accent (`#16A34A`)
  * ป้ายกำกับ Eco-Badge แสดงระดับคาร์บอน (🟢/🟡/🔴) ชัดเจนทุกการ์ด
  * แอนิเมชันปัดการ์ดแบบลื่นไหล (Smooth Gesture Cards with Reanimated)
* **การเข้าถึงและการตอบสนอง (Accessibility & Feedback):**
  * มีระบบสั่น Haptic Feedback ทุกครั้งที่ปัดการ์ด และสั่นสะเทือนเมื่อเกิด Match
  * เอฟเฟกต์พลุกระดาษ Confetti ฉลองความสำเร็จเมื่อได้เมนูร่วมกัน
  * แดชบอร์ดสรุปผลกระทบสิ่งแวดล้อมและวงแหวนโภชนาการสีสันชัดเจนและอ่านง่าย

---

### เกณฑ์ที่ 4: Application Development and Functionality (5 คะแนน)
* **ความถูกต้องของฟังก์ชันหลัก (Core Functionality):**
  * ระบบสร้างและเข้าร่วมห้องทำงานสมบูรณ์
  * ระบบตัวกรอง Collaborative Veto ตัดเมนูที่ไม่ตรงเงื่อนไขออกได้จริง พร้อมตัวกรอง "🌿 รักษ์โลก (Low CO₂)"
  * ระบบปัดการ์ดคำนวณคะแนนตามน้ำหนัก (Pass=0, Like=1, Super Like=2) ถูกต้อง
  * ระบบบันทึกโภชนาการประจำวันคำนวณผลรวมแคลอรี่และโปรตีนสะสมได้แม่นยำ
  * ระบบติดตามความยั่งยืน (Sustainability Tracker): บันทึกคำมั่นสัญญา Zero Waste Plate ป้องกันขยะอาหาร (~160-220g) และประเมินก๊าซเรือนกระจกสะสมเทียบเท่าระยะทางขับรถยนต์จริง

---

### เกณฑ์ที่ 5: Use of Low-Code/No-Code Features (5 คะแนน)
* **การใช้ประโยชน์จาก Platform Components:**
  * ใช้ **Supabase Realtime Broadcast & Presence** แทนการเขียนเซิร์ฟเวอร์ Socket.io หรือ WebSockets เอง
  * ใช้ **Supabase PostgreSQL Database Functions & Triggers** (`fn_check_room_match`) ในการตรวจจับผู้ชนะในระดับ Database Engine แบบ Low-Code Automation
  * ใช้ **Supabase Storage** จัดเก็บรูปภาพเมนูอาหารและรูปสำรับการ์ด
  * ใช้โมดูลมาตรฐานของ Expo (Expo Haptics, Expo AV, Expo Clipboard, Expo Sharing) เป็น Reusable Modules

---

### เกณฑ์ที่ 6: Testing and Quality Assurance (5 คะแนน)
* **แผนและการทดสอบระบบ (Testing Evidence):**
  * **Unit Test:** ทดสอบฟังก์ชันคำนวณคะแนนโหวต และฟังก์ชันรวมข้อจำกัด (Veto Aggregation Algorithm)
  * **Concurrency Testing:** ทดสอบจำลองผู้ใช้ 3 คนในห้องเดียวกัน ส่งคะแนนปัดการ์ดพร้อมๆ กัน เพื่อตรวจสอบว่า Trigger ทำงานถูกต้องและไม่มีปัญหา Race Condition
  * **Fallback Testing:** ทดสอบกรณีตั้งข้อจำกัดจนเมนูหมด เพื่อดูว่าระบบ Neutral Auto-Fill ดึงเมนูกลางมาทดแทนได้ถูกต้องหรือไม่

---

### เกณฑ์ที่ 7: Deployment and Release (5 คะแนน)
* **การเผยแพร่และติดตั้ง (Deployment Accessibility):**
  * **Cloud Database:** ระบบฐานข้อมูลโฮสต์บน Supabase Cloud พร้อมใช้งานได้ตลอด 24 ชั่วโมง
  * **Multi-Platform Access:** รองรับการสร้าง Build ด้วย Expo EAS (Android APK) และการเปิดทดสอบผ่าน Expo Web บนเว็บบราวเซอร์ ช่วยให้ผู้ประเมินสามารถคลิกลิงก์ทดสอบได้ทันทีโดยไม่ต้องติดตั้งแอปลงเครื่อง
