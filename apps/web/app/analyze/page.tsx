"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PrintableResume, PrintStep, SurveyStep } from "@/components/flow/finish-steps";
import { type Contact, ResumeForm } from "@/components/flow/resume-form";
import { ConfirmStep, GapStep, ResultStep } from "@/components/flow/result-steps";
import { ConsentStep, ProfileStep } from "@/components/flow/start-steps";
import { Button, StepCard } from "@/components/flow/ui";
import { CheckIcon } from "@/components/icons";
import { api } from "@/lib/api/client";
import type { CareerFamily, CareerResult, Major, ResumeContent, SuggestedSkill, SurveyItem } from "@/types/flow";

// The whole user flow on one page (RESUME_ONLY_DESIGN §3, UI_UX_SPEC §5 "pages may be combined").
// Each step that is one of the 4 usability tasks logs its start and finish (instrument 12.2.3).
// ponytail: state lives in memory; a page refresh starts over (sessions are short, ~20 min)
// Going back is allowed until the results are shown (profile <- resume <- confirm): the target
// families and the skills must not change after the user has seen the recommendation (Hit@3).

type Step = "consent" | "profile" | "resume" | "confirm" | "result" | "gap" | "print" | "survey" | "done";

const STEPS: { key: Step; label: string }[] = [
  { key: "profile", label: "ข้อมูลทั่วไป" },
  { key: "resume", label: "เรซูเม่" },
  { key: "confirm", label: "ยืนยันทักษะ" },
  { key: "result", label: "ผลลัพธ์" },
  { key: "gap", label: "Skill Gap" },
  { key: "survey", label: "แบบสอบถาม" },
];

const EMPTY_RESUME: ResumeContent = { skills_text: "", selected_skills: [], projects: [], experience: [], certificates: [] };

