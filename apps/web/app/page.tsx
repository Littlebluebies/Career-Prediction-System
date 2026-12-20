import Link from "next/link";

// Home (UI_UX_SPEC §6): what the system does, what to prepare, how long it takes, and the disclaimer.

const STEPS = [
  ["กรอกเรซูเม่ 5 ขั้น", "ทักษะ โครงการ ประสบการณ์หรือฝึกงาน และใบรับรอง มีตัวอย่างให้ทุกขั้น ข้ามขั้นที่ไม่มีได้"],
  ["ยืนยันทักษะ", "ระบบหาทักษะจากเรซูเม่ของคุณ แล้วให้คุณติ๊กเอาออกหรือเพิ่มเอง พร้อมบอกระดับหลักฐานของแต่ละทักษะ"],
  ["ดูกลุ่มอาชีพ 3 อันดับ", "จาก 15 กลุ่มอาชีพด้านสื่อสารมวลชน พร้อมร้อยละความสอดคล้องและทักษะที่ตรงกับแต่ละกลุ่ม"],
  ["ดูช่องว่างทักษะ", "ทักษะที่กลุ่มอาชีพต้องการแต่ยังไม่อยู่ในเรซูเม่ เลือกทักษะที่อยากพัฒนา แล้วบันทึกเรซูเม่เป็น PDF ได้"],
] as const;

const PREPARE = [
  "ชื่อโปรแกรมและทักษะที่คุณใช้เป็น เช่น Premiere Pro, Photoshop, Figma",
  "โครงการที่เคยทำ เช่น งานในวิชาเรียน งานประกวด งานจบ",
  "งานหรือการฝึกงานที่เคยทำ (ถ้ามี)",
  "ชื่อใบรับรองหรือคอร์สที่เรียนจบ (ถ้ามี)",
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-14 px-4 py-16 sm:px-6 sm:py-24">
      <header className="flex flex-col gap-5">
        <h1 className="text-3xl font-semibold leading-tight text-balance sm:text-4xl">
          ทักษะในเรซูเม่ของคุณ เหมาะกับกลุ่มอาชีพไหน และควรพัฒนาอะไรต่อ
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">
          กรอกเรซูเม่ผ่านแบบฟอร์ม ระบบจะระบุทักษะ แนะนำกลุ่มอาชีพ 3 อันดับจาก 15 กลุ่มในงานด้านสื่อสารมวลชน
          และแสดงทักษะที่ยังไม่ได้ระบุ พร้อมแนวทางพัฒนา
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/analyze"
            className="rounded-lg bg-primary px-6 py-3 font-medium text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
          >
            เริ่มวิเคราะห์
          </Link>
          <Link
            href="/about"
            className="rounded-lg border border-line bg-surface px-6 py-3 font-medium hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
          >
            อ่านวิธีใช้งาน
          </Link>
        </div>
        <p className="text-sm text-muted">ใช้เวลาประมาณ 15–20 นาที · ไม่ต้องสมัครสมาชิก · ไม่เก็บชื่อและข้อมูลติดต่อ</p>
      </header>

      <section className="flex flex-col gap-4" aria-labelledby="steps">
        <h2 id="steps" className="text-xl font-semibold">
          ขั้นตอนการใช้งาน
        </h2>
        <ol className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
          {STEPS.map(([title, detail], i) => (
            <li key={title} className="flex gap-4 px-5 py-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">{i + 1}</span>
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="prepare">
        <h2 id="prepare" className="text-xl font-semibold">
          เตรียมอะไรมาบ้าง
        </h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 leading-relaxed">
          {PREPARE.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="text-sm text-muted">ไม่ต้องมีไฟล์เรซูเม่ ระบบให้กรอกทีละขั้น ไม่มีข้อมูลส่วนไหนก็ข้ามได้ ยกเว้นทักษะที่ต้องมีอย่างน้อย 1 ทักษะ</p>
      </section>

      <footer className="flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted">
        <p>ผลการวิเคราะห์เป็นข้อมูลประกอบการวางแผนพัฒนาทักษะและอาชีพ ไม่ใช่การรับประกันการได้งาน</p>
        <p>คณะเทคโนโลยีสื่อสารมวลชน มหาวิทยาลัยเทคโนโลยีราชมงคลธัญบุรี</p>
      </footer>
    </main>
  );
}
