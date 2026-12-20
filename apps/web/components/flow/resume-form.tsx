"use client";

import { useState } from "react";

import type { ResumeContent } from "@/types/flow";

import { CheckIcon } from "@/components/icons";

import { Button, ErrorText, Field, inputClass, ListEditor, NextHint, SkillPicker, StepCard, Sticker } from "./ui";

// Step 2 = task 1: the 5-step resume form (RESUME_ONLY_DESIGN §3).
// Contact details stay in the browser for the printed resume and are never sent.

export interface Contact {
  name: string;
  phone: string;
  email: string;
  education: string;
}

const PARTS = ["ข้อมูลส่วนตัว", "ทักษะ", "โครงการ", "ประสบการณ์", "ใบรับรอง"];

/** What to write in each part. Shown above the fields so it stays visible while typing. */
const GUIDE: { what: string; example?: string; skip?: boolean }[] = [
  { what: "ข้อมูลส่วนนี้อยู่ในเครื่องของคุณเท่านั้น ใช้ตอนพิมพ์เรซูเม่เป็น PDF ไม่ถูกส่งไปที่ระบบ", skip: true },
  {
    what: "ค้นหาทักษะหรือชื่อโปรแกรมที่คุณใช้เป็น แล้วกดเลือกจากรายการ ถ้าหาไม่เจอให้พิมพ์ไว้ในช่องด้านล่าง ต้องมีอย่างน้อย 1 ทักษะ",
    example: "Premiere Pro, Photoshop, Figma, ตัดต่อวิดีโอ, ทำงานเป็นทีม",
  },
  {
    what: "เขียนโครงการละ 1 กล่อง: ทำอะไร หน้าที่ของคุณ และโปรแกรมที่ใช้ ชื่อโปรแกรมที่เขียนไว้จะนับเป็นหลักฐานว่าคุณใช้ทักษะนั้นในโครงการ (ระดับ 2)",
    example: "ทำหนังสั้นจบภาค 10 นาที รับหน้าที่ตัดต่อและแก้สีด้วย Premiere Pro",
    skip: true,
  },
  {
    what: "เขียนงานหรือการฝึกงานละ 1 กล่อง: ตำแหน่ง ที่ทำงาน และงานที่ทำ ชื่อโปรแกรมที่เขียนไว้จะนับเป็นหลักฐานว่าคุณใช้ทักษะนั้นในการทำงาน (ระดับ 3)",
    example: "ฝึกงานฝ่ายกราฟิก 3 เดือน ออกแบบโพสต์โซเชียลมีเดียด้วย Photoshop และ Illustrator",
    skip: true,
  },
  {
    what: "ชื่อใบรับรองหรือคอร์สที่เรียนจบ และผู้ออกใบรับรอง 1 กล่องต่อ 1 ใบ",
    example: "Google Digital Marketing & E-commerce (Google)",
    skip: true,
  },
];

