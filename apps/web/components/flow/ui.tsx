"use client";

import { useId, useRef, useState } from "react";

import { AlertIcon } from "@/components/icons";
import { api } from "@/lib/api/client";
import type { EvidenceCounts, EvidenceLevel, SkillOption } from "@/types/flow";

// Building blocks of the Skill Record world: white record sheets, hairline rules,
// pill actions, three-bar level meters (DESIGN.md).

/** One record sheet: the white page every step is written on. */
export function StepCard({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-8 rounded-[28px] bg-surface px-5 py-7 sm:px-10 sm:py-10">
      <header className="flex flex-col gap-2">
        <h2 className="text-[28px] leading-tight font-semibold tracking-tight text-balance sm:text-[32px]">{title}</h2>
        {hint && <p className="text-[17px] leading-relaxed text-muted">{hint}</p>}
      </header>
      {children}
    </section>
  );
}

export function Button({
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  const look =
    variant === "primary"
      ? "bg-primary text-white hover:bg-primary-dark disabled:bg-black/5 disabled:text-muted"
      : "bg-black/5 text-ink hover:bg-black/10 disabled:text-muted";
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-full px-6 py-2.5 text-[15px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${look} ${props.className ?? ""}`}
    />
  );
}

export function Field({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <label className="flex flex-col gap-2 text-[15px]">
      <span className="font-medium">{label}</span>
      {children}
      {note && <span className="text-sm text-muted">{note}</span>}
    </label>
  );
}

export const inputClass =
  "rounded-xl border border-field bg-white px-4 py-3 text-[17px] transition-shadow placeholder:text-muted/80 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15";

/** Why the next button is still disabled, so a greyed-out button never looks broken. */
export function NextHint({ children }: { children: React.ReactNode }) {
  return <p className="self-end text-right text-[15px] text-muted">{children}</p>;
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-error/8 px-4 py-3 text-[15px] text-error">
      <AlertIcon className="mt-0.5" /> {message}
    </p>
  );
}

export function Chip({ children, onRemove }: { children: React.ReactNode; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-black/5 py-1.5 pr-2 pl-4 text-[15px]">
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`ลบ ${children}`}
          className="-my-1 grid size-8 place-items-center rounded-full text-base text-muted hover:bg-black/10 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          ×
        </button>
      )}
    </span>
  );
}

/** Three bars, the first `level` of them filled: the record's evidence mark. */
export function LevelBars({ level }: { level: EvidenceLevel }) {
  return (
    <span className="inline-flex items-end gap-[3px]" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span key={n} className={`w-[5px] rounded-full ${n <= level ? "bg-ink" : "bg-line"}`} style={{ height: 6 + n * 4 }} />
      ))}
    </span>
  );
}

/**
 * Where the resume shows a skill (ADR 0016). Level 1 never reads as "low" or
 * "missing": no project or work evidence was found in the resume yet.
 */
export function EvidenceBadge({
  level,
  hasCertificate,
  evidence,
}: {
  level: EvidenceLevel | null;
  hasCertificate: boolean;
  evidence?: EvidenceCounts | null;
}) {
  if (level === null) return null;
  const count = (n: number | undefined) => (n ? ` ${n} รายการ` : "");
  const label =
    level === 3
      ? `ใช้ในการทำงาน/ฝึกงาน${count(evidence?.experience)}`
      : level === 2
        ? `ใช้ในโครงการ${count(evidence?.projects)}`
        : "ระบุไว้ในทักษะ (ยังไม่พบหลักฐานการใช้งานในเรซูเม่)";
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
      <span>
        <span className="mr-2 inline-block align-[-1px]">
          <LevelBars level={level} />
        </span>
        <span className="font-semibold text-ink tabular-nums">ระดับ {level}</span> · {label}
      </span>
      {hasCertificate && <span className="rounded-full border border-line px-2 py-0.5 text-ink">มีใบรับรอง</span>}
    </span>
  );
}

/** Thai names of the skill categories (skill.category). */
export const CATEGORY_TH: Record<string, string> = {
  SOFTWARE_TOOL: "โปรแกรม/เครื่องมือ",
  DESIGN: "ออกแบบ",
  CREATIVE: "งานสร้างสรรค์",
  TECHNICAL: "เทคนิค",
  COMMUNICATION: "การสื่อสาร",
  BUSINESS: "ธุรกิจ",
  OTHER: "อื่น ๆ",
};

/** Search the standard skill list (name, alias or Thai wording) and add the picked skill. */
export function SkillPicker({ label, onAdd, exclude }: { label: string; onAdd: (skill: string) => void; exclude: string[] }) {
  const id = useId();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [q, setQ] = useState("");
  const [options, setOptions] = useState<SkillOption[] | null>(null); // null = not searched yet

  function search(value: string) {
    setQ(value);
    clearTimeout(timer.current);
    if (value.trim().length < 2) return setOptions(null);
    // ponytail: wait for a pause in typing instead of one request per key
    timer.current = setTimeout(() => api.searchSkills(value.trim()).then(setOptions, () => setOptions([])), 250);
  }

  const shown = options?.filter((o) => !exclude.includes(o.skill_name)) ?? [];
  return (
    <div className="flex flex-col gap-2 text-[15px]">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        className={inputClass}
        value={q}
        onChange={(e) => search(e.target.value)}
        placeholder="พิมพ์ 2 ตัวอักษรขึ้นไป เช่น Premiere"
        autoComplete="off"
      />
      {shown.length > 0 && (
        <ul className="max-h-80 divide-y divide-line overflow-auto rounded-2xl border border-line bg-white">
          {shown.map((o) => (
            <li key={o.skill_name}>
              <button
                type="button"
                className="flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
                onClick={() => {
                  onAdd(o.skill_name);
                  setQ("");
                  setOptions(null);
                }}
              >
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[17px] font-medium">{o.skill_name}</span>
                  <span className="text-sm text-muted">{CATEGORY_TH[o.category] ?? o.category}</span>
                </span>
                {o.description && <span className="line-clamp-2 text-sm text-muted">{o.description}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {options && shown.length === 0 && (
        <p className="text-muted">ไม่พบ “{q.trim()}” ในรายการ พิมพ์ไว้ในช่อง “ทักษะอื่น ๆ” แทนได้</p>
      )}
    </div>
  );
}

/** Editable list of short texts (projects, experience, certificates); always shows one box. */
export function ListEditor({
  items,
  onChange,
  placeholder,
  itemLabel,
  addLabel,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  itemLabel: string;
  addLabel: string;
}) {
  const base = useId();
  const list = items.length > 0 ? items : [""]; // empty boxes are dropped when the resume is sent
  return (
    <div className="flex flex-col gap-4">
      {list.map((item, i) => (
        <div key={i} className="flex flex-col gap-2 text-[15px]">
          <div className="flex items-center justify-between">
            <label htmlFor={`${base}-${i}`} className="font-medium">
              {itemLabel} {i + 1}
            </label>
            {(list.length > 1 || item) && (
              <button
                type="button"
                className="rounded-full px-3 py-1 text-muted hover:bg-black/5 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                onClick={() => onChange(list.filter((_, j) => j !== i))}
              >
                ลบ<span className="sr-only"> {itemLabel} {i + 1}</span>
              </button>
            )}
          </div>
          <textarea
            id={`${base}-${i}`}
            className={`${inputClass} min-h-24`}
            value={item}
            placeholder={placeholder}
            onChange={(e) => onChange(list.map((x, j) => (j === i ? e.target.value : x)))}
          />
        </div>
      ))}
      {list.length < 20 && (
        <Button variant="ghost" className="self-start" onClick={() => onChange([...list, ""])}>
          + {addLabel}
        </Button>
      )}
    </div>
  );
}
