"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button, ErrorText, Field, inputClass, StepCard } from "@/components/flow/ui";
import { CheckIcon, DownloadIcon } from "@/components/icons";
import { researcherApi } from "@/lib/api/client";
import type { ResearcherOverview } from "@/types/researcher";

// Researcher page (RESUME_ONLY_DESIGN §7): quota, Hit@3, task success, satisfaction,
// help requests by on-screen code, CSV exports. Not linked from the student pages.

const TOKEN_KEY = "researcher-token";
const readToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
};
const saveToken = (t: string) => {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // private mode: the token lives only in memory
  }
};

const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : "–");
const GENDER = { FEMALE: "หญิง", MALE: "ชาย", OTHER: "อื่น ๆ", NOT_SPECIFIED: "ไม่ระบุ" } as Record<string, string>;
const DIMENSION = { CONTENT: "ด้านเนื้อหา", USABILITY: "ด้านการใช้งาน", USEFULNESS: "ด้านประโยชน์" } as Record<string, string>;
const TASK = ["", "กรอกเรซูเม่", "ยืนยันทักษะ", "อ่านผลอันดับ 1", "เลือกทักษะที่อยากพัฒนา"];

/** Best (1977) interpretation bands used in the thesis (§12.2). */
function band(mean: number | null): string {
  if (mean === null) return "–";
  if (mean > 4.5) return "มากที่สุด";
  if (mean > 3.5) return "มาก";
  if (mean > 2.5) return "ปานกลาง";
  if (mean > 1.5) return "น้อย";
  return "น้อยที่สุด";
}