export default function AnalyzePage() {
  const [ref, setRef] = useState<{ majors: Major[]; career_families: CareerFamily[] } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("consent");
  const [session, setSession] = useState<{ id: string; code: string } | null>(null);
  const [profile, setProfile] = useState({ gender: "", targets: [] as string[] });
  const [contact, setContact] = useState<Contact>({ name: "", phone: "", email: "", education: "" });
  const [resume, setResume] = useState<ResumeContent>(EMPTY_RESUME);
  const [suggested, setSuggested] = useState<SuggestedSkill[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [results, setResults] = useState<CareerResult[]>([]);
  const [surveyItems, setSurveyItems] = useState<SurveyItem[]>([]);

  useEffect(() => {
    api.reference().then(setRef, (e: unknown) => setLoadError(e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ"));
  }, []);

  const sid = session?.id ?? "";
  const go = (next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  if (loadError) {
    return (
      <Shell>
        <StepCard title="ระบบไม่พร้อมใช้งาน" hint={loadError}>
          <p className="text-sm">ลองโหลดหน้านี้ใหม่อีกครั้ง หรือแจ้งผู้วิจัย</p>
        </StepCard>
      </Shell>
    );
  }
  if (!ref) return <Shell><p className="px-2 text-muted">กำลังโหลด…</p></Shell>;

  return (
    <>
      <Shell code={session?.code} step={step}>
        {step === "consent" && (
          <ConsentStep
            majors={ref.majors}
            onStart={async (majorId) => {
              const s = await api.createSession(majorId);
              setSession({ id: s.session_id, code: s.short_code });
              go("profile");
            }}
          />
        )}
        {step === "profile" && (
          <ProfileStep
            families={ref.career_families}
            initial={profile}
            onSave={async (gender, targets) => {
              await api.saveProfile(sid, gender, targets);
              setProfile({ gender, targets });
              await api.task(sid, 1, "start");
              go("resume");
            }}
          />
        )}
        {step === "resume" && (
          <ResumeForm
            contact={contact}
            setContact={setContact}
            content={resume}
            setContent={setResume}
            onBack={() => go("profile")}
            onSubmit={async () => {
              const clean = { ...resume, projects: resume.projects.filter((x) => x.trim()), experience: resume.experience.filter((x) => x.trim()), certificates: resume.certificates.filter((x) => x.trim()) };
              const r = await api.saveResume(sid, clean);
              setSuggested(r.suggested_skills);
              await api.task(sid, 1, "finish", true);
              await api.task(sid, 2, "start");
              go("confirm");
            }}
          />
        )}
        {step === "confirm" && (
          <ConfirmStep
            suggested={suggested}
            onBack={() => go("resume")}
            onConfirm={async (names) => {
              const r = await api.confirmSkills(sid, names);
              setSkills(names);
              setResults(r.results);
              await api.task(sid, 2, "finish", true);
              await api.task(sid, 3, "start");
              go("result");
            }}
          />
        )}
        {step === "result" && (
          <ResultStep
            results={results}
            families={ref.career_families}
            onAnswer={async (correct) => {
              await api.task(sid, 3, "finish", correct);
              await api.task(sid, 4, "start");
              go("gap");
            }}
          />
        )}
        {step === "gap" && (
          <GapStep
            results={results}
            onSave={async (picked) => {
              await api.saveGapSelection(sid, picked);
              await api.task(sid, 4, "finish", true);
              setSurveyItems(await api.surveyItems());
              go("print");
            }}
          />
        )}
        {step === "print" && <PrintStep onNext={() => go(surveyItems.length > 0 ? "survey" : "done")} />}
        {step === "survey" && (
          <SurveyStep
            items={surveyItems}
            onSubmit={async (answers, comment) => {
              await api.saveSurvey(sid, answers, comment);
              go("done");
            }}
          />
        )}
        {step === "done" && (
          <StepCard title="ขอบคุณที่ร่วมการวิจัย" hint={`รหัสอ้างอิงของคุณคือ ${session?.code}`}>
            <p className="text-sm leading-relaxed">
              {surveyItems.length === 0
                ? "แบบสอบถามยังไม่เปิดในช่วงนี้"
                : "บันทึกคำตอบเรียบร้อยแล้ว"}{" "}
              ถ้ายังไม่ได้บันทึกเรซูเม่ กดพิมพ์ได้ก่อนปิดหน้านี้
            </p>
            <Button variant="ghost" className="self-start" onClick={() => window.print()}>
              พิมพ์ / บันทึกเรซูเม่เป็น PDF
            </Button>
          </StepCard>
        )}
      </Shell>
      <PrintableResume contact={contact} content={resume} skills={skills} />
    </>
  );
}

function Shell({ children, code, step }: { children: React.ReactNode; code?: string; step?: Step }) {
  const index = STEPS.findIndex((s) => s.key === (step === "print" ? "gap" : step));
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-3 py-6 sm:gap-8 sm:px-6 sm:py-10 print:hidden">
      {/* the sheet's header: what this is, its number (the session code), and six slots that fill as you go */}
      <header className="flex flex-col gap-5 px-2 sm:px-0">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Link href="/" className="font-display text-[17px] font-semibold">
            <span className="whitespace-nowrap">ระบบแนะนำอาชีพ</span>
            <span className="whitespace-nowrap">และวิเคราะห์ช่องว่างทักษะ</span>
          </Link>
          <div className="flex items-center gap-4 text-[15px]">
            {/* new tab: the answers live in this page's memory and would be lost on navigation */}
            <Link href="/about" target="_blank" rel="noopener" className="font-semibold whitespace-nowrap text-primary underline-offset-4 hover:underline">
              วิธีใช้งาน
            </Link>
            {code && (
              <span
                title="แจ้งรหัสนี้กับผู้วิจัยเมื่อต้องการความช่วยเหลือ"
                className="rounded-full bg-surface px-3.5 py-1.5 text-muted shadow-[var(--shadow-sticker)]"
              >
                เลขที่ <strong className="font-display font-semibold tracking-wider text-ink tabular-nums">{code}</strong>
              </span>
            )}
          </div>
        </div>
        {index >= 0 && (
          <ol className="flex flex-wrap gap-2 text-sm" aria-label="ขั้นตอน">
            {STEPS.map((s, i) => {
              const look =
                i < index
                  ? "border-4 border-white bg-mint text-ink shadow-[var(--shadow-sticker)]"
                  : i === index
                    ? "border-4 border-white bg-ink text-white shadow-[var(--shadow-sticker)]"
                    : "border-2 border-dashed border-field/70 text-muted";
              return (
                <li
                  key={s.key}
                  aria-current={i === index ? "step" : undefined}
                  className={`font-display inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-colors duration-300 ${look} ${i === index ? "slap" : ""}`}
                >
                  {i < index ? <CheckIcon label="เสร็จแล้ว" /> : <span className="tabular-nums">{i + 1}</span>}
                  {s.label}
                </li>
              );
            })}
          </ol>
        )}
      </header>
      {children}
    </main>
  );
}
