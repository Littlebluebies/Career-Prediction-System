# apps/api — Express Backend

หน้าที่: API / Business Logic / Orchestration (`CLAUDE.md` §5)
Stack: Node.js 24 + Express 4 + TypeScript + `pg` (ADR 0003, ADR 0008)

## กติกา

- Layered Architecture: Route -> Controller -> Service -> Repository -> Database (`CLAUDE.md` §12)
- SQL อยู่ใน `src/repositories/` เท่านั้น ไม่ใช้ ORM (ADR 0003 §5)
- เรียก Python AI Service ผ่าน `src/clients/python.client.ts` เท่านั้น
- Error response ใช้ Standard Response Format (API.md §6)

## Endpoints

| Method | Path | หน้าที่ | Phase |
| --- | --- | --- | --- |
| GET | `/health` | สถานะ backend / database / ai_service (ENVIRONMENT_SETUP §32, §40) | 0 |
| GET | `/api/v1/reference` | สาขาวิชาและกลุ่มอาชีพ CF01–CF15 สำหรับฟอร์ม | 8 |
| GET | `/api/v1/skills?q=` | ค้นหาทักษะ (ชื่อหรือชื่อเรียกอื่น) สำหรับช่องเลือกทักษะ | 8 |
| GET | `/api/v1/survey-items` | ข้อคำถามแบบสอบถามตอนที่ 3 (ว่างจนกว่าจะผ่าน IOC) | 8 |
| POST | `/api/v1/sessions` | สร้างเซสชัน (`consent: true`, `major_id`) คืน `session_id`, `short_code` | 8 |
| GET | `/api/v1/sessions/me` | สถานะเซสชันและ `short_code` | 8 |
| PUT | `/api/v1/sessions/me/profile` | แบบสอบถามตอนที่ 1–2: เพศ, กลุ่มอาชีพเป้าหมาย 1–3 กลุ่ม | 8 |
| PUT | `/api/v1/sessions/me/resume` | ฟอร์ม 5 ขั้น → สกัดทักษะ 2 วิธี (เก็บก่อนผู้ใช้แก้) → ทักษะที่เสนอ | 8 |
| PUT | `/api/v1/sessions/me/skills` | ยืนยันทักษะ → กลุ่มอาชีพ 3 อันดับ + Skill Gap | 8 |
| GET | `/api/v1/sessions/me/result` | ผลลัพธ์และ Skill Gap | 8 |
| PUT | `/api/v1/sessions/me/gap-selection` | งาน 4: ทักษะที่อยากพัฒนา | 8 |
| POST | `/api/v1/sessions/me/tasks/:no` | งาน 1–4: `{event: start}` / `{event: finish, success}` | 8 |
| PUT | `/api/v1/sessions/me/survey` | แบบสอบถามตอนที่ 3 (คะแนน 1–5 ทุกข้อ) และตอนที่ 4 | 8 |

| POST | `/api/v1/researcher/login` | `{password}` → token อายุ 8 ชั่วโมง (ผิด 5 ครั้งใน 15 นาที = ล็อก) | 9 |
| GET | `/api/v1/researcher/overview` | โควตารายหลักสูตร, Hit@3 (รวม / หลักสูตร / เพศ), ผลงาน 1–4, ความพึงพอใจรายด้าน | 9 |
| PATCH | `/api/v1/researcher/sessions/:code/help` | `{task_no}` บันทึกการขอความช่วยเหลือด้วยรหัส 6 ตัว | 9 |
| GET | `/api/v1/researcher/export/:name.csv` | `sessions`, `tasks`, `survey`, `extraction` (UTF-8 BOM, ใช้รหัสแทนตัวตน) | 9 |

`/researcher/*` (ยกเว้น login) ต้องส่ง `Authorization: Bearer <token>` รหัสผ่านเก็บเป็น scrypt hash ใน `RESEARCHER_PASSWORD_HASH`
สร้างค่าใหม่: `node scripts/api/hash_researcher_password.mjs "<password>"` (ค่าใน `.env.example` คือรหัส `change_me` ใช้ทดสอบเท่านั้น)

`/sessions/me/*` ต้องส่ง Header `X-Session-Id` (ค่าจาก `POST /sessions`) ไม่มีระบบสมาชิก (CLAUDE.md §6)
Smoke test ทั้ง Flow: `bash scripts/api/smoke_user_flow.sh` (รันใน CI job `docker`)

`/health` ตอบ HTTP 200 เสมอ; `data.status` เป็น `ok` หรือ `degraded`
และไม่แสดงรายละเอียด Error (ENVIRONMENT_SETUP §40)

## Environment Variables

| Variable | Required | Default |
| --- | --- | --- |
| `DATABASE_URL` | yes | - |
| `AI_SERVICE_URL` | yes | - |
| `BACKEND_PORT` | no | `4000` |
| `FRONTEND_PORT` | no | `3000` (ใช้สร้าง CORS origin) |
| `NODE_ENV` | no | `development` |

Local: ค่าอยู่ใน `apps/api/.env` (ENVIRONMENT_SETUP §17) ห้าม Commit
ใช้ `localhost` แทนชื่อ Service เมื่อรันนอก Docker (ENVIRONMENT_SETUP §14)

## Scripts

| Command | หน้าที่ |
| --- | --- |
| `npm run dev` | รันด้วย tsx (reload อัตโนมัติ, ไม่ตรวจ type) |
| `npm run typecheck` | ตรวจ type ด้วย tsc |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (`node:test`, ไฟล์ `*.test.ts`) |
| `npm run build` | Compile ไป `dist/` |
| `npm start` | รัน `dist/server.js` |

## Docker

```bash
docker build -t career-api-service .
```

รันร่วมกับ Service อื่นผ่าน `docker-compose.yml` ที่ Root

## Structure

ดู `docs/01-architecture/FOLDER_STRUCTURE.md` §12-13
