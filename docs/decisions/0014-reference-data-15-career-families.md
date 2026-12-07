# 0014: ขยาย Reference Dataset (ESCO) ให้ครบ 15 กลุ่มอาชีพ

- สถานะ: Accepted (ผลคัดเลือก Occupation ร่างโดย Claude เจ้าของโครงการตรวจและยืนยันแล้ว 2026-11-30 รวมถึงการใช้ industrial designer สำหรับ CF08 และ advertising manager สำหรับ CF04 ตามชื่อใน ESCO)
- วันที่: 2026-11-30
- เกี่ยวข้อง: ADR 0010 (Phase 2), ADR 0013 (Resume-only)

## บริบท

- Reference Dataset 2026.01 มีแค่ Pilot สายเว็บ คือ 5 Occupation และ 191 Skill ใน CF10 และ CF11 (ADR 0010 §2)
- เล่มกำหนดให้แบบจำลองจำแนก 15 กลุ่มอาชีพ (ADR 0013 §6) และประกาศที่กำลังเก็บครอบคลุมทุกหลักสูตร
- ถ้าคลังทักษะมีแต่สายเว็บ จะสกัดทักษะจากประกาศและเรซูเม่ของกลุ่มอื่นไม่ได้

## การตัดสินใจ

1. **ขอบเขต:** Reference Dataset ครอบคลุม CF01–CF15 แทนที่ขอบเขต Pilot ของ ADR 0010 §2 และ `DATASET_SPEC.md` §38
2. **คำค้น:** ใช้ตัวอย่างตำแหน่งงานของแต่ละกลุ่มในภาคผนวก ข ของเล่ม เป็นคำค้นใน ESCO (`TARGETS` ใน `build_esco_reference.py`)
   - คำค้นของ Pilot เดิมคงไว้ทุกคำ
   - `scripts/dataset/tests/test_esco_targets.py` ตรวจว่าตำแหน่งตัวอย่างค้นเจอ และคำทั่วไปไม่ติดมา
3. **การคัดเลือก:** ผู้วิจัยตัดสิน include / exclude พร้อมกลุ่มอาชีพและเหตุผลใน `esco/occupation_selection.csv` ตามวิธีเดิมของ ADR 0010
   - ผลรอบนี้: Candidate 147 รายการ, include 73 Occupation และทุกกลุ่มมีอย่างน้อย 1 Occupation
   - เกณฑ์ exclude: งานขาย, งานใช้แรงหรือคุมเครื่องจักรในโรงงานที่ไม่ใช่สื่อ, งานเวทีหรือการแสดงสด, เกมพนัน, งานสังคมหรือสันทนาการที่ใช้คำว่า animator และงานวิศวกรรมอื่น
4. **หมวดหมู่ Skill:** เพิ่มกฎ R7–R9 ต่อท้าย R1–R6 สำหรับกลุ่ม ESCO ที่ Pilot ไม่เคยเจอ
   - R7: S8, 07, 05 → TECHNICAL
   - R8: T4 → COMMUNICATION
   - R9: S6, S3, T, 10, 00 → OTHER
   - เนื่องจากตรวจตามลำดับ หมวดของ 191 Skill เดิมไม่เปลี่ยน (ตรวจแล้ว)
5. **Version:** Reference Dataset เป็น `2026.02` ซึ่งตรงกับ Release 2026.02 ของ ADR 0012 §8
   - Metadata 2026.01 เก็บไว้เป็นประวัติ
   - Raw ESCO v1.2.1 เป็นชุดเดิม เพราะ SHA-256 ตรงกับ Metadata 2026.01 ทุกไฟล์
6. **ชื่อ CF12:** เปลี่ยนเป็น "Web Content & Marketing" ให้ตรงกับเล่ม (เดิมคือ "Web Content & Growth")

## ผลที่ตามมา

| | 2026.01 | 2026.02 |
| --- | --- | --- |
| Occupation | 5 | 73 |
| Skill | 191 | 1,195 |
| Skill Alias | — | 5,990 |
| Occupation-Skill | 363 | 3,580 |

- Occupation ต่อกลุ่ม: CF01 6, CF02 2, CF03 12, CF04 8, CF05 4, CF06 4, CF07 3, CF08 2, CF09 14, CF10 2, CF11 3, CF12 3, CF13 2, CF14 1, CF15 7
- CF08 ไม่มี Occupation ของ Packaging Designer ใน ESCO จึงใช้ industrial designer (ซึ่งมี altLabel packaging designer) และ packaging production manager แทน
- เทคโนโลยีและชื่อซอฟต์แวร์ที่ ESCO ไม่มี (เช่น Premiere Pro, Unity, Figma) จะเพิ่มจากประกาศงานใน Phase 3 ตามแนวทางเดิมของ ADR 0010
- เอกสาร Source of Truth ที่ยังเขียนชื่อ CF12 เดิมหรือขอบเขต Pilot ให้ถือตาม ADR นี้
