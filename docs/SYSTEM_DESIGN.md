# 🏗️ KinRaiDee - System Design & Architecture Document

## 1. ภาพรวมสถาปัตยกรรมระบบ (System Architecture)

```
+-------------------------------------------------------------------------+
|                              CLIENT TIER                                |
|   Expo (React Native) Mobile App (iOS / Android) & Expo Web Preview    |
|   - Reanimated Swipe Deck                                               |
|   - Expo Haptics & Audio FX                                             |
|   - Floating Reaction Overlay                                           |
|   - Daily Calorie Ring Dashboard                                        |
+-------------------------------------------------------------------------+
                                    │
                                    │ HTTPS (PostgREST / Storage)
                                    │ WSS (Supabase Realtime WebSockets)
                                    ▼
+-------------------------------------------------------------------------+
|                            BACKEND PLATFORM                             |
|                             Supabase Cloud                              |
|  +----------------------+ +---------------------+ +------------------+  |
|  |   PostgreSQL DB      | |  Realtime Engine    | |  Object Storage  |  |
|  |   - Schema Tables    | |  - Channel Presence | |  - Bucket:       |  |
|  |   - Database Trigger | |  - Broadcast Hype   | |    dish-images   |  |
|  |   - RLS Security     | |  - Live Reactions   | |                  |  |
|  +----------------------+ +---------------------+ +------------------+  |
+-------------------------------------------------------------------------+
```

---

## 2. วงจรชีวิตของห้อง (Room Lifecycle & State Machine)

สถานะของห้อง (`rooms.status`) มีการเปลี่ยนแปลงดังนี้:

```
    [ lobby ] ─────────────► [ swiping ] ─────────────► [ matched ]
  (รอสมาชิกเข้าห้อง,         (ทุกคนกำลังปัดการ์ด,       (ทุกคน Like ตรงกัน
  ติ๊ก Veto Filters)         ส่งเสียงเอฟเฟกต์)          หรือแต้มสูงสุดชนะ)
                                                            │
                                  ▲                         │
                                  │      [ Re-roll ]        ▼
                                  └──────────────────── [ finished ]
                                                    (บันทึกโภชนาการ,
                                                     จบมื้ออาหาร)
```

1. **`lobby`:** เจ้าของห้องสร้างห้อง สมาชิกกรอกรหัส 6 หลักเข้ามา ติ๊กข้อจำกัดส่วนตัว (Veto Restrictions)
2. **`swiping`:** เริ่มเกม ระบบคำนวณ Deck การ์ดที่ทุกคนกินได้ และเริ่มนับเวลาปัดซ้าย/ขวา/ขึ้น
3. **`matched`:** เมื่อ Database Trigger ตรวจพบว่ามีเมนูที่ทุกคน Like ตรงกัน หรือปัดครบสำรับแล้วเมนูใดได้คะแนนสูงสุด ระบบจะเปลี่ยนสถานะเป็น `matched` และจุดพลุ Confetti ฉลองทันที
4. **`finished`:** ผู้ใช้กด "ฉันกินจานนี้" เพื่อบันทึกโภชนาการเข้า Daily Intake หรือกด "Re-roll" เพื่อกลับไปปัดสำรับใหม่

---

## 3. ผังข้อมูลและความสัมพันธ์ (Entity Relationship Diagram)

```mermaid
erDiagram
    ROOMS ||--o{ PARTICIPANTS : "มีผู้เข้าร่วม"
    ROOMS ||--o{ SWIPES : "บันทึกการปัด"
    DECKS ||--o{ DECK_MENUS : "ประกอบด้วย"
    MENUS ||--o{ DECK_MENUS : "อยู่ในเด็ค"
    USERS_DAILY_LOGS }o--|| MENUS : "อ้างอิงโภชนาการ"

    ROOMS {
        uuid id PK
        string room_code UK
        uuid deck_id FK
        string status
        uuid matched_menu_id FK
        timestamp created_at
    }

    PARTICIPANTS {
        uuid id PK
        uuid room_id FK
        string nickname
        string avatar_emoji
        string[] veto_restrictions
        boolean is_ready
    }

    MENUS {
        uuid id PK
        string name_th
        string name_en
        string image_url
        string[] tags
        int calories
        float protein_g
        float carbs_g
        float fat_g
        int sodium_mg
        boolean is_neutral_dish
    }

    SWIPES {
        uuid id PK
        uuid room_id FK
        uuid participant_id FK
        uuid menu_id FK
        string action
        int score_weight
        timestamp created_at
    }

    DECKS {
        uuid id PK
        string title
        string deck_code UK
        string description
        boolean is_public
    }

    USERS_DAILY_LOGS {
        uuid id PK
        string user_identifier
        date log_date
        uuid menu_id FK
        int extra_calories
        int total_calories
        float total_protein_g
    }
```

---

## 4. กลไก Realtime และ Database Automation

### 4.1 Supabase Realtime Channels
* **Channel Name:** `room:<room_code>`
* **Presence:** ตรวจจับว่าใครกำลังออนไลน์อยู่ในห้อง และใครกด Ready แล้ว
* **Broadcast Events:**
  * `event: 'hype_alert'`: ยิงแจ้งเตือนไฟลุกเมื่อมีคนปัดขึ้น (Swipe Up)
  * `event: 'live_reaction'`: ยิงสติกเกอร์และเล่นเสียงเอฟเฟกต์
  * `event: 'match_found'`: แจ้งให้ทุก Client สลับหน้าจอไปยังหน้า Match ทันที

### 4.2 Automated Database Trigger (`check_room_match`)
* ติดตั้ง Trigger บนตาราง `SWIPES` ที่ระดับ PostgreSQL
* เมื่อมีคำสั่ง `INSERT` ลงตาราง `SWIPES` ฟังก์ชันจะนับคะแนนว่าเมนูใดมีจำนวน Like เท่ากับจำนวนสมาชิกทั้งหมดในห้อง ณ เวลานั้น
* หากครบ 100% Consensus ฟังก์ชันจะรันคำสั่ง `UPDATE rooms SET status = 'matched', matched_menu_id = NEW.menu_id WHERE id = NEW.room_id` อัตโนมัติในระดับ Database Engine
