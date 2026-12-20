"use client";

import { useState } from "react";

import { CheckIcon } from "@/components/icons";
import { FAMILY_INFO } from "@/lib/career-families";
import type { CareerFamily, Major } from "@/types/flow";

import { Button, ErrorText, Field, inputClass, NextHint, StepCard } from "./ui";

// Step 0: consent + major (creates the session). Step 1: questionnaire parts 1-2.

const CONSENT = [
  "ระบบไม่ต้องสมัครสมาชิก และไม่เก็บชื่อ เบอร์โทร หรืออีเมลของคุณ ข้อมูลติดต่อใช้แค่ตอนพิมพ์เรซูเม่ในเครื่องของคุณ",
  "ระบบเก็บทักษะ โครงการ ประสบการณ์ ผลลัพธ์ และคำตอบแบบสอบถาม โดยใช้รหัสแทนตัวตน เพื่อใช้ในงานวิจัยเท่านั้น",
  "ผลลัพธ์เป็นคำแนะนำจากการวิเคราะห์ทักษะ ไม่ใช่การรับประกันว่าจะได้งาน",
  "คุณหยุดใช้งานได้ทุกเมื่อโดยไม่มีผลใด ๆ",
];

export function ConsentStep({ majors, onStart }: { majors: Major[]; onStart: (majorId: number) => Promise<void> }) {
  const [agree, setAgree] = useState(false);
  const [majorId, setMajorId] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = [!majorId && "เลือกสาขาวิชา", !agree && "ติ๊กยินยอม"].filter(Boolean).join(" และ ");

  async function start() {
    setBusy(true);
    setError(null);
    try {
      await onStart(majorId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "เริ่มไม่สำเร็จ");
      setBusy(false);
    }
  }

  return (
    <StepCard title="ก่อนเริ่ม ขอเวลาอ่านนิดนึง" hint="ความยินยอมในการเข้าร่วมการวิจัย ใช้เวลาทั้งหมดประมาณ 15–20 นาที">
      <ul className="flex flex-col gap-3 text-[16px] leading-relaxed">
        {CONSENT.map((text) => (
          <li key={text} className="flex gap-3">
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-[3px] border-white bg-mint text-ink shadow-[var(--shadow-sticker)]">
              <CheckIcon />
            </span>
            {text}
          </li>
        ))}
      </ul>
      <Field label="สาขาวิชาของคุณ">
        <select className={inputClass} value={majorId} onChange={(e) => setMajorId(Number(e.target.value))}>
          <option value={0}>— เลือกสาขาวิชา —</option>
          {majors.map((m) => (
            <option key={m.major_id} value={m.major_id}>
              {m.major_name}
            </option>
          ))}
        </select>
      </Field>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-backing px-4 py-3.5 text-[16px] font-medium has-checked:bg-sun/50">
        <input type="checkbox" className="mt-1 size-5 shrink-0" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>ฉันอ่านและยินยอมให้ใช้ข้อมูลข้างต้นในการวิจัย</span>
      </label>
      <ErrorText message={error} />
      {missing && <NextHint>{missing} ก่อนเริ่มใช้งาน</NextHint>}
      <Button className="self-end" disabled={!agree || !majorId || busy} onClick={start}>
        {busy ? "กำลังเริ่ม…" : "เริ่มเลย"}
      </Button>
    </StepCard>
  );
}

const GENDERS = [
  ["FEMALE", "หญิง"],
  ["MALE", "ชาย"],
  ["OTHER", "อื่น ๆ"],
  ["NOT_SPECIFIED", "ไม่ระบุ"],
] as const;

export function ProfileStep({
  families,
  initial,
  onSave,
}: {
  families: CareerFamily[];
  /** answers already given, when the user comes back from the resume form */
  initial: { gender: string; targets: string[] };
  onSave: (gender: string, targets: string[]) => Promise<void>;
}) {
  const [gender, setGender] = useState(initial.gender);
  const [targets, setTargets] = useState<string[]>(initial.targets);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = [!gender && "เพศ", targets.length === 0 && "กลุ่มอาชีพอย่างน้อย 1 กลุ่ม"].filter(Boolean).join(" และ ");

  function toggle(code: string) {
    setTargets((t) => (t.includes(code) ? t.filter((c) => c !== code) : t.length < 3 ? [...t, code] : t));
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await onSave(gender, targets);
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
      setBusy(false);
    }
  }

  return (
    <StepCard title="เล่าเกี่ยวกับตัวคุณสักหน่อย" hint="ข้อมูลทั่วไป ตอบก่อนดูผล ระบบใช้กลุ่มอาชีพที่คุณอยากทำเพื่อประเมินความแม่นยำเท่านั้น ไม่ได้ใช้ทำนาย">
      <fieldset className="flex flex-col gap-2 text-[15px]">
        <legend className="mb-3 font-semibold">เพศ</legend>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map(([value, label]) => (
            <label
              key={value}
              className="font-display cursor-pointer rounded-full border-2 border-dashed border-field/70 px-5 py-2 font-medium transition-[background-color,border-color] hover:border-ink has-checked:border-solid has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-4 has-focus-visible:ring-primary/35"
            >
              <input type="radio" name="gender" className="sr-only" value={value} checked={gender === value} onChange={() => setGender(value)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2 text-[15px]">
        <legend className="mb-3 font-semibold">
          กลุ่มอาชีพที่คุณอยากทำ <span className="font-normal text-muted">เลือก 1–3 กลุ่ม · เลือกแล้ว <span className="tabular-nums">{targets.length}/3</span></span>
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {families.map((f) => {
            const info = FAMILY_INFO[f.family_code];
            return (
              <label
                key={f.family_code}
                className="flex cursor-pointer items-start gap-3 rounded-3xl border-2 border-line p-4 transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-field has-checked:border-ink has-checked:bg-sun/45 has-disabled:cursor-not-allowed has-disabled:opacity-50 has-disabled:hover:translate-y-0"
              >
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0"
                  checked={targets.includes(f.family_code)}
                  disabled={!targets.includes(f.family_code) && targets.length >= 3}
                  onChange={() => toggle(f.family_code)}
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-display text-[17px] font-semibold">{f.family_name}</span>
                  {info && (
                    <>
                      <span className="leading-relaxed">{info.what}</span>
                      <span className="text-sm text-muted">เช่น {info.examples}</span>
                    </>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <ErrorText message={error} />
      {missing && <NextHint>เลือก{missing} เพื่อไปต่อ</NextHint>}
      <Button className="self-end" disabled={!gender || targets.length === 0 || busy} onClick={save}>
        ถัดไป: กรอกเรซูเม่
      </Button>
    </StepCard>
  );
}
