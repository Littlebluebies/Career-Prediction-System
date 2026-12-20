"use client";

import { useState } from "react";

import type { CareerFamily, CareerResult, SuggestedSkill } from "@/types/flow";

import { CheckIcon, ChevronIcon, OpenIcon, Seal } from "@/components/icons";

import { Button, CATEGORY_TH, Chip, ErrorText, EvidenceBadge, Field, inputClass, LevelBars, NextHint, SkillPicker, StepCard } from "./ui";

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

export function ConfirmStep({
  suggested,
  onBack,
  onConfirm,
}: {
  suggested: SuggestedSkill[];
  onBack: () => void;
  onConfirm: (skills: string[]) => Promise<void>;
}) {
  const [kept, setKept] = useState<string[]>(suggested.map((s) => s.skill_name));
  const [added, setAdded] = useState<string[]>([]);
  const all = [...kept, ...added];
  const { busy, error, run } = useSubmit(() => onConfirm(all));

  return (
    <StepCard title="ยืนยันทักษะของคุณ" hint="ระบบเสนอทักษะจากรายการที่คุณเลือกและข้อความในเรซูเม่ เอาเครื่องหมายออกถ้าไม่ใช่ทักษะของคุณ หรือเพิ่มทักษะที่ระบบยังไม่พบ">
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 rounded-2xl bg-canvas px-5 py-4 text-[15px]">
        {(
          [
            [1, "ระบุไว้ในรายการทักษะ ยังไม่พบในโครงการหรือประสบการณ์"],
            [2, "พบในโครงการที่คุณเขียน"],
            [3, "พบในงานหรือการฝึกงานที่คุณเขียน"],
          ] as const
        ).map(([level, text]) => (
          <div key={level} className="contents">
            <dt className="flex items-center gap-2 font-semibold tabular-nums">
              <LevelBars level={level} /> ระดับ {level}
            </dt>
            <dd className="text-muted">{text}</dd>
          </div>
        ))}
      </dl>
      {(["HARD", "SOFT"] as const).map((type) => {
        const group = suggested.filter((s) => s.type === type);
        if (group.length === 0) return null;
        return (
          <fieldset key={type} className="flex flex-col">
            <legend className="mb-2 text-sm font-semibold tracking-wide text-muted uppercase">{typeLabel[type]}</legend>
            <div className="divide-y divide-line border-y border-line">
              {group.map((s, i) => (
                <label
                  key={s.skill_name}
                  className="post-in flex cursor-pointer items-start gap-4 py-4 transition-colors hover:bg-canvas/60 sm:px-2"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <input
                    type="checkbox"
                    className="mt-1 size-5 shrink-0"
                    checked={kept.includes(s.skill_name)}
                    onChange={(e) => setKept(e.target.checked ? [...kept, s.skill_name] : kept.filter((x) => x !== s.skill_name))}
                  />
                  <span className="flex flex-1 flex-col gap-1.5">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <span className="text-[17px] font-semibold">{s.skill_name}</span>
                      <span className="text-sm text-muted">
                        {CATEGORY_TH[s.category] ?? s.category} · {s.source === "SELECTED" ? "คุณเลือกเอง" : "พบในเรซูเม่"}
                      </span>
                    </span>
                    <EvidenceBadge level={s.evidence_level} hasCertificate={s.has_certificate} evidence={s.evidence} />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      {suggested.length === 0 && <p className="text-[15px] text-muted">ระบบยังไม่พบทักษะในเรซูเม่ เพิ่มทักษะของคุณด้านล่าง</p>}
      <SkillPicker label="เพิ่มทักษะที่ระบบยังไม่พบ" exclude={all} onAdd={(s) => setAdded([...added, s])} />
      {added.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="ทักษะที่เพิ่มเอง">
          {added.map((s) => (
            <Chip key={s} onRemove={() => setAdded(added.filter((x) => x !== s))}>
              {s}
            </Chip>
          ))}
        </div>
      )}
      <ErrorText message={error} />
      {all.length === 0 && <NextHint>เลือกหรือเพิ่มทักษะอย่างน้อย 1 ทักษะ</NextHint>}
      <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row">
        <Button variant="ghost" disabled={busy} onClick={onBack}>
          ย้อนกลับไปแก้เรซูเม่
        </Button>
        <Button disabled={all.length === 0 || busy} onClick={run}>
          {busy ? "กำลังวิเคราะห์…" : `ยืนยัน ${all.length} ทักษะ และดูผล`}
        </Button>
      </div>
    </StepCard>
  );
}

const percent = (score: number) => `${Math.round(score * 100)}%`;

/** A matched skill as a record line: name, then its evidence meter. */
function MatchedLine({ skill }: { skill: CareerResult["skills"][number] }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
      <span className="text-[17px]">{skill.skill_name}</span>
      {skill.evidence_level !== null && (
        <span className="flex items-center gap-2 text-sm text-muted tabular-nums">
          <LevelBars level={skill.evidence_level} /> ระดับ {skill.evidence_level}
        </span>
      )}
    </li>
  );
}

/**
 * The top-3 families as ruled record lines (result page, and again as a recap on the
 * gap page, where `recap` keeps the seal still and the lines compact).
 */
function ResultList({ results, recap = false }: { results: CareerResult[]; recap?: boolean }) {
  const matched = (r: CareerResult) => r.skills.filter((s) => s.status === "IDENTIFIED");
  const low = (r: CareerResult) => r.score < 0.1;
  return (
    <ol className="flex flex-col border-t border-ink">
      {results.map((r) => {
        const first = r.rank === 1;
        const skills = matched(r);
        return (
          <li key={r.family_code} className={`flex flex-col gap-4 border-b border-line ${first ? "py-6 sm:py-8" : "py-5"}`}>
            <div className="flex items-start gap-4 sm:gap-6">
              {first ? (
                <span className="flex w-16 shrink-0 flex-col items-center gap-1 sm:w-24">
                  <Seal draw={!recap} className="size-16 sm:size-24" />
                  <span className="text-sm font-semibold text-primary">อันดับ 1</span>
                </span>
              ) : (
                <span className="w-16 shrink-0 text-center text-[28px] leading-none font-semibold text-muted tabular-nums sm:w-24">{r.rank}</span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h3 className={`leading-tight font-semibold tracking-tight text-balance ${first ? "text-[24px] sm:text-[32px]" : "text-[19px] sm:text-[21px]"}`}>
                  {r.family_name}
                </h3>
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className={`leading-none font-semibold tracking-tight tabular-nums ${first ? "text-[48px] sm:text-[56px]" : "text-[28px]"}`}>
                    {percent(r.score)}
                  </span>
                  <span className="text-[15px] text-muted">ความสอดคล้องของทักษะ</span>
                </p>
              </div>
            </div>
            {!recap && (
              <div className="flex flex-col sm:pl-30">
                {skills.length > 0 ? (
                  <>
                    <p className="text-sm font-semibold text-muted">{first ? "ทักษะของคุณที่ทำให้ได้กลุ่มนี้" : "ทักษะที่ตรงกัน"}</p>
                    <ul className="divide-y divide-line">
                      {skills.map((s) => (
                        <MatchedLine key={s.skill_name} skill={s} />
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-[15px] text-muted">ยังไม่มีทักษะที่ระบุตรงกับทักษะหลักของกลุ่มนี้</p>
                )}
                {low(r) && (
                  <p className="mt-2 text-[15px] text-muted">
                    ร้อยละยังต่ำเพราะทักษะที่เขียนไว้ตรงกับกลุ่มนี้น้อย ไม่ได้แปลว่าคุณไม่เหมาะกับกลุ่มนี้ ดูทักษะที่กลุ่มนี้ต้องการได้ในขั้นถัดไป
                  </p>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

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
      <ResultList results={results} />
      <div className="flex flex-col gap-3 rounded-2xl bg-canvas p-5">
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
      </div>
      <ErrorText message={error} />
      {!answer && <NextHint>ตอบคำถามด้านบนเพื่อไปต่อ</NextHint>}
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
      hint="ทักษะที่จะพาคุณไปต่อ เรียงตามความถี่ในข้อมูลของกลุ่มอาชีพ ทักษะที่ยังไม่พบในเรซูเม่ไม่ได้แปลว่าคุณไม่มี อาจมีอยู่แล้วแต่ยังไม่ได้เขียนไว้"
    >
      <details className="group/recap">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-[15px] font-semibold text-primary [&::-webkit-details-marker]:hidden">
          <ChevronIcon className="transition-transform duration-200 group-open/recap:rotate-90" />
          ดูผลลัพธ์ 3 อันดับอีกครั้ง
        </summary>
        <div className="mt-4">
          <ResultList results={results} recap />
        </div>
      </details>
      <div className="flex flex-col border-t border-ink">
      {results.map((r) => {
        const have = r.skills.filter((s) => s.status === "IDENTIFIED");
        const next = r.skills.filter((s) => s.status !== "IDENTIFIED");
        return (
          <details key={r.family_code} open={r.rank === 1} className="group border-b border-line py-4">
            <summary className="flex cursor-pointer list-none items-start gap-3 py-1 [&::-webkit-details-marker]:hidden">
              <ChevronIcon className="mt-[0.45em] text-muted transition-transform duration-200 group-open:rotate-90" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                <span className="text-[19px] font-semibold">
                  <span className="mr-3 text-muted tabular-nums">{r.rank}</span>
                  {r.family_name}
                </span>
                <span className="text-sm text-muted sm:ml-auto">
                  มีแล้ว {have.length} · ยังไม่พบ {next.length}
                </span>
              </span>
            </summary>
            {next.length > 0 && (
              <fieldset className="mt-3 flex flex-col sm:pl-8">
                <legend className="mb-2 text-sm font-semibold text-muted">ยังไม่พบในเรซูเม่ · ติ๊กทักษะที่อยากพัฒนา</legend>
                <ul className="divide-y divide-line border-y border-line">
                  {next.map((s) => (
                    <li key={s.skill_name}>
                      <label className="flex cursor-pointer items-start gap-4 py-3 hover:bg-canvas/60 sm:items-center sm:px-2">
                        <input type="checkbox" className="mt-1 size-5 shrink-0 sm:mt-0" checked={picked.includes(s.skill_name)} onChange={() => toggle(s.skill_name)} />
                        <span className="flex flex-1 flex-col gap-1">
                          <span className="text-[17px]">
                            <OpenIcon className="mr-2 text-warning" />
                            {s.skill_name}
                          </span>
                          <span className="text-sm text-muted">
                            {typeLabel[s.type]} · ความถี่ <span className="tabular-nums">{percent(s.posting_share)}</span>
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-muted">ความถี่คือสัดส่วนที่ทักษะนั้นปรากฏในข้อมูลของกลุ่มอาชีพ</p>
                <div className="mt-4 flex flex-col gap-1 text-[15px] leading-relaxed">
                  <p>
                    <span className="font-semibold">Hard Skill:</span> {GUIDANCE.HARD}
                  </p>
                  <p>
                    <span className="font-semibold">Soft Skill:</span> {GUIDANCE.SOFT}
                  </p>
                </div>
              </fieldset>
            )}
            {have.length > 0 && (
              <div className="mt-6 flex flex-col sm:pl-8">
                <p className="mb-2 text-sm font-semibold text-muted">คุณมีแล้ว</p>
                <ul className="divide-y divide-line border-y border-line">
                  {have.map((s) => (
                    <li key={s.skill_name} className="flex items-start gap-4 py-3 sm:px-2">
                      <CheckIcon className="mt-1 text-ink" />
                      <span className="flex flex-1 flex-col gap-1">
                        <span className="text-[17px]">{s.skill_name}</span>
                        <EvidenceBadge level={s.evidence_level} hasCertificate={s.has_certificate} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </details>
        );
      })}
      </div>
      {picked.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[15px] font-semibold">ทักษะที่คุณอยากพัฒนา ({picked.length})</p>
          <div className="flex flex-wrap gap-2">
            {picked.map((s) => (
              <Chip key={s} onRemove={() => toggle(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <ErrorText message={error} />
      {picked.length === 0 && <NextHint>ติ๊กเลือกทักษะที่อยากพัฒนาอย่างน้อย 1 ทักษะ</NextHint>}
      <Button className="self-end" disabled={picked.length === 0 || busy} onClick={run}>
        บันทึกทักษะที่อยากพัฒนา
      </Button>
    </StepCard>
  );
}
