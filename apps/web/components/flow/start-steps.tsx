"use client";

import { useState } from "react";

import { FAMILY_INFO } from "@/lib/career-families";
import type { CareerFamily, Major } from "@/types/flow";

import { Button, ErrorText, Field, inputClass, NextHint, StepCard } from "./ui";

// Step 0: consent + major (creates the session). Step 1: questionnaire parts 1-2.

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
    <StepCard title="ความยินยอมในการเข้าร่วมการวิจัย" hint="อ่านก่อนเริ่มใช้งาน ใช้เวลาประมาณ 15–20 นาที">
      <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed">
        <li>ระบบไม่ต้องสมัครสมาชิก และไม่เก็บชื่อ เบอร์โทร หรืออีเมลของคุณ ข้อมูลติดต่อใช้แค่ตอนพิมพ์เรซูเม่ในเครื่องของคุณ</li>
        <li>ระบบเก็บทักษะ โครงการ ประสบการณ์ ผลลัพธ์ และคำตอบแบบสอบถาม โดยใช้รหัสแทนตัวตน เพื่อใช้ในงานวิจัยเท่านั้น</li>
        <li>ผลลัพธ์เป็นคำแนะนำจากการวิเคราะห์ทักษะ ไม่ใช่การรับประกันว่าจะได้งาน</li>
        <li>คุณหยุดใช้งานได้ทุกเมื่อโดยไม่มีผลใด ๆ</li>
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
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 size-4" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>ฉันอ่านและยินยอมให้ใช้ข้อมูลข้างต้นในการวิจัย</span>
      </label>
      <ErrorText message={error} />
      {missing && <NextHint>{missing} ก่อนเริ่มใช้งาน</NextHint>}
      <Button className="self-end" disabled={!agree || !majorId || busy} onClick={start}>
        {busy ? "กำลังเริ่ม…" : "เริ่มใช้งาน"}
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
    <StepCard title="ข้อมูลทั่วไป" hint="ตอบก่อนดูผล ระบบใช้กลุ่มอาชีพเป้าหมายเพื่อประเมินความแม่นยำเท่านั้น ไม่ได้ใช้ทำนาย">
      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-2 font-medium">เพศ</legend>
        <div className="flex flex-wrap gap-4">
          {GENDERS.map(([value, label]) => (
            <label key={value} className="flex items-center gap-2">
              <input type="radio" name="gender" value={value} checked={gender === value} onChange={() => setGender(value)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-2 font-medium">กลุ่มอาชีพที่คุณอยากทำ (เลือก 1–3 กลุ่ม, เลือกแล้ว {targets.length}/3)</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {families.map((f) => {
            const info = FAMILY_INFO[f.family_code];
            return (
              <label
                key={f.family_code}
                className="flex items-start gap-3 rounded-lg border border-line px-3 py-2.5 has-checked:border-primary has-checked:bg-primary/5 has-disabled:opacity-60"
              >
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0"
                  checked={targets.includes(f.family_code)}
                  disabled={!targets.includes(f.family_code) && targets.length >= 3}
                  onChange={() => toggle(f.family_code)}
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-semibold">{f.family_name}</span>
                  {info && (
                    <>
                      <span className="leading-relaxed text-ink">{info.what}</span>
                      <span className="text-muted">เช่น {info.examples}</span>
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
