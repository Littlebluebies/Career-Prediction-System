import Link from "next/link";

import { CheckIcon, Seal } from "@/components/icons";

// Home (UI_UX_SPEC §6): what the system does, what to prepare, how long it takes, and the disclaimer.
// The first viewport shows the mechanism: a sample Skill Record (labelled as a sample).

const SAMPLE = [
  { skill: "Adobe Premiere Pro", from: "พบในการฝึกงาน 1 รายการ", level: 3 },
  { skill: "edit digital moving images", from: "พบในโครงการ 2 รายการ", level: 2 },
  { skill: "Figma", from: "ระบุไว้ในทักษะ · มีใบรับรอง", level: 1 },
] as const;

const STEPS = [
  ["กรอกเรซูเม่ 5 ขั้น", "ทักษะ โครงการ ประสบการณ์หรือฝึกงาน และใบรับรอง มีตัวอย่างให้ทุกขั้น ข้ามขั้นที่ไม่มีได้"],
  ["ยืนยันทักษะ", "ระบบหาทักษะจากเรซูเม่ แล้วให้คุณติ๊กเอาออกหรือเพิ่มเอง ทุกทักษะได้ระดับตามหลักฐานที่คุณเขียน"],
  ["รับกลุ่มอาชีพ 3 อันดับ", "จาก 15 กลุ่มอาชีพด้านสื่อสารมวลชน พร้อมร้อยละความสอดคล้องและทักษะที่ทำให้ได้กลุ่มนั้น"],
  ["เลือกทักษะที่จะพัฒนาต่อ", "ดูทักษะที่กลุ่มอาชีพต้องการแต่ยังไม่อยู่ในเรซูเม่ แล้วบันทึกเรซูเม่ของคุณเป็น PDF"],
] as const;

const PREPARE = [
  "ชื่อโปรแกรมและทักษะที่คุณใช้เป็น เช่น Premiere Pro, Photoshop, Figma",
  "โครงการที่เคยทำ เช่น งานในวิชาเรียน งานประกวด งานจบ",
  "งานหรือการฝึกงานที่เคยทำ (ถ้ามี)",
  "ชื่อใบรับรองหรือคอร์สที่เรียนจบ (ถ้ามี)",
];

function Bars({ level }: { level: number }) {
  return (
    <span className="inline-flex items-end gap-[3px]" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span key={n} className={`w-[5px] rounded-full ${n <= level ? "bg-ink" : "bg-line"}`} style={{ height: 6 + n * 4 }} />
      ))}
    </span>
  );
}

