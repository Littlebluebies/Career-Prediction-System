"use client";

import { useState } from "react";

import type { CareerFamily, CareerResult, SuggestedSkill } from "@/types/flow";

import { CheckIcon, ChevronIcon, PlusIcon } from "@/components/icons";

import { Button, CATEGORY_TH, ErrorText, EvidenceBadge, Field, inputClass, LevelMark, NextHint, SkillPicker, StepCard, Sticker, stickerLook } from "./ui";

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
    <StepCard
      title="นี่คือสติกเกอร์ทักษะของคุณ"
      hint="ยืนยันทักษะ: ระบบเสนอทักษะจากรายการที่คุณเลือกและข้อความในเรซูเม่ เอาเครื่องหมายออกถ้าไม่ใช่ทักษะของคุณ หรือเพิ่มทักษะที่ระบบยังไม่พบ"
    >
      <dl className="grid gap-x-4 gap-y-2 rounded-3xl bg-backing px-5 py-4 text-[15px] sm:grid-cols-[auto_1fr]">
        {(
          [
            [1, "ระบุไว้ในรายการทักษะ ยังไม่พบในโครงการหรือประสบการณ์"],
            [2, "พบในโครงการที่คุณเขียน"],
            [3, "พบในงานหรือการฝึกงานที่คุณเขียน"],
          ] as const
        ).map(([level, text]) => (
          <div key={level} className="contents">
            <dt>
              <LevelMark level={level} />
            </dt>
            <dd className="text-muted">{text}</dd>
          </div>
        ))}
      </dl>
      {(["HARD", "SOFT"] as const).map((type) => {
        const group = suggested.filter((s) => s.type === type);
        if (group.length === 0) return null;
        return (
          <fieldset key={type} className="flex flex-col gap-1">
            <legend className="font-display mb-2 text-[19px] font-semibold">
              {typeLabel[type]} <span className="font-sans text-[15px] font-normal text-muted">{group.length} ทักษะ</span>
            </legend>
            <div className="flex flex-col divide-y-2 divide-dashed divide-line">
              {group.map((s, i) => {
                const on = kept.includes(s.skill_name);
                return (
                  <label key={s.skill_name} className="flex cursor-pointer items-start gap-4 py-4">
                    <input
                      type="checkbox"
                      className="mt-2.5 size-5 shrink-0"
                      checked={on}
                      onChange={(e) => setKept(e.target.checked ? [...kept, s.skill_name] : kept.filter((x) => x !== s.skill_name))}
                    />
                    <span className="flex min-w-0 flex-1 flex-col items-start gap-2">
                      <Sticker
                        name={s.skill_name}
                        delay={i * 60}
                        className={`transition-[opacity,filter] duration-300 ${on ? "" : "opacity-40 grayscale"}`}
                      />
                      <span className="text-sm text-muted">
                        {CATEGORY_TH[s.category] ?? s.category} · {s.source === "SELECTED" ? "คุณเลือกเอง" : "พบในเรซูเม่"}
                      </span>
                      <EvidenceBadge level={s.evidence_level} hasCertificate={s.has_certificate} evidence={s.evidence} />
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {suggested.length === 0 && <p className="text-[15px] text-muted">ระบบยังไม่พบทักษะในเรซูเม่ เพิ่มทักษะของคุณด้านล่าง</p>}
      <SkillPicker label="เพิ่มทักษะที่ระบบยังไม่พบ" exclude={all} onAdd={(s) => setAdded([...added, s])} />
      {added.length > 0 && (
        <div className="flex flex-wrap gap-3" aria-label="ทักษะที่เพิ่มเอง">
          {added.map((s) => (
            <Sticker key={s} name={s} onRemove={() => setAdded(added.filter((x) => x !== s))} />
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
          {busy ? "กำลังจับคู่กับ 15 กลุ่มอาชีพ…" : `ยืนยัน ${all.length} ทักษะ และดูผล`}
        </Button>
      </div>
    </StepCard>
  );
}

const percent = (score: number) => `${Math.round(score * 100)}%`;
const matchedOf = (r: CareerResult) => r.skills.filter((s) => s.status === "IDENTIFIED");
const RANK_TONE = { 2: "bg-sky", 3: "bg-grape" } as Record<number, string>;

/** Matched skills as small stickers, each carrying its evidence level. */
function MatchedStickers({ result }: { result: CareerResult }) {
  const skills = matchedOf(result);
  if (skills.length === 0) return <p className="text-[15px] opacity-80">ยังไม่มีทักษะที่ระบุตรงกับทักษะหลักของกลุ่มนี้</p>;
  return (
    <ul className="flex flex-wrap gap-2.5">
      {skills.map((s, i) => (
        <li key={s.skill_name}>
          <Sticker name={s.skill_name} delay={300 + i * 70} className="text-[15px]">
            {s.skill_name}
            {s.evidence_level !== null && <LevelMark level={s.evidence_level} className="text-sm" />}
          </Sticker>
        </li>
      ))}
    </ul>
  );
}

/**
 * Rank 1 is the collectible card (holo frame on ink); ranks 2–3 are round result stickers.
 * On the gap page the same list returns as a compact recap (`recap`: no skills, no shimmer).
 */
function ResultList({ results, recap = false }: { results: CareerResult[]; recap?: boolean }) {
  const [first, ...rest] = results;
  const low = (r: CareerResult) => r.score < 0.1;
  return (
    <ol className="flex flex-col gap-6">
      {first && (
        <li className={recap ? "" : "rise"}>
          <div
            className={`rounded-[30px] bg-[linear-gradient(115deg,#9cf7ff,#f9c8ff,#fff19c,#b9ffd9,#9cf7ff)] p-1.5 shadow-[0_30px_60px_-30px_rgb(29_26_51/0.7)] ${recap ? "" : "holo"}`}
          >
            <div className={`flex flex-col gap-5 rounded-[24px] bg-ink text-white ${recap ? "p-5" : "p-6 sm:p-8"}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display rounded-full border-4 border-white bg-sun px-3.5 py-0.5 text-[15px] font-semibold text-ink">อันดับ 1</span>
                <span className="text-[15px] text-white/80">ตรงกับทักษะของคุณที่สุด</span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className={`font-display leading-tight font-semibold text-balance ${recap ? "text-[22px]" : "text-[26px] sm:text-[34px]"}`}>
                  {first.family_name}
                </h3>
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className={`font-display leading-none font-semibold tabular-nums ${recap ? "text-[44px]" : "text-[72px] sm:text-[96px]"}`}>
                    {percent(first.score)}
                  </span>
                  <span className="text-[15px] text-white/80">ความสอดคล้องของทักษะ</span>
                </p>
              </div>
              {!recap && (
                <div className="flex flex-col gap-3">
                  <p className="text-[15px] font-semibold text-white/80">ทักษะของคุณที่พามาถึงกลุ่มนี้</p>
                  <MatchedStickers result={first} />
                  {low(first) && <LowNote />}
                </div>
              )}
            </div>
          </div>
        </li>
      )}
      {rest.map((r) => (
        <li key={r.family_code} className="flex gap-4 border-t-2 border-dashed border-line pt-6 sm:gap-6">
          <span
            className={`font-display grid size-20 shrink-0 place-items-center rounded-full border-4 border-white text-ink shadow-[var(--shadow-sticker)] sm:size-24 ${RANK_TONE[r.rank] ?? "bg-sun"} ${r.rank % 2 ? "rotate-3" : "-rotate-3"}`}
          >
            <span className="text-[24px] leading-none font-semibold tabular-nums sm:text-[28px]">{percent(r.score)}</span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-muted">อันดับ {r.rank} · ความสอดคล้องของทักษะ</span>
              <h3 className="font-display text-[21px] leading-tight font-semibold text-balance sm:text-[24px]">{r.family_name}</h3>
            </div>
            {!recap && (
              <>
                <MatchedStickers result={r} />
                {low(r) && <LowNote />}
              </>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function LowNote() {
  return (
    <p className="text-[15px] leading-relaxed opacity-80">
      ร้อยละยังต่ำเพราะทักษะที่เขียนไว้ตรงกับกลุ่มนี้น้อย ไม่ได้แปลว่าคุณไม่เหมาะกับกลุ่มนี้ ดูทักษะที่กลุ่มนี้ต้องการได้ในขั้นถัดไป
    </p>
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
    <StepCard title="สติกเกอร์ของคุณพาไปทางนี้" hint="กลุ่มอาชีพที่เหมาะกับทักษะของคุณ ร้อยละคือความสอดคล้องระหว่างทักษะของคุณกับทักษะที่กลุ่มอาชีพนั้นต้องการ ไม่ใช่โอกาสในการได้งาน">
      <ResultList results={results} />
      <div className="flex flex-col gap-3 rounded-3xl bg-backing p-5">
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

const typeShort = { HARD: "Hard", SOFT: "Soft" } as const;

export function GapStep({ results, onSave }: { results: CareerResult[]; onSave: (skills: string[]) => Promise<void> }) {
  const [picked, setPicked] = useState<string[]>([]);
  const { busy, error, run } = useSubmit(() => onSave(picked));
  const toggle = (s: string) => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s]);

  return (
    <StepCard
      title="ช่องว่างคือที่ของสติกเกอร์ชิ้นต่อไป"
      hint="ช่องว่างทักษะ (Skill Gap): ทักษะที่จะพาคุณไปต่อ เรียงตามความถี่ในข้อมูลของกลุ่มอาชีพ ทักษะที่ยังไม่พบในเรซูเม่ไม่ได้แปลว่าคุณไม่มี อาจมีอยู่แล้วแต่ยังไม่ได้เขียนไว้"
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
      <div className="flex flex-col divide-y-2 divide-dashed divide-line border-y-2 border-dashed border-line">
        {results.map((r) => {
          const have = matchedOf(r);
          const next = r.skills.filter((s) => s.status !== "IDENTIFIED");
          return (
            <details key={r.family_code} open={r.rank === 1} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
                <ChevronIcon className="mt-[0.4em] text-[20px] text-muted transition-transform duration-200 group-open:rotate-90" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-display text-[19px] leading-snug font-semibold sm:text-[21px]">
                    <span className="mr-2 text-muted tabular-nums">{r.rank}</span>
                    {r.family_name}
                  </span>
                  <span className="text-sm text-muted">
                    มีแล้ว {have.length} · รอเติม {next.length}
                  </span>
                </span>
              </summary>
              {next.length > 0 && (
                <fieldset className="mt-5 flex flex-col gap-3 sm:pl-8">
                  <legend className="mb-3 text-[15px] font-semibold">ช่องที่รอสติกเกอร์ชิ้นต่อไป · แตะทักษะที่อยากพัฒนา</legend>
                  <div className="flex flex-wrap gap-3">
                    {next.map((s) => {
                      const on = picked.includes(s.skill_name);
                      return (
                        <label
                          key={s.skill_name}
                          className={`font-display inline-flex cursor-pointer flex-wrap items-center gap-x-2 rounded-[22px] py-2 pr-4 pl-3 text-left text-[16px] font-medium transition-[transform,background-color,border-color] duration-200 has-focus-visible:ring-4 has-focus-visible:ring-primary/35 ${
                            on
                              ? `slap border-4 border-white text-ink shadow-[var(--shadow-sticker)] ${stickerLook(s.skill_name)}`
                              : "border-[3px] border-dashed border-field/70 bg-surface text-ink hover:-translate-y-0.5 hover:border-ink"
                          }`}
                        >
                          <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(s.skill_name)} />
                          {on ? <CheckIcon /> : <PlusIcon className="text-muted" />}
                          {s.skill_name}
                          <span className="font-sans text-sm font-normal whitespace-nowrap opacity-80 tabular-nums">
                            {typeShort[s.type]} · {percent(s.posting_share)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-sm text-muted">ตัวเลขคือความถี่: สัดส่วนที่ทักษะนั้นปรากฏในข้อมูลของกลุ่มอาชีพ</p>
                  <div className="mt-2 flex flex-col gap-1 text-[15px] leading-relaxed">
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
                <div className="mt-6 flex flex-col gap-3 sm:pl-8">
                  <p className="text-[15px] font-semibold">สติกเกอร์ที่คุณมีแล้ว</p>
                  <ul className="flex flex-wrap gap-2.5">
                    {have.map((s) => (
                      <li key={s.skill_name}>
                        <Sticker name={s.skill_name} className="text-[15px]">
                          {s.skill_name}
                          {s.evidence_level !== null && <LevelMark level={s.evidence_level} className="text-sm" />}
                          {s.has_certificate && <span className="text-sm font-semibold">· มีใบรับรอง</span>}
                        </Sticker>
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
        <div className="flex flex-col gap-3 rounded-3xl bg-backing p-5" aria-live="polite">
          <p className="font-display text-[17px] font-medium">
            สติกเกอร์ชิ้นต่อไปของคุณ <span className="tabular-nums">{picked.length}</span> ชิ้น
          </p>
          <div className="flex flex-wrap gap-3">
            {picked.map((s) => (
              <Sticker key={s} name={s} onRemove={() => toggle(s)} />
            ))}
          </div>
        </div>
      )}
      <ErrorText message={error} />
      {picked.length === 0 && <NextHint>แตะเลือกทักษะที่อยากพัฒนาอย่างน้อย 1 ทักษะ</NextHint>}
      <Button className="self-end" disabled={picked.length === 0 || busy} onClick={run}>
        บันทึกทักษะที่อยากพัฒนา
      </Button>
    </StepCard>
  );
}
