# services/ai — Python AI/NLP Service

หน้าที่: AI / NLP / Data Processing (`CLAUDE.md` §5)
Framework: FastAPI + Uvicorn + Pydantic (`docs/decisions/0004-ai-service.md`)
Runtime: Python 3.13 (`docs/decisions/0008-runtime-and-dependency-versions.md`)

## กติกา

- **Internal service เท่านั้น** เรียกได้จาก Express Backend ไม่ใช่ Public API
  Frontend ห้ามเรียก Service นี้โดยตรง (API.md §34)
- ห้ามเป็น Main Backend (`CLAUDE.md` §5)
- `/docs`, `/redoc`, `/openapi.json` เปิดเฉพาะเมื่อ `NODE_ENV=development` (ADR 0004 §5)
- `requirements.txt` ตรึงทุกบรรทัดด้วย `==` (ENVIRONMENT_SETUP §11)

## Endpoints

| Method | Path | หน้าที่ | Phase |
| --- | --- | --- | --- |
| GET | `/health` | Health check (Standard Response Format, API.md §6) | 0 |
| POST | `/internal/analyze` | Analysis (API.md §35-37) | ยังไม่สร้าง |

## Skill Extraction (`app/extractors/skills.py`, ADR 0013 §4)

| Method | Dictionary | Normalisation |
| --- | --- | --- |
| `PROPOSED` | ชื่อมาตรฐาน + ชื่อเรียกอื่น (`datasets/processed/skill/`) | NFKC, ตัวพิมพ์เล็ก, เครื่องหมาย → ช่องว่าง |
| `BASELINE` (Exact Match) | ชื่อมาตรฐานอย่างเดียว | ตัวพิมพ์เล็กอย่างเดียว |

- จับคู่ทั้งคำ และเลือกคำที่ยาวที่สุดก่อน คำที่ยาวไม่เกิน 3 ตัว (เช่น `PR`, `AR`) ต้องตรงตัวพิมพ์
- Test: `python -m unittest discover -s tests -t .` (รันใน `services/ai`, ใช้ Standard Library)

## Endpoints (เรียกจาก Express เท่านั้น)

| Method | Path | หน้าที่ |
| --- | --- | --- |
| GET | `/health` | Liveness |
| POST | `/extract` | `{text}` → ทักษะที่พบ `{proposed, baseline}` |
| POST | `/predict` | `{skills}` → คะแนน 15 กลุ่ม + 3 อันดับแรกพร้อมโปรไฟล์ทักษะ |

- `DATASET_DIR`: โฟลเดอร์ `datasets/processed` (Docker mount ที่ `/data`)
- `MODEL_DIR`: โฟลเดอร์ผลของ `training/train.py` ถ้าไม่ตั้ง ใช้แบบจำลองชั่วคราว
  (`app/matching/careers.py` ReferenceModel: Cosine กับโปรไฟล์ทักษะจากอาชีพ ESCO ของแต่ละกลุ่ม)
  จนกว่าจะ Train จากประกาศงานเสร็จ

## Model Training (`training/train.py`, Phase 6, Offline)

ไม่ได้รันในระบบเว็บ ใช้ Train ครั้งเดียวจากประกาศงานที่ติดป้ายแล้ว (RESUME_ONLY_DESIGN §5)

```bash
cd services/ai
python -m pip install -r requirements-train.txt
python -m training.train --data <training.csv> --out <models/version>
```

- Input: 1 แถวต่อ 1 ประกาศ `posting_ref,skills,labels` (คั่นหลายค่าด้วย `|`, labels = CF01–CF15)
- แบ่ง 80/20 ด้วย Iterative Stratification, เทียบ 8 แบบจำลอง (Binary Relevance) กับ Cosine Similarity
- Output: `model.joblib` (Macro F1 สูงสุด), `skill_vocab.json`, `cf_skill_profile.json`, `metadata.json`, `model_comparison.csv`

## Environment Variables

| Variable | Default | หน้าที่ |
| --- | --- | --- |
| `NODE_ENV` | `development` | เปิด/ปิด API docs |
| `AI_SERVICE_PORT` | `8000` | Port ที่ Service listen |

## Run (local, Git Bash)

```bash
cd services/ai
py -3.13 -m venv .venv            # ครั้งแรกเท่านั้น
source .venv/Scripts/activate     # CMD/PowerShell: .venv\Scripts\activate
python -m pip install -r requirements.txt
python -m app.main
```

ตรวจ: `curl http://localhost:8000/health`

## Run (Docker)

```bash
docker build -t career-ai-service .
docker run --rm -p 8000:8000 career-ai-service
```

## Structure

ดู `docs/01-architecture/FOLDER_STRUCTURE.md` §14-15