const pill =
  "inline-flex min-h-12 items-center rounded-full px-7 text-[17px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-20 px-4 pt-6 pb-12 sm:gap-28 sm:px-8 sm:pt-8">
      <section className="flex flex-col gap-12 sm:gap-16">
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="text-[17px] font-semibold tracking-tight">
            <span className="whitespace-nowrap">ระบบแนะนำอาชีพ</span>
            <span className="whitespace-nowrap">และวิเคราะห์ช่องว่างทักษะ</span>
          </span>
          <Link href="/about" className="text-[15px] whitespace-nowrap text-primary hover:text-primary-dark">
            วิธีใช้งาน ›
          </Link>
        </header>
        <div className="flex flex-col gap-6 sm:pt-8">
          <h1 className="max-w-4xl text-[40px] leading-[1.12] font-semibold tracking-tight text-balance sm:text-[64px]">
            {/* keep Thai phrases whole: the browser may otherwise split หลัก|ฐาน */}
            <span className="whitespace-nowrap">สิ่งที่คุณทำมา</span> <span className="whitespace-nowrap">คือหลักฐาน</span>
            <span className="whitespace-nowrap">ของก้าวต่อไป</span>
          </h1>
          <p className="max-w-2xl text-[19px] leading-relaxed text-muted sm:text-[21px]">
            กรอกเรซูเม่ ระบบจะเปลี่ยนสิ่งที่คุณทำมาเป็นบันทึกทักษะ แนะนำกลุ่มอาชีพที่ตรงกับคุณ 3 อันดับจาก 15 กลุ่ม และบอกทักษะถัดไปที่ควรพัฒนา
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/analyze" className={`${pill} bg-primary text-white hover:bg-primary-dark`}>
              เริ่มสร้างบันทึกทักษะ
            </Link>
            <Link href="/about" className="text-[17px] text-primary hover:text-primary-dark">
              ดูว่าระบบทำงานอย่างไร ›
            </Link>
          </div>
          <p className="text-[15px] text-muted">ใช้เวลาประมาณ 15–20 นาที · ไม่ต้องสมัครสมาชิก · ไม่เก็บชื่อและข้อมูลติดต่อ</p>
        </div>

        {/* the mechanism, shown: a sample record, labelled as a sample */}
        <figure className="flex flex-col gap-0 rounded-[28px] bg-surface p-6 sm:p-10" aria-label="ตัวอย่างบันทึกทักษะ">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-4">
            <p className="text-[19px] font-semibold">บันทึกทักษะ</p>
            <p className="text-sm text-muted">ตัวอย่าง · เลขที่ <span className="tracking-wider tabular-nums">A1B2C3</span></p>
          </div>
          <ul className="divide-y divide-line">
            {SAMPLE.map((r) => (
              <li key={r.skill} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-4 sm:grid-cols-[1.2fr_1fr_auto]">
                <span className="text-[17px] font-semibold sm:text-[19px]">{r.skill}</span>
                <span className="order-3 col-span-2 text-[15px] text-muted sm:order-none sm:col-span-1">{r.from}</span>
                <span className="flex items-center gap-2 text-[15px] font-semibold tabular-nums">
                  <Bars level={r.level} /> ระดับ {r.level}
                </span>
              </li>
            ))}
          </ul>
          <figcaption className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 border-t border-ink pt-5 sm:flex sm:gap-6">
            <Seal className="row-span-2 size-16 sm:size-20" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] text-muted">กลุ่มอาชีพที่ตรงที่สุด</span>
              <span className="text-[19px] leading-tight font-semibold tracking-tight text-balance sm:text-[24px]">Post-Production &amp; Motion/VFX</span>
            </span>
            <span className="text-[36px] leading-none font-semibold tracking-tight tabular-nums sm:text-[56px]">62%</span>
          </figcaption>
        </figure>
      </section>

      <section className="grid gap-10 sm:grid-cols-[1fr_2fr] sm:gap-16" aria-labelledby="steps">
        <h2 id="steps" className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">
          สี่ขั้น จากเรซูเม่ถึงทักษะถัดไป
        </h2>
        <ol className="flex flex-col divide-y divide-line border-y border-line">
          {STEPS.map(([title, detail], i) => (
            <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-x-2 py-5">
              <span className="text-[19px] font-semibold text-muted tabular-nums">{i + 1}</span>
              <div className="flex flex-col gap-1">
                <h3 className="text-[19px] font-semibold">{title}</h3>
                <p className="text-[15px] leading-relaxed text-muted">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-10 sm:grid-cols-[1fr_2fr] sm:gap-16" aria-labelledby="prepare">
        <h2 id="prepare" className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">
          เตรียมอะไรมาบ้าง
        </h2>
        <div className="flex flex-col gap-5">
          <ul className="flex flex-col gap-3 text-[17px] leading-relaxed">
            {PREPARE.map((p) => (
              <li key={p} className="flex gap-3">
                <CheckIcon className="mt-1.5" />
                {p}
              </li>
            ))}
          </ul>
          <p className="text-[15px] text-muted">ไม่ต้องมีไฟล์เรซูเม่ ระบบให้กรอกทีละขั้น ไม่มีข้อมูลส่วนไหนก็ข้ามได้ ยกเว้นทักษะที่ต้องมีอย่างน้อย 1 ทักษะ</p>
          <Link href="/analyze" className={`${pill} self-start bg-ink text-white hover:bg-ink/85`}>
            เริ่มเลย
          </Link>
        </div>
      </section>

      <footer className="flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted">
        <p>ระบบแนะนำอาชีพและวิเคราะห์ช่องว่างทักษะ</p>
        <p>ผลการวิเคราะห์เป็นข้อมูลประกอบการวางแผนพัฒนาทักษะและอาชีพ ไม่ใช่การรับประกันการได้งาน</p>
        <p>คณะเทคโนโลยีสื่อสารมวลชน มหาวิทยาลัยเทคโนโลยีราชมงคลธัญบุรี</p>
      </footer>
    </main>
  );
}
