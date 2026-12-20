import Link from "next/link";

import { ArrowIcon, CheckIcon, PlusIcon, Stars } from "@/components/icons";

// Home (UI_UX_SPEC §6): what the system does, what to prepare, how long it takes, and the disclaimer.
// The first viewport shows the mechanism: a sample sticker sheet (labelled as a sample).

const SAMPLE = [
  { skill: "Premiere Pro", level: 3, look: "bg-tomato -rotate-3" },
  { skill: "ตัดต่อวิดีโอ", level: 2, look: "bg-sun rotate-2" },
  { skill: "Figma", level: 1, look: "bg-mint rotate-1" },
  { skill: "ถ่ายภาพ", level: 2, look: "bg-sky -rotate-2" },
] as const;

const SLOTS = ["After Effects", "Colour grading", "Cinema 4D"];

const STEPS = [
  ["กรอกเรซูเม่ 5 ขั้น", "ทักษะ โครงการ ประสบการณ์หรือฝึกงาน และใบรับรอง มีตัวอย่างให้ทุกขั้น ข้ามขั้นที่ไม่มีได้", "bg-tomato"],
  ["ยืนยันสติกเกอร์ทักษะ", "ระบบหาทักษะจากเรซูเม่ ให้คุณเอาออกหรือเพิ่มเอง ทุกทักษะได้ดาวตามหลักฐานที่คุณเขียน", "bg-sun"],
  ["รับกลุ่มอาชีพ 3 อันดับ", "จาก 15 กลุ่มอาชีพด้านสื่อสารมวลชน พร้อมร้อยละความสอดคล้องและทักษะที่พาคุณมาถึง", "bg-mint"],
  ["เลือกสติกเกอร์ชิ้นต่อไป", "ดูทักษะที่กลุ่มอาชีพต้องการแต่ยังไม่อยู่ในเรซูเม่ เลือกสิ่งที่อยากพัฒนา แล้วเก็บเรซูเม่เป็น PDF", "bg-sky"],
] as const;

const PREPARE = [
  "ชื่อโปรแกรมและทักษะที่คุณใช้เป็น เช่น Premiere Pro, Photoshop, Figma",
  "โครงการที่เคยทำ เช่น งานในวิชาเรียน งานประกวด งานจบ",
  "งานหรือการฝึกงานที่เคยทำ (ถ้ามี)",
  "ชื่อใบรับรองหรือคอร์สที่เรียนจบ (ถ้ามี)",
];

const cta =
  "font-display inline-flex min-h-14 items-center gap-2 rounded-full bg-ink px-8 text-[18px] font-medium text-white shadow-[var(--shadow-sticker)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/35";

