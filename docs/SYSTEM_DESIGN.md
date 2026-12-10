# KinRaiDee: การออกแบบระบบ

> อัปเดตหลังทดสอบ 13 ต.ค. 2569: สร้าง Android APK preview สำเร็จแล้ว และตรวจ Re-roll/จบรอบไม่มีผู้ชนะกับสอง client ผ่าน รายงานเก่าด้านล่างต้องอ่านคู่กับ [ผลรอบล่าสุด](../output/qa-20261013/demo-retest.md) และ [สถานะ Release](RELEASE.md) การติดตั้ง/gesture บนโทรศัพท์จริงยังไม่ยืนยัน

ปรับ 13 ต.ค. 2569 ตาม source/migrations ใน workspace ไม่ใช่ตรวจฐานข้อมูลสดรอบใหม่

## สถาปัตยกรรม

Expo SDK 57 / React Native 0.86.3 / React 19.2.3 / TypeScript / Expo Router เป็น client; Supabase เป็น backend

| ส่วน | วิธีเชื่อม | ความรับผิดชอบ |
|---|---|---|
| Match / Decks / Health / Admin | lib/api.ts และ supabase-js | UI, filter, animation, locale และ error handling |
| Supabase Auth/PostgREST | HTTPS | session และ Data API |
| Supabase Realtime | WSS | Postgres Changes และ Broadcast |
| Storage dish-images | HTTPS | รูปเมนู; client ใช้ image picker/upload |
| PostgreSQL | trigger และ RPC | persist votes และสรุป Match |
| Google Maps | Linking.openURL | ค้นหาร้านภายนอก ไม่ได้เลือกร้านในแอป |

## ERD แบบสรุป

ผังอ้างอิง foreign keys จาก migration ไม่ใช่ทุก column ของ schema สด

```mermaid
erDiagram
    DECKS ||--o{ DECK_MENUS : contains
    MENUS ||--o{ DECK_MENUS : included_in
    DECKS o|--o{ ROOMS : selected_by
    ROOMS ||--o{ PARTICIPANTS : contains
    ROOMS ||--o{ SWIPES : receives
    PARTICIPANTS ||--o{ SWIPES : submits
    MENUS ||--o{ SWIPES : voted_on
    MENUS o|--o{ ROOMS : winner_of
    MENUS ||--o{ USERS_DAILY_LOGS : recorded_as
    AUTH_USERS o|--o{ DECKS : owns
    AUTH_USERS o|--o{ MENUS : owns
    AUTH_USERS ||--o{ USERS_DAILY_LOGS : owns
    AUTH_USERS ||--o| ADMIN_USERS : may_have_role
```

| ตาราง | ข้อมูลสำคัญ |
|---|---|
| rooms | id, room_code, host_nickname, deck_id, status, matched_menu_id |
| participants | id, room_id, nickname, avatar_emoji, veto_restrictions, is_ready, joined_at |
| swipes | room_id, participant_id, menu_id, action, score_weight; upsert ด้วยสาม ID |
| menus | TH/EN, รูป/หลายรูป, tags, สารอาหาร, carbon_kg_co2e, owner_id |
| decks / deck_menus | รหัสสำรับ/ชื่อ/owner/is_public และรายการเชื่อมเมนู |
| users_daily_logs | user_id, menu_id, log_date, logged_at, calories/protein, portion/Zero Waste/carbon |
| admin_users | user_id อ้างอิง auth.users |

## วงจรห้อง

```text
lobby --Host เริ่ม--> swiping
swiping --ทุกคน Like/Super Like เมนูเดียวกัน--> matched
swiping --โหวตครบ / คะแนนสูงสุด > 0--> matched
swiping --โหวตครบ / ไม่มีคะแนนบวก--> finished
matched --Login และบันทึก--> users_daily_logs (แยกจากสถานะห้อง)
```

การบันทึกมื้อไม่ใช่การเปลี่ยนห้องเป็น finished ออกห้องเคลียร์ state client ไม่ยืนยันว่าลบ participant ในฐานข้อมูล

Re-roll รอบเดิมในหน้า Match มี API ผ่าน MatchCelebration อยู่แล้ว ส่วน finished เคย reset local เท่านั้น รอบ 13 ต.ค. รวม API ที่ parent, ตรวจ errors และ reset peer state ผ่าน Realtime; ทั้ง matched/finished กลับไปการ์ดแรกสอง client ผ่าน แต่ยังเป็นสองคำขอ ไม่รับรอง atomic/concurrent reset

## ลำดับข้อมูล

| ขั้น | การทำงาน | จุดตรวจ |
|---|---|---|
| 1 | createRoom เขียน room และ host participant | สองคำขอ; ต้องตรวจข้อมูลค้างหากบางขั้นล้มเหลว |
| 2 | joinRoom ค้นรหัสแล้วเพิ่ม participant | finished ปฏิเสธ; กลับเข้าห้อง/ซ้ำยังไม่ครบ |
| 3 | รวม veto และอ่านสำรับ | ผลว่างไม่เพิ่มอาหารที่ห้ามกลับมา |
| 4 | submitSwipe upsert พร้อม score | client กันคำขอซ้อน; error คืน false ไม่ข้าม |
| 5 | trigger หรือ RPC ตั้ง matched/finished | fallback ไม่ใช่ consensus |
| 6 | rooms UPDATE แจ้ง client | โหลดเมนูและเปิด Match |
| 7 | logDailyMeal ตรวจ auth แล้วเขียนมื้อ | user_id ใช้ผู้ใช้ที่ auth ยืนยัน |
| 8 | getDailyLogs กรอง logged_at | local midnight <= timestamp < next midnight |

## Realtime ที่ใช้จริง

Channel หลัก room_${room.id} รับ UPDATE rooms และเหตุการณ์ participants; Broadcast ชื่อ hype_alert, friend_liked_dish, reaction

Channel resolve_swipes_${room.id} ติดตาม swipes เพื่อเรียก resolve อีกครั้งเมื่อรอเพื่อน

ไม่พบ track()/Presence ใน flow ปัจจุบัน รายชื่อ participant ไม่เท่ากับคนออนไลน์จริง ไม่มีหลักฐานเสียงเอฟเฟกต์หรือ broadcast match_found

## สิทธิ์และข้อจำกัด

Migration ระบุ ownership สำหรับมื้อ/เนื้อหาและบทบาท Admin; Storage เปิดอ่านและกำหนด upload ให้ authenticated ผล query เดิมยืนยัน Guest ไม่เห็น admin rows หลังแก้ permission lookup

ห้อง/สมาชิก/โหวต Guest ยังมีสิทธิ์เปิดกว้างเดิม ไม่อ้างว่าทุก API จำกัด membership/Host รหัสห้องไม่แทน authorization งานนี้ไม่เปลี่ยน Guest หรือ RLS

## Source อ้างอิง

- [API](../lib/api.ts), [Match](../app/%28tabs%29/index.tsx), [SwipeCard](../components/SwipeCard.tsx)
- [วันบันทึกมื้อ](../lib/mealDate.ts), [migrations](../supabase/migrations)
- [ผลทดสอบ](TEST_REPORT.md)
