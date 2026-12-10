# KinRaiDee: รุ่นสำหรับนำเสนอ

## รุ่นล่าสุด 1.0.1 / Android build 2

แก้ persistent Login บน native ด้วย AsyncStorage และสีข้อความเลือกสำรับ; build สำเร็จ 13 ต.ค. 2569 เวลา 04:28 น. ไทย

- [ดาวน์โหลด APK จาก Expo](https://expo.dev/artifacts/eas/IYrKQ_VRh47xuMCPggeYE_YVcyKoEe7rqX2HYxGHyVA.apk)
- [ไฟล์ APK ในโปรเจกต์](../output/releases/KinRaiDee-preview-1.0.1-20261013.apk)
- [รายละเอียด build](https://expo.dev/accounts/games-team/projects/kinraidee/builds/e1ed8c07-8dcd-4e52-a685-ebdb56dfce8a)
- [รายงานแก้และทดสอบ](../output/qa-20261013/mobile-session-theme-fix.md)

ขนาด 101,144,791 bytes; SHA256 27B6F0C1963CC35B28E36B4FD0203899976DCD774337F69E5C25C8965797A8DE; ตรวจ APK ZIP/CRC/manifest/dex แล้ว ยังต้องติดตั้งบนมือถือจริง

ติดตั้งทับรุ่นเดิมและ Login ครั้งแรก จากนั้นปัดแอปทิ้งและเปิดใหม่ ตรวจบัญชีและประวัติ รวมถึงชื่อสำรับทั้งเลือก/ไม่เลือก หากกดออกจากระบบเองต้องกลับเป็น Guest หลังเปิดใหม่

## ประวัติรุ่นก่อน 1.0.0

## Android APK

- [ดาวน์โหลดไฟล์ในโปรเจกต์](../output/releases/KinRaiDee-preview-20261013.apk)
- [ดาวน์โหลดจาก Expo](https://expo.dev/artifacts/eas/0QgZbts-EE-3ZeEtkU1KOtMc0MLKPR2UyL0PWjC1AN4.apk)
- [รายละเอียด EAS Build](https://expo.dev/accounts/games-team/projects/kinraidee/builds/ddab59fc-94da-41a6-b5c9-0c7d9e37a80a)

Build preview/internal ddab59fc-94da-41a6-b5c9-0c7d9e37a80a; version 1.0.0 / build version 1; package com.kinraidee.app; สำเร็จ 13 ต.ค. 2569 เวลา 02:55 น. ไทย

## สิ่งที่ตรวจแล้ว

EAS status FINISHED, ดาวน์โหลด 101,144,203 bytes, APK ZIP CRC/manifest/dex ผ่าน

SHA256: 13337E74059A0AE529CE191C48C215214E3BC849C535FCBEAE58BCB6589FF14E

การตรวจนี้ไม่ใช่การติดตั้งจริง และข้อมูล git commit ของ EAS ไม่ยืนยันไฟล์ uncommitted ทั้งหมด ให้ระบุ build ID นี้ในการส่ง

## ผู้จัดทำทดสอบบนมือถือก่อนส่ง

1. เปิดลิงก์ APK บน Android ดาวน์โหลดและติดตั้งตามข้อความระบบ หากเครื่องนโยบายองค์กรไม่อนุญาตให้หยุด ไม่ต้องข้ามการป้องกัน
2. บันทึกชื่อรุ่น Android เวอร์ชัน วันที่ และ build ID
3. ทดสอบเปิดแอป/ภาพ/ฟอนต์/TH-EN, สร้างห้องสองเครื่อง, ปัดซ้าย-ขวา-ขึ้น, Match และ Re-roll
4. ใช้บัญชีทดสอบบันทึกมื้อแล้วปิดเปิดแอป ตรวจประวัติ และ Maps/ปฏิเสธตำแหน่ง
5. จดผลจริงและแนบภาพ ห้ามกรอกผ่านล่วงหน้าเพียงเพราะ build สำเร็จ

ยังไม่ได้เผยแพร่ Play Store หรือสร้าง iOS build; [ผลเดโมเว็บและฐานข้อมูล](../output/qa-20261013/demo-retest.md)
