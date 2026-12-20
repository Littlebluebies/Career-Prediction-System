"use client";

import { useId, useRef, useState } from "react";

import { api } from "@/lib/api/client";
import type { EvidenceCounts, EvidenceLevel, SkillOption } from "@/types/flow";

// Small building blocks shared by the analysis steps.

export function StepCard({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6 sm:p-8">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">{title}</h2>
        {hint && <p className="text-sm leading-relaxed text-muted">{hint}</p>}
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
      ? "bg-primary text-white hover:bg-primary-dark disabled:bg-line disabled:text-muted"
      : "border border-line text-ink hover:bg-canvas";
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${look} ${props.className ?? ""}`}
    />
  );
}

export function Field({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {note && <span className="text-sm text-muted">{note}</span>}
    </label>
  );
}

export const inputClass =
  "rounded-lg border border-field bg-white px-3 py-2 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

/** Why the next button is still disabled, so a greyed-out button never looks broken. */
export function NextHint({ children }: { children: React.ReactNode }) {
  return <p className="self-end text-right text-sm text-muted">{children}</p>;
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error">
      ⚠ {message}
    </p>
  );
}

export function Chip({ children, onRemove }: { children: React.ReactNode; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary-dark">
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`ลบ ${children}`}
          className="-my-1 -mr-2 grid size-8 place-items-center rounded-full text-base text-primary hover:bg-primary/15 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          ×
        </button>
      )}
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
    <span className="inline-flex flex-wrap items-center gap-1 text-sm">
      <span
        className={`rounded-md px-2 py-0.5 ${level === 1 ? "border border-line bg-white text-muted" : "bg-success/10 text-success"}`}
      >
        ระดับ {level} · {label}
      </span>
      {hasCertificate && <span className="rounded-md bg-primary/10 px-2 py-0.5 text-primary-dark">มีใบรับรอง</span>}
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
    <div className="flex flex-col gap-1.5 text-sm">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        className={inputClass}
        value={q}
        onChange={(e) => search(e.target.value)}
        placeholder="พิมพ์อย่างน้อย 2 ตัวอักษร เช่น Premiere, ตัดต่อวิดีโอ, Figma"
        autoComplete="off"
      />
      {shown.length > 0 && (
        <ul className="max-h-72 divide-y divide-line overflow-auto rounded-lg border border-line bg-white">
          {shown.map((o) => (
            <li key={o.skill_name}>
              <button
                type="button"
                className="flex w-full flex-col gap-0.5 px-3 py-2 text-left hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
                onClick={() => {
                  onAdd(o.skill_name);
                  setQ("");
                  setOptions(null);
                }}
              >
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">{o.skill_name}</span>
                  <span className="text-muted">{CATEGORY_TH[o.category] ?? o.category}</span>
                </span>
                {o.description && <span className="line-clamp-2 text-muted">{o.description}</span>}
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
        <div key={i} className="flex flex-col gap-1.5 text-sm">
          <div className="flex items-center justify-between">
            <label htmlFor={`${base}-${i}`} className="font-medium">
              {itemLabel} {i + 1}
            </label>
            {(list.length > 1 || item) && (
              <button
                type="button"
                className="rounded px-2 py-1 text-muted hover:bg-canvas hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
