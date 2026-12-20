"use client";

import { useId, useRef, useState } from "react";

import { AlertIcon, CloseIcon, PlusIcon, Stars } from "@/components/icons";
import { api } from "@/lib/api/client";
import type { EvidenceCounts, EvidenceLevel, SkillOption } from "@/types/flow";

// Building blocks of the Sticker Sheet world (DESIGN.md): white sheets on lilac backing,
// skills as die-cut stickers, gaps as dashed slots, ink pill actions.

/** One sticker sheet: the white page every step is worked on. */
export function StepCard({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rise flex flex-col gap-8 rounded-[32px] bg-surface px-5 py-7 shadow-[var(--shadow-sheet)] sm:px-10 sm:py-10">
      <header className="flex flex-col gap-2">
        <h2 className="font-display text-[28px] leading-tight font-semibold text-balance sm:text-[34px]">{title}</h2>
        {hint && <p className="max-w-[65ch] text-[17px] leading-relaxed text-muted">{hint}</p>}
      </header>
      {children}
    </section>
  );
}

const focusRing = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/35";

export function Button({
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  const look =
    variant === "primary"
      ? "bg-ink text-white shadow-[var(--shadow-sticker)] hover:-translate-y-0.5 hover:bg-primary-dark active:translate-y-0 disabled:translate-y-0 disabled:bg-line disabled:text-muted disabled:shadow-none"
      : "bg-backing text-ink hover:bg-[#dedaff] disabled:text-muted";
  return (
    <button
      type="button"
      {...props}
      className={`font-display min-h-12 rounded-full px-7 py-2.5 text-[16px] font-medium transition-[transform,background-color,box-shadow] duration-200 ${focusRing} disabled:cursor-not-allowed ${look} ${props.className ?? ""}`}
    />
  );
}

export function Field({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <label className="flex flex-col gap-2 text-[15px]">
      <span className="font-semibold">{label}</span>
      {children}
      {note && <span className="text-sm text-muted">{note}</span>}
    </label>
  );
}

export const inputClass =
  "rounded-2xl border-2 border-field/60 bg-white px-4 py-3 text-[17px] transition-[border-color,box-shadow] placeholder:text-muted hover:border-field focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15";

/** Why the next button is still disabled, so a greyed-out button never looks broken. */
export function NextHint({ children }: { children: React.ReactNode }) {
  return <p className="self-end text-right text-[15px] text-muted">{children}</p>;
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-2xl bg-error/8 px-4 py-3 text-[15px] text-error">
      <AlertIcon className="mt-0.5" /> {message}
    </p>
  );
}

const TONES = ["bg-tomato", "bg-sun", "bg-mint", "bg-sky", "bg-grape", "bg-bubble"] as const;
const TILTS = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "rotate-0"] as const;

/** A skill always gets the same sticker colour and tilt, so it is recognisable from step to step. */
export function stickerLook(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${TONES[h % TONES.length]} ${TILTS[h % TILTS.length]}`;
}

/** A die-cut skill sticker: saturated pill, white cut edge, soft drop. */
export function Sticker({
  name,
  children,
  onRemove,
  className = "",
  delay,
}: {
  name: string;
  children?: React.ReactNode;
  onRemove?: () => void;
  className?: string;
  delay?: number;
}) {
  return (
    <span
      className={`slap font-display inline-flex items-center gap-2 rounded-full border-4 border-white py-1.5 text-[16px] font-medium text-ink shadow-[var(--shadow-sticker)] ${onRemove ? "pr-1.5 pl-4" : "px-4"} ${stickerLook(name)} ${className}`}
      style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}
    >
      {children ?? name}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`ลบ ${name}`}
          className={`grid size-8 place-items-center rounded-full bg-white/55 hover:bg-white ${focusRing}`}
        >
          <CloseIcon />
        </button>
      )}
    </span>
  );
}

/** Stars plus the level in words: never colour or shape alone. */
export function LevelMark({ level, className = "" }: { level: EvidenceLevel; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap tabular-nums ${className}`}>
      <Stars level={level} /> ระดับ {level}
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
      <LevelMark level={level} className="text-ink" />
      <span>· {label}</span>
      {hasCertificate && <span className="rounded-full bg-sun px-2.5 py-0.5 font-semibold text-ink">มีใบรับรอง</span>}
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
      <label htmlFor={id} className="font-semibold">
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
        <ul className="max-h-80 divide-y divide-line overflow-auto rounded-2xl border-2 border-line bg-white shadow-[var(--shadow-sheet)]">
          {shown.map((o) => (
            <li key={o.skill_name}>
              <button
                type="button"
                className="flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-backing focus-visible:bg-backing focus-visible:outline-none"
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
            <label htmlFor={`${base}-${i}`} className="font-semibold">
              {itemLabel} {i + 1}
            </label>
            {(list.length > 1 || item) && (
              <button
                type="button"
                className={`rounded-full px-3 py-1 text-muted hover:bg-backing hover:text-error ${focusRing}`}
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
          <PlusIcon className="mr-1.5" />
          {addLabel}
        </Button>
      )}
    </div>
  );
}