const sticker = "font-display inline-flex items-center gap-2 rounded-full border-4 border-white px-4 py-1.5 text-ink shadow-[var(--shadow-sticker)]";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-24 px-4 pt-6 pb-12 sm:gap-32 sm:px-8 sm:pt-8">
      <section className="flex flex-col gap-10 sm:gap-14">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span className="font-display text-[17px] font-semibold">
            <span className="whitespace-nowrap">ระบบแนะนำอาชีพ</span>
            <span className="whitespace-nowrap">และวิเคราะห์ช่องว่างทักษะ</span>
          </span>
          <Link href="/about" className="text-[15px] font-semibold whitespace-nowrap text-primary underline-offset-4 hover:underline">
            วิธีใช้งาน
          </Link>
        </header>

        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-10">
          <div className="flex flex-col gap-7">
            <h1 className="font-display text-[44px] leading-[1.18] font-semibold text-balance sm:text-[68px]">
              <span className="whitespace-nowrap">ทุกอย่างที่คุณทำมา</span>
              <br />
              คือ{" "}
              <span className="slap inline-block -rotate-3 rounded-[22px] border-[6px] border-white bg-tomato px-4 text-white shadow-[var(--shadow-sticker)]">
                สติกเกอร์
              </span>
              <br />
              <span className="whitespace-nowrap">ทักษะของคุณ</span>
            </h1>
            <p className="max-w-[34em] text-[19px] leading-relaxed text-muted">
              เล่าผ่านเรซูเม่ 15 นาที แล้วแปะทักษะลงแผ่นของคุณ ระบบจะบอกว่าแผ่นนี้พาไปกลุ่มอาชีพไหน 3 อันดับจาก 15 กลุ่ม และช่องว่างไหนรอสติกเกอร์ชิ้นต่อไป
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/analyze" className={cta}>
                เริ่มแปะทักษะแรก <ArrowIcon />
              </Link>
              <Link href="/about" className="text-[17px] font-semibold text-primary underline-offset-4 hover:underline">
                ดูว่าระบบทำงานอย่างไร
              </Link>
            </div>
            <p className="text-[15px] text-muted">15–20 นาที · ไม่ต้องสมัครสมาชิก · ไม่เก็บชื่อและข้อมูลติดต่อ</p>
          </div>

          {/* the mechanism, shown: a sample sheet, labelled as a sample */}
          <figure
            className="relative flex flex-col gap-6 rounded-[34px] bg-surface p-6 pb-8 shadow-[var(--shadow-sheet)] sm:p-9 sm:pb-10"
            aria-label="ตัวอย่างแผ่นทักษะ"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-muted">
              <span>แผ่นทักษะ · ตัวอย่าง</span>
              <span>
                เลขที่ <span className="tracking-wider tabular-nums">A1B2C3</span>
              </span>
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-muted">มีแล้ว</p>
              <ul className="flex flex-wrap gap-x-3 gap-y-4">
                {SAMPLE.map((s, i) => (
                  <li key={s.skill} className={`slap ${sticker} ${s.look} text-[17px] font-medium`} style={{ animationDelay: `${250 + i * 120}ms` }}>
                    {s.skill}
                    <Stars level={s.level} className="text-[15px]" />
                    <span className="sr-only">ระดับ {s.level}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 sm:pr-48">
              <p className="text-sm font-semibold text-muted">ช่องที่รอสติกเกอร์ชิ้นต่อไป</p>
              <ul className="flex flex-wrap gap-3">
                {SLOTS.map((s) => (
                  <li
                    key={s}
                    className="font-display inline-flex items-center gap-2 rounded-full border-[3px] border-dashed border-field/70 px-4 py-1.5 text-[16px] font-medium text-muted"
                  >
                    <PlusIcon /> {s}
                  </li>
                ))}
              </ul>
            </div>
            <figcaption
              className="slap font-display grid size-40 rotate-6 place-items-center self-end rounded-full border-[6px] border-white bg-grape text-center text-ink shadow-[var(--shadow-sticker)] sm:absolute sm:right-8 sm:bottom-8 sm:size-48"
              style={{ animationDelay: "900ms" }}
            >
              <span className="flex flex-col items-center">
                <span className="text-[44px] leading-none font-semibold tabular-nums sm:text-[52px]">62%</span>
                <span className="mt-1 text-[14px] leading-tight font-medium">
                  Post-Production
                  <br />& Motion/VFX
                </span>
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="flex flex-col gap-10" aria-labelledby="steps">
        <h2 id="steps" className="font-display max-w-2xl text-[32px] leading-tight font-semibold text-balance sm:text-[44px]">
          สี่ขั้น จากเรซูเม่ถึงสติกเกอร์ชิ้นต่อไป
        </h2>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {STEPS.map(([title, detail, tone], i) => (
            <li key={title} className="relative flex flex-col gap-3">
              {i < STEPS.length - 1 && (
                <span aria-hidden className="absolute top-8 left-20 hidden h-0 w-[calc(100%-4rem)] border-t-[3px] border-dashed border-field/50 lg:block" />
              )}
              <span
                className={`font-display grid size-16 place-items-center rounded-full border-[5px] border-white text-[26px] font-semibold text-ink shadow-[var(--shadow-sticker)] ${tone} ${i % 2 ? "rotate-3" : "-rotate-3"}`}
              >
                {i + 1}
              </span>
              <h3 className="font-display text-[21px] font-semibold">{title}</h3>
              <p className="text-[16px] leading-relaxed text-muted">{detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="grid gap-10 rounded-[34px] bg-surface p-6 shadow-[var(--shadow-sheet)] sm:p-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16"
        aria-labelledby="prepare"
      >
        <div className="flex flex-col gap-4">
          <h2 id="prepare" className="font-display text-[32px] leading-tight font-semibold sm:text-[40px]">
            เตรียมอะไรมาบ้าง
          </h2>
          <p className="text-[16px] leading-relaxed text-muted">
            ไม่ต้องมีไฟล์เรซูเม่ ระบบให้กรอกทีละขั้น ไม่มีข้อมูลส่วนไหนก็ข้ามได้ ยกเว้นทักษะที่ต้องมีอย่างน้อย 1 ทักษะ
          </p>
        </div>
        <div className="flex flex-col gap-8">
          <ul className="flex flex-col gap-4 text-[17px] leading-relaxed">
            {PREPARE.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-[3px] border-white bg-mint text-ink shadow-[var(--shadow-sticker)]">
                  <CheckIcon />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <Link href="/analyze" className={`${cta} self-start`}>
            เริ่มเลย <ArrowIcon />
          </Link>
        </div>
      </section>

      <footer className="flex flex-col gap-2 border-t-2 border-dashed border-field/40 pt-6 text-sm text-muted">
        <p className="font-display font-semibold text-ink">ระบบแนะนำอาชีพและวิเคราะห์ช่องว่างทักษะ</p>
        <p>ผลการวิเคราะห์เป็นข้อมูลประกอบการวางแผนพัฒนาทักษะและอาชีพ ไม่ใช่การรับประกันการได้งาน</p>
        <p>คณะเทคโนโลยีสื่อสารมวลชน มหาวิทยาลัยเทคโนโลยีราชมงคลธัญบุรี</p>
      </footer>
    </main>
  );
}
