"use client";

import { useState } from "react";

import type { ResumeContent, SurveyItem } from "@/types/flow";

import type { Contact } from "./resume-form";
import { Button, ErrorText, Field, inputClass, StepCard } from "./ui";

// Step 6: print the resume, step 7: questionnaire parts 3-4, then the end page.

const DIMENSIONS = { CONTENT: "ด้านเนื้อหา", USABILITY: "ด้านการใช้งาน", USEFULNESS: "ด้านประโยชน์" } as const;
const SCALE = ["น้อยที่สุด", "น้อย", "ปานกลาง", "มาก", "มากที่สุด"];

export function SurveyStep({
  items,
  onSubmit,
}: {
  items: SurveyItem[];
  onSubmit: (answers: { item_no: number; score: number }[], comment: string) => Promise<void>;
}) {
  const [scores, setScores] = useState<Record<number, number>>({});
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = items.every((i) => scores[i.item_no]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(items.map((i) => ({ item_no: i.item_no, score: scores[i.item_no] })), comment);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ส่งไม่สำเร็จ");
      setBusy(false);
    }
  }

  return (
    <StepCard title="แบบสอบถามความพึงพอใจ" hint="1 = น้อยที่สุด, 5 = มากที่สุด ตอบให้ครบทุกข้อ">
      {(Object.keys(DIMENSIONS) as (keyof typeof DIMENSIONS)[]).map((dim) => {
        const group = items.filter((i) => i.dimension === dim);
        if (group.length === 0) return null;
        return (
          <div key={dim} className="flex flex-col gap-4">
            <h3 className="font-medium">{DIMENSIONS[dim]}</h3>
            {group.map((item) => (
              <fieldset key={item.item_no} className="flex flex-col gap-2 border-b border-line pb-4 text-sm">
                <legend className="mb-2">
                  {item.item_no}. {item.item_text}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {SCALE.map((label, i) => (
                    <label key={label} className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 has-checked:border-primary has-checked:bg-primary/5">
                      <input
                        type="radio"
                        name={`item-${item.item_no}`}
                        checked={scores[item.item_no] === i + 1}
                        onChange={() => setScores({ ...scores, [item.item_no]: i + 1 })}
                      />
                      {i + 1} {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        );
      })}
      <Field label="ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)">
        <textarea className={`${inputClass} min-h-24`} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      <ErrorText message={error} />
      <Button className="self-end" disabled={!done || busy} onClick={submit}>
        ส่งแบบสอบถาม
      </Button>
    </StepCard>
  );
}

export function PrintStep({ onNext }: { onNext: () => void }) {
  return (
    <StepCard title="ดาวน์โหลดเรซูเม่" hint="กดพิมพ์ แล้วเลือกปลายทางเป็น “บันทึกเป็น PDF”">
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={() => window.print()}>
          พิมพ์ / บันทึกเป็น PDF
        </Button>
        <Button onClick={onNext}>ถัดไป: แบบสอบถาม</Button>
      </div>
    </StepCard>
  );
}

/** Shown only when printing (print:block); the app itself is print:hidden. */
export function PrintableResume({ contact, content, skills }: { contact: Contact; content: ResumeContent; skills: string[] }) {
  const section = (title: string, items: string[]) =>
    items.filter((x) => x.trim()).length > 0 && (
      <section className="mt-5">
        <h2 className="border-b border-black pb-1 text-base font-semibold">{title}</h2>
        <ul className="mt-2 list-disc pl-5 text-sm leading-relaxed">
          {items.filter((x) => x.trim()).map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </section>
    );
  return (
    <article className="hidden p-8 text-black print:block">
      <h1 className="text-2xl font-bold">{contact.name || "ชื่อ-นามสกุล"}</h1>
      <p className="text-sm">{[contact.phone, contact.email].filter(Boolean).join(" · ")}</p>
      {section("การศึกษา", [contact.education])}
      {skills.length > 0 && (
        <section className="mt-5">
          <h2 className="border-b border-black pb-1 text-base font-semibold">ทักษะ</h2>
          <p className="mt-2 text-sm">{skills.join(", ")}</p>
        </section>
      )}
      {section("โครงการ", content.projects)}
      {section("ประสบการณ์และฝึกงาน", content.experience)}
      {section("ใบรับรอง", content.certificates)}
    </article>
  );
}
