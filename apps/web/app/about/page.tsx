import type { Metadata } from "next";
import Link from "next/link";

import { ArrowIcon, PlusIcon, Stars } from "@/components/icons";

// About the system (RESUME_ONLY_DESIGN §10): how the recommendation works, what the
// numbers and levels mean, what is stored. Wording follows the consent page and ADR 0013/0016.

export const metadata: Metadata = { title: "วิธีใช้งานและที่มาของผลลัพธ์" };

const LEVELS = [
  [1, "ทักษะอยู่ในรายการทักษะของเรซูเม่ แต่ยังไม่พบในโครงการหรือประสบการณ์"],
  [2, "พบทักษะนั้นในโครงการที่คุณเขียน"],
  [3, "พบทักษะนั้นในงานหรือการฝึกงานที่คุณเขียน"],
  [0, "พบทักษะนั้นในส่วนใบรับรองด้วย (เป็นเครื่องหมายเพิ่ม ไม่นับเป็นระดับ)"],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-[26px] leading-tight font-semibold">{title}</h2>
      <div className="flex flex-col gap-3 text-[17px] leading-relaxed">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-12 px-4 py-10 sm:px-6 sm:py-16">
      <header className="flex flex-col gap-3">
        <Link href="/" className="font-display self-start text-[15px] font-semibold text-primary underline-offset-4 hover:underline">
          ระบบแนะนำอาชีพและวิเคราะห์ช่องว่างทักษะ
        </Link>
        <h1 className="font-display mt-4 text-[40px] leading-[1.15] font-semibold text-balance sm:text-[48px]">วิธีใช้งานและที่มาของผลลัพธ์</h1>
        <p className="text-[19px] leading-relaxed text-muted">
          ระบบนี้ช่วยนักศึกษาคณะเทคโนโลยีสื่อสารมวลชนดูว่า ทักษะในเรซูเม่สอดคล้องกับกลุ่มอาชีพไหนใน 15 กลุ่ม
          และมีทักษะอะไรที่กลุ่มอาชีพนั้นต้องการแต่ยังไม่อยู่ในเรซูเม่
        </p>
      </header>

      <Section title="ระบบแนะนำกลุ่มอาชีพอย่างไร">
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          <li>คุณกรอกเรซูเม่ผ่านแบบฟอร์ม 5 ขั้น</li>
          <li>ระบบหาทักษะจากข้อความ โดยเทียบกับรายการทักษะมาตรฐาน ESCO และชื่อเรียกที่ใช้กันบ่อย รวมถึงคำภาษาไทย</li>
          <li>คุณตรวจและยืนยันทักษะเอง เอาออกหรือเพิ่มได้</li>
          <li>ระบบเทียบทักษะที่ยืนยันแล้วกับทักษะที่แต่ละกลุ่มอาชีพต้องการ แล้วแสดง 3 กลุ่มที่สอดคล้องที่สุด</li>
        </ol>
        <p className="text-muted">กลุ่มอาชีพที่คุณเลือกตอนต้นไม่ได้ใช้ในการคำนวณ ระบบใช้เพื่อประเมินความแม่นยำของงานวิจัยเท่านั้น</p>
      </Section>

      <Section title="ร้อยละในผลลัพธ์หมายถึงอะไร">
        <p>
          ร้อยละคือความสอดคล้องระหว่างทักษะของคุณกับทักษะที่กลุ่มอาชีพนั้นต้องการ <strong className="font-semibold">ไม่ใช่โอกาสในการได้งาน</strong>{" "}
          ถ้าร้อยละต่ำ อาจเป็นเพราะเรซูเม่ยังเขียนทักษะไว้น้อย ไม่ได้แปลว่าคุณไม่เหมาะกับกลุ่มนั้น
        </p>
      </Section>

      <Section title="ระดับของทักษะ">
        <p>ระดับบอกว่าพบทักษะในส่วนไหนของเรซูเม่ ไม่ได้วัดว่าคุณเก่งแค่ไหน</p>
        <dl className="grid gap-x-6 gap-y-3 rounded-[32px] bg-surface p-6 shadow-[var(--shadow-sheet)] sm:grid-cols-[auto_1fr]">
          {LEVELS.map(([level, detail]) => (
            <div key={level} className="contents">
              <dt className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap">
                {level ? (
                  <>
                    <Stars level={level} /> ระดับ {level}
                  </>
                ) : (
                  <span className="rounded-full bg-sun px-2.5 py-0.5">มีใบรับรอง</span>
                )}
              </dt>
              <dd className="text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
        <p className="text-muted">อยากได้ระดับที่สะท้อนตัวคุณ ให้เขียนชื่อโปรแกรมที่ใช้ไว้ในโครงการและประสบการณ์ด้วย</p>
      </Section>

      <Section title="ช่องว่างทักษะ (Skill Gap)">
        <p>
          แสดงทักษะที่กลุ่มอาชีพต้องการ เรียงตามความถี่ ทักษะที่คุณระบุแล้วเป็นสติกเกอร์สี ส่วนทักษะที่ยังไม่พบในเรซูเม่เป็นช่องเส้นประ{" "}
          <span className="font-display inline-flex items-center gap-1 rounded-full border-2 border-dashed border-field/70 px-2.5 text-[15px] text-muted">
            <PlusIcon /> ช่องว่าง
          </span>{" "}
          ที่รอสติกเกอร์ชิ้นต่อไป ซึ่งไม่ได้แปลว่าคุณไม่มีทักษะนั้น อาจมีอยู่แล้วแต่ยังไม่ได้เขียนไว้
        </p>
      </Section>

      <Section title="ข้อมูลที่ระบบเก็บ">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>ไม่ต้องสมัครสมาชิก และไม่เก็บชื่อ เบอร์โทร หรืออีเมล ข้อมูลติดต่อใช้แค่ตอนพิมพ์เรซูเม่ในเครื่องของคุณ</li>
          <li>เก็บทักษะ โครงการ ประสบการณ์ ผลลัพธ์ และคำตอบแบบสอบถาม โดยใช้รหัสแทนตัวตน เพื่อใช้ในงานวิจัยเท่านั้น</li>
          <li>รหัส 6 ตัวที่มุมขวาบนของหน้าจอ ใช้แจ้งผู้วิจัยเมื่อต้องการความช่วยเหลือ</li>
          <li>ถ้ารีเฟรชหน้าระหว่างกรอก ข้อมูลที่กรอกไว้จะหาย ต้องเริ่มใหม่</li>
        </ul>
      </Section>

      <footer className="flex flex-col gap-4 border-t-2 border-dashed border-field/40 pt-6">
        <p className="text-sm text-muted">ผลการวิเคราะห์เป็นข้อมูลประกอบการวางแผนพัฒนาทักษะและอาชีพ ไม่ใช่การรับประกันการได้งาน</p>
        <Link
          href="/analyze"
          className="font-display inline-flex min-h-14 items-center gap-2 self-start rounded-full bg-ink px-8 text-[18px] font-medium text-white shadow-[var(--shadow-sticker)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/35"
        >
          เริ่มแปะทักษะแรก <ArrowIcon />
        </Link>
      </footer>
    </main>
  );
}
