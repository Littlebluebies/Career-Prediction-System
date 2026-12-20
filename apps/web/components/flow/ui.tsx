"use client";

import { useState } from "react";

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
        className={`rounded-full px-2 py-0.5 ${level === 1 ? "bg-canvas text-muted" : "bg-success/10 text-success"}`}
      >
        ระดับ {level} · {label}
      </span>
      {hasCertificate && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary-dark">มีใบรับรอง</span>}
    </span>
  );
}

/** Search the standard skill list (name, alias or Thai wording) and add the picked skill. */
export function SkillPicker({ onAdd, exclude }: { onAdd: (skill: string) => void; exclude: string[] }) {
  const [q, setQ] = useState("");
  const [options, setOptions] = useState<SkillOption[]>([]);

  async function search(value: string) {
    setQ(value);
    if (value.trim().length < 2) return setOptions([]);
    try {
      setOptions(await api.searchSkills(value.trim()));
    } catch {
      setOptions([]);
    }
  }

  const shown = options.filter((o) => !exclude.includes(o.skill_name));
  return (
    <div className="flex flex-col gap-2">
      <input
        className={inputClass}
        value={q}
        onChange={(e) => search(e.target.value)}
        placeholder="พิมพ์อย่างน้อย 2 ตัวอักษร เช่น Premiere, ตัดต่อวิดีโอ, Figma"
        aria-label="ค้นหาทักษะ"
      />
      {shown.length > 0 && (
        <ul className="max-h-56 overflow-auto rounded-lg border border-line bg-white">
          {shown.map((o) => (
            <li key={o.skill_name}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-canvas"
                onClick={() => {
                  onAdd(o.skill_name);
                  setQ("");
                  setOptions([]);
                }}
              >
                {o.skill_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Editable list of short texts (projects, experience, certificates). */
export function ListEditor({
  items,
  onChange,
  placeholder,
  addLabel,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  addLabel: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2">
          <textarea
            className={`${inputClass} min-h-20 flex-1`}
            value={item}
            placeholder={placeholder}
            aria-label={`${addLabel} ${i + 1}`}
            onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <Button variant="ghost" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="ลบรายการนี้">
            ลบ
          </Button>
        </div>
      ))}
      {items.length < 20 && (
        <Button variant="ghost" className="self-start" onClick={() => onChange([...items, ""])}>
          + {addLabel}
        </Button>
      )}
    </div>
  );
}