export function ResumeForm({
  contact,
  setContact,
  content,
  setContent,
  onBack,
  onSubmit,
}: {
  contact: Contact;
  setContact: (c: Contact) => void;
  content: ResumeContent;
  setContent: (c: ResumeContent) => void;
  onBack: () => void;
  onSubmit: () => Promise<void>;
}) {
  const [part, setPart] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof ResumeContent>(key: K, value: ResumeContent[K]) => setContent({ ...content, [key]: value });
  const hasSkills = content.selected_skills.length > 0 || content.skills_text.trim().length > 0;
  const guide = GUIDE[part];

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ส่งไม่สำเร็จ");
      setBusy(false);
    }
  }

  return (
    <StepCard title={`เรซูเม่ ขั้นที่ ${part + 1}/5: ${PARTS[part]}`}>
      <ol className="flex flex-wrap gap-2" aria-label="ส่วนของเรซูเม่ กดเพื่อไปยังส่วนนั้น">
        {PARTS.map((p, i) => (
          <li key={p}>
            <button
              type="button"
              className={`font-display inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/35 disabled:cursor-not-allowed disabled:opacity-50 ${
                i === part
                  ? "border-4 border-white bg-ink text-white shadow-[var(--shadow-sticker)]"
                  : i < part
                    ? "border-4 border-white bg-sky text-ink shadow-[var(--shadow-sticker)]"
                    : "border-2 border-dashed border-field/70 text-muted hover:border-ink hover:text-ink"
              }`}
              aria-current={i === part ? "step" : undefined}
              disabled={i > 1 && !hasSkills}
              onClick={() => setPart(i)}
            >
              {i < part ? <CheckIcon label="ผ่านแล้ว" /> : <span className="tabular-nums">{i + 1}</span>}
              {p}
            </button>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-1.5 rounded-3xl bg-backing px-5 py-4 text-[15px] leading-relaxed">
        <p>{guide.what}</p>
        {guide.example && <p className="text-muted">ตัวอย่าง: {guide.example}</p>}
        {guide.skip && <p className="text-muted">ไม่มีหรือไม่อยากกรอก กด “ถัดไป” ได้เลย</p>}
      </div>

      {part === 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ชื่อ-นามสกุล">
            <input className={inputClass} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
          </Field>
          <Field label="เบอร์โทร">
            <input className={inputClass} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
          </Field>
          <Field label="อีเมล">
            <input type="email" className={inputClass} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
          </Field>
          <Field label="การศึกษา">
            <input
              className={inputClass}
              value={contact.education}
              placeholder="เช่น ปริญญาตรี คณะเทคโนโลยีสื่อสารมวลชน ชั้นปีที่ 3"
              onChange={(e) => setContact({ ...contact, education: e.target.value })}
            />
          </Field>
        </div>
      )}

      {part === 1 && (
        <div className="flex flex-col gap-5">
          <SkillPicker
            label="ค้นหาทักษะจากรายการมาตรฐาน"
            exclude={content.selected_skills}
            onAdd={(s) => set("selected_skills", [...content.selected_skills, s])}
          />
          {content.selected_skills.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="font-display text-[16px] font-medium" aria-live="polite">
                แปะแล้ว <span className="tabular-nums">{content.selected_skills.length}</span> ทักษะ
                {content.selected_skills.length >= 3 ? " เยี่ยมเลย ใส่เพิ่มได้อีกเรื่อย ๆ" : ""}
              </p>
              <div className="flex flex-wrap gap-3" aria-label="ทักษะที่เลือกแล้ว">
                {content.selected_skills.map((s) => (
                  <Sticker key={s} name={s} onRemove={() => set("selected_skills", content.selected_skills.filter((x) => x !== s))} />
                ))}
              </div>
            </div>
          )}
          <Field label="ทักษะอื่น ๆ ที่หาไม่เจอในรายการ" note="คั่นแต่ละทักษะด้วยเครื่องหมายจุลภาค ( , )">
            <textarea
              className={`${inputClass} min-h-24`}
              value={content.skills_text}
              placeholder="เช่น DaVinci Resolve, ถ่ายภาพสินค้า"
              onChange={(e) => set("skills_text", e.target.value)}
            />
          </Field>
        </div>
      )}

      {part === 2 && (
        <ListEditor
          items={content.projects}
          onChange={(v) => set("projects", v)}
          itemLabel="โครงการที่"
          addLabel="เพิ่มโครงการ"
          placeholder="ชื่อโครงการ หน้าที่ของคุณ และโปรแกรมที่ใช้"
        />
      )}
      {part === 3 && (
        <ListEditor
          items={content.experience}
          onChange={(v) => set("experience", v)}
          itemLabel="ประสบการณ์ที่"
          addLabel="เพิ่มประสบการณ์"
          placeholder="ตำแหน่ง ที่ทำงาน และงานที่ทำ"
        />
      )}
      {part === 4 && (
        <ListEditor
          items={content.certificates}
          onChange={(v) => set("certificates", v)}
          itemLabel="ใบรับรองที่"
          addLabel="เพิ่มใบรับรอง"
          placeholder="ชื่อใบรับรองหรือคอร์ส และผู้ออกใบรับรอง"
        />
      )}

      <ErrorText message={error} />
      {part === 1 && !hasSkills && <NextHint>เลือกหรือพิมพ์ทักษะอย่างน้อย 1 ทักษะเพื่อไปต่อ</NextHint>}
      <div className="flex justify-between gap-3">
        <Button variant="ghost" disabled={busy} onClick={() => (part === 0 ? onBack() : setPart(part - 1))}>
          {part === 0 ? "ย้อนกลับไปข้อมูลทั่วไป" : "ย้อนกลับ"}
        </Button>
        {part < 4 ? (
          <Button onClick={() => setPart(part + 1)} disabled={part === 1 && !hasSkills}>
            ถัดไป
          </Button>
        ) : (
          <Button onClick={submit} disabled={busy || !hasSkills}>
            {busy ? "กำลังอ่านทักษะจากเรซูเม่…" : "ส่งเรซูเม่"}
          </Button>
        )}
      </div>
    </StepCard>
  );
}
