"use client";

import { useState } from "react";

import type { CareerFamily, CareerResult, SuggestedSkill } from "@/types/flow";

import { Button, Chip, ErrorText, EvidenceBadge, Field, inputClass, SkillPicker, StepCard } from "./ui";

// Step 3 = task 2 (confirm skills), step 4 = task 3 (read the result),
// step 5 = task 4 (Skill Gap: pick a skill to develop).

function useSubmit(fn: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ไม่สำเร็จ");
      setBusy(false);
    }
  }
  return { busy, error, run };
}

const typeLabel = { HARD: "Hard Skill", SOFT: "Soft Skill" } as const;

export function ConfirmStep({ suggested, onConfirm }: { suggested: SuggestedSkill[]; onConfirm: (skills: string[]) => Promise<void> }) {
  const [kept, setKept] = useState<string[]>(suggested.map((s) => s.skill_name));
  const [added, setAdded] = useState<string[]>([]);
  const all = [...kept, ...added];
  const { busy, error, run } = useSubmit(() => onConfirm(all));

  return (
    <StepCard title="ยืนยันทักษะของคุณ" hint="ระบบเสนอทักษะจากรายการที่คุณเลือกและข้อความในเรซูเม่ เอาเครื่องหมายออกถ้าไม่ใช่ หรือเพิ่มทักษะที่ขาดไป ระดับบอกว่าพบทักษะในส่วนไหนของเรซูเม่ (1 รายการทักษะ · 2 โครงการ · 3 การทำงาน/ฝึกงาน)">
      {(["HARD", "SOFT"] as const).map((type) => {
        const group = suggested.filter((s) => s.type === type);
        if (group.length === 0) return null;
        return (
          <fieldset key={type} className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">{typeLabel[type]}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {group.map((s) => (
                <label key={s.skill_name} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5">
                  <input
                    type="checkbox"
                    checked={kept.includes(s.skill_name)}
                    onChange={(e) => setKept(e.target.checked ? [...kept, s.skill_name] : kept.filter((x) => x !== s.skill_name))}
                  />
                  <span className="flex flex-1 flex-col gap-1">
                    {s.skill_name}
                    <EvidenceBadge level={s.evidence_level} hasCertificate={s.has_certificate} evidence={s.evidence} />
                  </span>
                  <span className="text-xs text-muted">{s.source === "SELECTED" ? "เลือกเอง" : "พบในเรซูเม่"}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      {suggested.length === 0 && <p className="text-sm text-muted">ระบบยังไม่พบทักษะในเรซูเม่ เพิ่มทักษะของคุณด้านล่าง</p>}
      <Field label="เพิ่มทักษะ">
        <SkillPicker exclude={all} onAdd={(s) => setAdded([...added, s])} />
      </Field>
      {added.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {added.map((s) => (
            <Chip key={s} onRemove={() => setAdded(added.filter((x) => x !== s))}>
              {s}
            </Chip>
          ))}
        </div>
      )}
      <ErrorText message={error} />
      <Button className="self-end" disabled={all.length === 0 || busy} onClick={run}>
        {busy ? "กำลังวิเคราะห์…" : `ยืนยัน ${all.length} ทักษะ และดูผล`}
      </Button>
    </StepCard>
  );
}

const percent = (score: number) => `${Math.round(score * 100)}%`;

export function ResultStep({
  results,
  families,
  onAnswer,
}: {
  results: CareerResult[];
  families: CareerFamily[];
  onAnswer: (correct: boolean) => Promise<void>;
}) {
  const [answer, setAnswer] = useState("");
  const { busy, error, run } = useSubmit(() => onAnswer(answer === results[0]?.family_code));

  return (
    <StepCard title="กลุ่มอาชีพที่เหมาะกับทักษะของคุณ" hint="ร้อยละคือความสอดคล้องระหว่างทักษะของคุณกับทักษะที่กลุ่มอาชีพนั้นต้องการ ไม่ใช่โอกาสในการได้งาน">
      <ol className="flex flex-col gap-4">
        {results.map((r) => {
          const matched = r.skills.filter((s) => s.status === "IDENTIFIED");
          return (
            <li key={r.family_code} className="flex flex-col gap-3 rounded-xl border border-line p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-lg font-semibold">
                  <span className="mr-2 text-muted">อันดับ {r.rank}</span>
                  {r.family_name}
                </h3>
                <span className="text-2xl font-semibold text-primary">{percent(r.score)}</span>
              </div>
              <div className="h-2 rounded-full bg-line" aria-hidden>
                <div className="h-2 rounded-full bg-primary" style={{ width: percent(Math.min(r.score, 1)) }} />
              </div>
              <p className="text-sm text-muted">
                {matched.length > 0
                  ? `ทักษะของคุณที่ตรงกับกลุ่มนี้: ${matched.map((s) => s.skill_name).join(", ")}`
                  : "ยังไม่มีทักษะที่ระบุตรงกับทักษะหลักของกลุ่มนี้"}
              </p>
            </li>
          );
        })}
      </ol>
      <Field label="คำถาม: จากผลข้างต้น กลุ่มอาชีพอันดับ 1 ของคุณคืออะไร">
        <select className={inputClass} value={answer} onChange={(e) => setAnswer(e.target.value)}>
          <option value="">— เลือกคำตอบ —</option>
          {families.map((f) => (
            <option key={f.family_code} value={f.family_code}>
              {f.family_name}
            </option>
          ))}
        </select>
      </Field>
      <ErrorText message={error} />
      <Button className="self-end" disabled={!answer || busy} onClick={run}>
        ถัดไป: ดูช่องว่างทักษะ
      </Button>
    </StepCard>
  );
}

const GUIDANCE = {
  HARD: "ฝึกผ่านโครงการจริง คอร์สออนไลน์ หรือเวิร์กช็อป แล้วเก็บผลงานไว้ใส่ในเรซูเม่",
  SOFT: "ฝึกผ่านกิจกรรมกลุ่ม งานอาสา หรือการฝึกงาน แล้วเขียนตัวอย่างสถานการณ์ไว้ในเรซูเม่",
} as const;

export function GapStep({ results, onSave }: { results: CareerResult[]; onSave: (skills: string[]) => Promise<void> }) {
  const [picked, setPicked] = useState<string[]>([]);
  const { busy, error, run } = useSubmit(() => onSave(picked));
  const toggle = (s: string) => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s]);

  return (
    <StepCard
      title="ช่องว่างทักษะ (Skill Gap)"
      hint="ทักษะที่กลุ่มอาชีพต้องการ เรียงตามความถี่ในข้อมูล ✓ คือทักษะที่คุณระบุแล้ว ○ คือทักษะที่ยังไม่ได้ระบุ (อาจมีอยู่แล้วแต่ไม่ได้เขียนในเรซูเม่)"
    >
      {results.map((r) => (
        <details key={r.family_code} open={r.rank === 1} className="rounded-xl border border-line p-4">
          <summary className="cursor-pointer font-medium">
            อันดับ {r.rank} · {r.family_name}
          </summary>
          {(["HARD", "SOFT"] as const).map((type) => {
            const group = r.skills.filter((s) => s.type === type);
            if (group.length === 0) return null;
            return (
              <div key={type} className="mt-4 flex flex-col gap-2">
                <h4 className="text-sm font-medium">{typeLabel[type]}</h4>
                <p className="text-xs text-muted">แนวทางพัฒนา: {GUIDANCE[type]}</p>
                <ul className="flex flex-col gap-1">
                  {group.map((s) =>
                    s.status === "IDENTIFIED" ? (
                      <li key={s.skill_name} className="flex items-center gap-2 px-1 py-1 text-sm">
                        <span aria-hidden className="text-success">✓</span>
                        {s.skill_name}
                        <span className="text-xs text-muted">(ระบุแล้ว)</span>
                        <EvidenceBadge level={s.evidence_level} hasCertificate={s.has_certificate} />
                      </li>
                    ) : (
                      <li key={s.skill_name}>
                        <label className="flex items-center gap-2 rounded-lg px-1 py-1 text-sm hover:bg-canvas">
                          <input type="checkbox" checked={picked.includes(s.skill_name)} onChange={() => toggle(s.skill_name)} />
                          <span aria-hidden className="text-warning">○</span>
                          {s.skill_name}
                          <span className="text-xs text-muted">(ยังไม่ได้ระบุ)</span>
                        </label>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            );
          })}
        </details>
      ))}
      <p className="text-sm">ติ๊กเลือกทักษะที่คุณอยากพัฒนาอย่างน้อย 1 ทักษะ (เลือกแล้ว {picked.length})</p>
      <ErrorText message={error} />
      <Button className="self-end" disabled={picked.length === 0 || busy} onClick={run}>
        บันทึกทักษะที่อยากพัฒนา
      </Button>
    </StepCard>
  );
}
