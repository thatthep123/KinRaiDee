# KinRaiDee: รายงานทดสอบและหลักฐาน

> อัปเดตหลังทดสอบ 13 ต.ค. 2569: สร้าง Android APK preview สำเร็จแล้ว และตรวจ Re-roll/จบรอบไม่มีผู้ชนะกับสอง client ผ่าน รายงานเก่าด้านล่างต้องอ่านคู่กับ [ผลรอบล่าสุด](../output/qa-20261013/demo-retest.md) และ [สถานะ Release](RELEASE.md) การติดตั้ง/gesture บนโทรศัพท์จริงยังไม่ยืนยัน

จัดเอกสาร 13 ต.ค. 2569; ผล runtime/tests ที่นำมาอ้างมาจาก 8 ต.ค. 2569 ไม่ได้รัน tests ใหม่ในงานเอกสารนี้

## สถานะ

ผ่าน = มีผลที่ระบุกรณี; ผ่านบางส่วน = ไม่ขยายผลเป็นทุกอุปกรณ์; ยังไม่ทดสอบ = มีโค้ด/แผนแต่ไม่มีผล; ข้อสงสัย = พบจาก source ยังไม่ reproduce

## Requirement -> Test -> Evidence

| TC / FR | กรณี | ผลจริง/สถานะ | หลักฐาน |
|---|---|---|---|
| TC-01 / FR-01 | สร้าง/เข้าห้องและสมาชิก Realtime | ผ่านสองแท็บ KINPRK; 2 participant | [รายงานกลุ่ม](../output/qa-20261008/mobile-group-auth-retest.md) |
| TC-02 / FR-02 | อ่านสำรับและรายละเอียด | ผ่าน 4 สำรับ; DECK-CNX 10 เมนู | [retest](../output/qa-20261008/retest.md) |
| TC-03 / FR-03 | no_beef, zero vegetarian, สำรับว่าง, query errors | ผ่าน 5 regression ด้วย mocked API | [test source](../output/qa-20261008/api-regression.cjs) |
| TC-04 / FR-04 | Solo Skip แล้ว Like | ผ่านปุ่ม KINQ6V; native drag/save error UI ยังขาด | [fix report](../output/qa-20261008/fix-followup.md) |
| TC-05 / FR-05 | สองคน Like เมนูเดียวกัน | ผ่าน early Match; DB 2 votes/status matched; ไม่ใช่ race test | [รายงานกลุ่ม](../output/qa-20261008/mobile-group-auth-retest.md) |
| TC-06 / FR-06 | reaction/hype/friend notice | reaction แสดงผ่าน; cross-client notices ยังไม่ครบ | [fix report](../output/qa-20261008/fix-followup.md) |
| TC-07 / FR-07 | Login บันทึก Health reload และกด saved-state | ผ่าน 1 มื้อ 520 kcal/28g protein DB ตรง; reload อยู่; ไม่เพิ่มซ้ำใน state เดิม | [รายงานกลุ่ม](../output/qa-20261008/mobile-group-auth-retest.md) |
| TC-08 / FR-08 | midnight/next day/leap day/API error recovery | ผ่านจำลอง; UI offline จริงยังไม่ทำ | [test source](../output/qa-20261008/meal-date-regression.cjs) |
| TC-09 / FR-09 | สร้างสำรับ/อัปโหลด/ownership | ยังไม่ทดสอบ end-to-end ครบ | ไม่ใช้โค้ดแทนผล |
| TC-10 / FR-10 | บัญชีทั่วไปเข้า Admin | ผ่าน denied UI; Admin CRUD/API ยังไม่ครบ | ภาพหลังแก้ด้านล่าง |
| TC-11 / FR-11 | TH/EN และ persistence | ผ่านหน้าที่รายงาน; ไม่ใช่ทุก string | retest และ fix report |
| TC-12 / FR-12 | Maps และ denied location fallback | ยังไม่ครบมือถือสองระบบ | ต้องทดสอบเพิ่ม |
| TC-13 / FR-13 | Re-roll reset คะแนน/สถานะทั้งกลุ่ม | แก้ 13 ต.ค. และผ่านสอง client จาก matched/finished; ข้อสงสัยเดิมไม่ครอบคลุม MatchCelebration ที่เคยเรียก API อยู่แล้ว | ดูรายงานรอบล่าสุด 13 ต.ค. |
| TC-14 / UI | เว็บ 320x640 และ 390x844 | ผ่านบางหน้าที่รายงาน; ไม่แทน native safe area | ภาพหลังแก้ |
| TC-15 / Reliability | simultaneous votes / network loss / rejoin | ยังไม่ทดสอบ | ไม่อ้างว่าสามคนผ่าน |
| TC-16 / Release | APK รุ่นล่าสุดติดตั้งบน Android | ยังไม่มีหลักฐานในชุดนี้ | ต้อง build ID/version/ผลติดตั้ง |