export default function ResearcherPage() {
  // Markup is the login form until data arrives, so reading storage here does not change hydration
  const [token, setToken] = useState(readToken);
  const [password, setPassword] = useState("");
  const [data, setData] = useState<ResearcherOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [helpCode, setHelpCode] = useState("");
  const [helpTask, setHelpTask] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (t: string) => {
    try {
      setData(await researcherApi.overview(t));
      setError(null);
    } catch (e) {
      saveToken("");
      setToken("");
      setError(e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ");
    }
  }, []);

  // Signed in earlier in this tab: load once on mount (state set only in the promise callbacks)
  useEffect(() => {
    const t = readToken();
    if (!t) return;
    researcherApi.overview(t).then(setData, () => {
      saveToken("");
      setToken("");
    });
  }, []);

  async function login() {
    try {
      const r = await researcherApi.login(password);
      saveToken(r.token);
      setToken(r.token);
      setPassword("");
      await load(r.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "เข้าสู่ระบบไม่สำเร็จ");
    }
  }

  async function markHelp() {
    try {
      await researcherApi.markHelp(token, helpCode.trim(), helpTask);
      setNotice(`บันทึกแล้ว: ${helpCode.trim().toUpperCase()} ขอความช่วยเหลือในงาน ${helpTask}`);
      setHelpCode("");
      await load(token);
    } catch (e) {
      setNotice(null);
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    }
  }

  if (!token || !data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-16">
        <StepCard title="ส่วนผู้วิจัย" hint="สำหรับผู้วิจัยเท่านั้น">
          <Field label="รหัสผ่าน">
            <input
              type="password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && password && login()}
            />
          </Field>
          <ErrorText message={error} />
          <Button className="self-end" disabled={!password} onClick={login}>
            เข้าสู่ระบบ
          </Button>
        </StepCard>
      </main>
    );
  }

  const all = data.hit_at_3.find((h) => h.grouping === "ALL");
  const t = data.tasks;
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[34px] leading-tight font-semibold">ส่วนผู้วิจัย</h1>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => load(token)}>
            รีเฟรช
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              saveToken("");
              setToken("");
              setData(null);
            }}
          >
            ออกจากระบบ
          </Button>
          <Link href="/" className="rounded-full px-4 py-2.5 text-[15px] font-semibold text-primary underline-offset-4 hover:underline">
            หน้าแรก
          </Link>
        </div>
      </header>
      <ErrorText message={error} />

      <StepCard title="โควตารายหลักสูตร" hint={`เป้าหมาย ${data.quota_per_program} คนต่อหลักสูตร นับเฉพาะผู้ที่ทำครบถึงงานที่ 4`}>
        <table className="w-full text-left text-[15px]">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-medium">หลักสูตร</th>
              <th className="py-2 text-right font-medium">เริ่ม</th>
              <th className="py-2 text-right font-medium">ทำครบ</th>
              <th className="w-2/5 py-2 pl-4 font-medium">ความคืบหน้า</th>
            </tr>
          </thead>
          <tbody>
            {data.quota.map((q) => (
              <tr key={q.program} className="border-t border-line">
                <td className="py-2">{q.program}</td>
                <td className="py-2 text-right tabular-nums">{q.started}</td>
                <td className="py-2 text-right tabular-nums">
                  {q.finished}/{data.quota_per_program} {q.finished >= data.quota_per_program && <span className="text-success"><CheckIcon /> ครบ</span>}
                </td>
                <td className="py-2 pl-4">
                  <div className="h-2.5 rounded-full bg-backing" aria-hidden>
                    <div className="h-2.5 rounded-full bg-mint" style={{ width: `${Math.min(100, (100 * q.finished) / data.quota_per_program)}%` }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </StepCard>

      <div className="grid gap-6 md:grid-cols-2">
        <StepCard title="Hit@3 (ผลประกอบ)" hint="สัดส่วนผู้ใช้ที่กลุ่มอาชีพเป้าหมายอยู่ใน 3 อันดับที่ระบบแนะนำ">
          <p className="font-display text-[48px] leading-none font-semibold tabular-nums">
            {all ? pct(all.hits, all.sessions) : "–"} <span className="text-[15px] font-normal tracking-normal text-muted">({all?.hits ?? 0}/{all?.sessions ?? 0} คน)</span>
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {data.hit_at_3
              .filter((h) => h.grouping !== "ALL")
              .map((h) => (
                <li key={`${h.grouping}-${h.program ?? h.gender}`} className="flex justify-between gap-4 border-t border-line pt-1">
                  <span>{h.grouping === "PROGRAM" ? h.program : `เพศ: ${GENDER[h.gender ?? ""] ?? h.gender}`}</span>
                  <span className="tabular-nums">
                    {pct(h.hits, h.sessions)} ({h.hits}/{h.sessions})
                  </span>
                </li>
              ))}
          </ul>
        </StepCard>

        <StepCard title="การใช้งาน 4 งาน (H3 ตอนที่ 1)" hint="ทำครบทุกงานสำเร็จโดยไม่ขอความช่วยเหลือ เกณฑ์ ≥ 80%">
          <p className="font-display text-[48px] leading-none font-semibold tabular-nums">
            {pct(t.all_success_no_help, t.sessions)}{" "}
            <span className="text-[15px] font-normal tracking-normal text-muted">({t.all_success_no_help}/{t.sessions} คนที่ทำครบ 4 งาน)</span>
          </p>
          <table className="w-full text-left text-[15px]">
            <thead className="text-muted">
              <tr>
                <th className="py-1 font-medium">งาน</th>
                <th className="py-1 text-right font-medium">สำเร็จ</th>
                <th className="py-1 text-right font-medium">ขอช่วย</th>
                <th className="py-1 text-right font-medium">เวลาเฉลี่ย</th>
              </tr>
            </thead>
            <tbody>
              {t.tasks.map((x) => (
                <tr key={x.task_no} className="border-t border-line">
                  <td className="py-1">
                    {x.task_no}. {TASK[x.task_no]}
                  </td>
                  <td className="py-1 text-right tabular-nums">
                    {x.success}/{x.finished}
                  </td>
                  <td className="py-1 text-right tabular-nums">{x.help}</td>
                  <td className="py-1 text-right tabular-nums">{x.avg_seconds === null ? "–" : `${x.avg_seconds} วิ`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </StepCard>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <StepCard title="ความพึงพอใจ (H3 ตอนที่ 2)" hint="ค่าเฉลี่ยรายด้าน เกณฑ์ > 3.50 แปลผลตาม Best (1977)">
          {data.satisfaction.length === 0 ? (
            <p className="text-sm text-muted">ยังไม่มีข้อคำถามในระบบ (รอผล IOC)</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {data.satisfaction.map((s) => (
                <li key={s.dimension} className="flex justify-between gap-4 border-t border-line pt-1">
                  <span>{DIMENSION[s.dimension] ?? s.dimension}</span>
                  <span className="tabular-nums">
                    {s.mean ?? "–"} · {band(s.mean)} ({s.respondents} คน)
                  </span>
                </li>
              ))}
            </ul>
          )}
        </StepCard>

        <StepCard title="บันทึกการขอความช่วยเหลือ" hint="ใช้รหัส 6 ตัวที่ผู้ใช้เห็นมุมขวาบนของหน้าจอ">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="รหัสผู้ใช้">
              <input className={`${inputClass} w-32 tracking-widest uppercase`} maxLength={6} value={helpCode} onChange={(e) => setHelpCode(e.target.value)} />
            </Field>
            <Field label="งานที่">
              <select className={inputClass} value={helpTask} onChange={(e) => setHelpTask(Number(e.target.value))}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}. {TASK[n]}
                  </option>
                ))}
              </select>
            </Field>
            <Button disabled={helpCode.trim().length !== 6} onClick={markHelp}>
              บันทึก
            </Button>
          </div>
          {notice && <p className="text-sm text-success"><CheckIcon /> {notice}</p>}
        </StepCard>
      </div>

      <StepCard title="ส่งออกข้อมูล (CSV)" hint="ใช้รหัสแทนตัวตน ไม่มีชื่อหรือข้อมูลติดต่อ เปิดด้วย Excel ได้ (UTF-8)">
        <div className="flex flex-wrap gap-3">
          {(
            [
              ["sessions", "ผู้ใช้และผลลัพธ์ (H2, Hit@3)"],
              ["tasks", "แบบบันทึก 4 งาน (H3)"],
              ["survey", "แบบสอบถาม (H3, Cronbach's α)"],
              ["extraction", "ผลการสกัดทักษะ (H1)"],
            ] as const
          ).map(([name, label]) => (
            <Button key={name} variant="ghost" onClick={() => researcherApi.download(token, name).catch((e: Error) => setError(e.message))}>
              <DownloadIcon className="mr-1" /> {name}.csv · {label}
            </Button>
          ))}
        </div>
      </StepCard>
    </main>
  );
}
