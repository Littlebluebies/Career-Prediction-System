"use client";

import { useState } from "react";

import type { ResumeContent } from "@/types/flow";

import { Button, Chip, ErrorText, Field, inputClass, ListEditor, SkillPicker, StepCard } from "./ui";

// Step 2 = task 1: the 5-step resume form (RESUME_ONLY_DESIGN §3).
// Contact details stay in the browser for the printed resume and are never sent.

export interface Contact {
  name: string;
  phone: string;
  email: string;
  education: string;
}

const PARTS = ["ข้อมูลส่วนตัวและการศึกษา", "ทักษะ", "โครงการ", "ประสบการณ์และฝึกงาน", "ใบรับรอง"];

export function ResumeForm({
  contact,
  setContact,
  content,
  setContent,
  onSubmit,
}: {
  contact: Contact;
  setContact: (c: Contact) => void;
  content: ResumeContent;
  setContent: (c: ResumeContent) => void;
  onSubmit: () => Promise<void>;
}) {
  const [part, setPart] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof ResumeContent>(key: K, value: ResumeContent[K]) => setContent({ ...content, [key]: value });
  const hasSkills = content.selected_skills.length > 0 || content.skills_text.trim().length > 0;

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
      <ol className="flex gap-1" aria-label="ความคืบหน้า">
        {PARTS.map((p, i) => (
          <li key={p} className={`h-1.5 flex-1 rounded-full ${i <= part ? "bg-primary" : "bg-line"}`} aria-current={i === part ? "step" : undefined}>
            <span className="sr-only">{p}</span>
          </li>
        ))}
      </ol>

      {part === 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <p className="rounded-lg bg-canvas px-3 py-2 text-xs text-muted sm:col-span-2">
            ข้อมูลในขั้นนี้อยู่ในเครื่องของคุณเท่านั้น ใช้ตอนพิมพ์เรซูเม่เป็น PDF ไม่ถูกส่งไปที่ระบบ
          </p>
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
          <Field label="เลือกทักษะจากรายการมาตรฐาน">
            <SkillPicker exclude={content.selected_skills} onAdd={(s) => set("selected_skills", [...content.selected_skills, s])} />
          </Field>
          {content.selected_skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {content.selected_skills.map((s) => (
                <Chip key={s} onRemove={() => set("selected_skills", content.selected_skills.filter((x) => x !== s))}>
                  {s}
                </Chip>
              ))}
            </div>
          )}
          <Field label="ทักษะอื่น ๆ ที่หาไม่เจอในรายการ" note="เขียนชื่อโปรแกรมหรือทักษะ คั่นด้วยเครื่องหมายจุลภาค">
            <textarea
              className={`${inputClass} min-h-24`}
              value={content.skills_text}
              placeholder="เช่น Premiere Pro, ตัดต่อวิดีโอ, ทำงานเป็นทีม"
              onChange={(e) => set("skills_text", e.target.value)}
            />
          </Field>
        </div>
      )}

      {part === 2 && (
        <ListEditor
          items={content.projects}
          onChange={(v) => set("projects", v)}
          addLabel="เพิ่มโครงการ"
          placeholder="ชื่อโครงการ หน้าที่ของคุณ และเครื่องมือที่ใช้ เช่น ตัดต่อหนังสั้นด้วย Premiere Pro และทำ Motion Graphic"
        />
      )}
      {part === 3 && (
        <ListEditor
          items={content.experience}
          onChange={(v) => set("experience", v)}
          addLabel="เพิ่มประสบการณ์"
          placeholder="ตำแหน่ง ที่ทำงาน และงานที่ทำ เช่น ฝึกงานฝ่ายกราฟิก ออกแบบโพสต์โซเชียลมีเดีย"
        />
      )}
      {part === 4 && (
        <ListEditor
          items={content.certificates}
          onChange={(v) => set("certificates", v)}
          addLabel="เพิ่มใบรับรอง"
          placeholder="ชื่อใบรับรองหรือคอร์ส เช่น Google Digital Marketing"
        />
      )}

      <ErrorText message={error} />
      <div className="flex justify-between gap-3">
        <Button variant="ghost" disabled={part === 0 || busy} onClick={() => setPart(part - 1)}>
          ย้อนกลับ
        </Button>
        {part < 4 ? (
          <Button onClick={() => setPart(part + 1)} disabled={part === 1 && !hasSkills}>
            ถัดไป
          </Button>
        ) : (
          <Button onClick={submit} disabled={busy}>
            {busy ? "กำลังวิเคราะห์ทักษะ…" : "ส่งเรซูเม่"}
          </Button>
        )}
      </div>
    </StepCard>
  );
}