## ตัวอย่าง debugging

| ปัญหา | วิธีแก้ในรอบเดิม | หลักฐาน/ขอบเขต |
|---|---|---|
| public decks permission denied | แก้ lookup grant โดยยังใช้ RLS | query เดิม anon อ่าน 4 สำรับ/51 เมนู; admin rows 0 |
| filter เติมอาหารต้องห้ามกลับมา | ตัด fallback/auto-fill | regression ผ่าน |
| query error ดูเหมือนรายการว่าง | propagate error + error/empty states | API tests ผ่าน; UI offline ยังไม่ครบ |
| หัวข้อ/ป้าย/แถบล่างถูกตัด | wrap, bounded header, safe-area height | screenshot 320px |
| Health EN มีไทยตกค้าง | ข้อความแยกตามภาษา | DOM/ภาพหลังแก้ |
| วันประวัติเป็น UTC | local-day range บน logged_at | midnight/leap day regression |
| native driver warning บนเว็บ | Platform.OS guard | reaction tab ใหม่ไม่พบ driver warning; pointerEvents ยังเหลือ |

## ภาพหลังแก้จากเว็บจริง

![Swipe 320px](../output/qa-20261008/fixed-swipe-320.jpg)

![Health 320px](../output/qa-20261008/fixed-health-320.jpg)

![Admin 320px](../output/qa-20261008/fixed-admin-320.jpg)

ภาพไม่ยืนยัน touch/haptics ของโทรศัพท์ และ duplicate prevention ไม่ครอบคลุมหลัง refresh/rejoin

## คำสั่งสำหรับทดสอบซ้ำภายหลัง

PowerShell ใน D:\kinraidee:

```powershell
npx.cmd tsc --noEmit
node output/qa-20261008/api-regression.cjs
$previousTaskTZ = $env:TZ
$env:TZ = 'Asia/Bangkok'
node output/qa-20261008/meal-date-regression.cjs
$env:TZ = $previousTaskTZ
```

คำสั่งนี้เป็นคู่มือ ไม่ใช่รายงานว่ารันผ่านวันนี้

## ผลจากผู้จัดทำบนมือถือจริง และบั๊กฟิกซ์ 1.0.1

ผู้จัดทำรายงาน 13 ต.ค. ว่า APK รุ่นเดิมปัดและบันทึกได้ตามปกติ แต่หลังปัดแอปทิ้งต้องเข้าสู่ระบบใหม่ และมีข้อความขาวในตัวเลือกสำรับ ยังไม่ได้ระบุรุ่นอุปกรณ์/Android จึงไม่ขยายผลเป็นทุกโทรศัพท์

| กรณี | รุ่นเดิม | การแก้/ผลจำลอง | ผลบนมือถือรุ่นใหม่ |
|---|---|---|---|
| TC-17 คง Login หลังปัดแอปทิ้ง | ไม่ผ่านจากรายงานผู้ใช้ | เพิ่ม AsyncStorage native; SDK session กลับเมื่อสร้าง client ใหม่ | รอผู้จัดทำทดสอบ 1.0.1 |
| TC-18 สีเลือกสำรับเมื่อโทรศัพท์ใช้ dark theme | ข้อความขาวกลืนพื้นสว่าง | คง light palette; ชื่อสำรับ Text เดียว; contrast >=4.5:1 | รอผู้จัดทำทดสอบ 1.0.1 |

[รายละเอียดสาเหตุและ regression](../output/qa-20261013/mobile-session-theme-fix.md) ใช้ storage/fetch จำลอง ไม่ใช่ force-stop process บนมือถือจริง
