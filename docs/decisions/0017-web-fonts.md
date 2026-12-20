# 0017: ฟอนต์ภาษาไทยของหน้าเว็บ (Mitr + Anuphan ผ่าน next/font)

- สถานะ: Accepted
- วันที่: 2026-12-21
- ผู้ตัดสิน: เจ้าของโครงการ (เลือก "ใช้ฟอนต์ Google" ระหว่างออกแบบหน้าเว็บใหม่)
- เกี่ยวข้อง: ADR 0008 (Dependency Versions), PRODUCT.md (Capabilities and Constraints)

## บริบท

- หน้าเว็บใช้ฟอนต์ของระบบปฏิบัติการอย่างเดียว บนคอมพิวเตอร์ห้องแล็บ (Windows) ภาษาไทยแสดงเป็น Leelawadee UI ซึ่งบางและแข็ง ทำให้หน้าเว็บดูไม่น่าใช้สำหรับกลุ่มเป้าหมาย Gen Z
- ภาพตัวอย่างที่ทดลองบนเครื่อง Windows จริงแสดงว่าฟอนต์ภาษาไทยจาก Google Fonts ทำให้หน้าเว็บอ่านง่ายและมีบุคลิกขึ้นมาก

## การตัดสินใจ

1. ใช้ `next/font/google` ซึ่งมากับ Next.js อยู่แล้ว **ไม่เพิ่ม dependency**
2. **Mitr** (500, 600) สำหรับหัวข้อ ตัวเลข และปุ่ม; **Anuphan** (variable) สำหรับเนื้อความ ทั้งสองแบบใช้ subset `thai` และ `latin` สัญญาอนุญาต SIL Open Font License
3. Next.js ดาวน์โหลดไฟล์ฟอนต์ตอน `next build` แล้วเสิร์ฟจากเว็บของระบบเอง เบราว์เซอร์ของผู้ใช้ไม่ติดต่อ Google ตอนใช้งาน
4. ถ้าโหลดฟอนต์ไม่ได้ ระบบตกไปใช้ฟอนต์ระบบเดิม (`--font-sans` มี fallback ครบ)

## ผลที่ตามมา

- `next build` (Docker build และ CI) ต้องออกอินเทอร์เน็ตไปที่ fonts.googleapis.com / fonts.gstatic.com ได้
- แก้ `apps/web/app/layout.tsx` และ `apps/web/app/globals.css`; PRODUCT.md ข้อ Fonts และ DESIGN.md อัปเดตตาม
- ไม่กระทบ API, ฐานข้อมูล, การจับเวลา 4 งาน และการพิมพ์ PDF
