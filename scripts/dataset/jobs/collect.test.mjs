// Self-check for collect.html. Run from the repo root: node scripts/dataset/jobs/collect.test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./collect.html", import.meta.url), "utf8");
const ctx = {};
vm.runInNewContext(html.match(/<script>([\s\S]*)<\/script>/)[1] +
  ";Object.assign(this, { splitSections, removePii, sourceFromUrl, problems, toHtml, toTsv, COLUMNS, KEYWORDS });", ctx);
const { splitSections, removePii, sourceFromUrl, problems, toHtml, toTsv, COLUMNS } = ctx;

// Sections: headings kept in their section, benefits / contact dropped
const parts = splitSections([
  "We build media products.",
  "Responsibilities:",
  "- Edit videos",
  "Qualifications",
  "- Premiere Pro",
  "Nice to have:",
  "- After Effects",
  "สวัสดิการ",
  "- ประกันสังคม",
  "ติดต่อ",
  "HR 081-234-5678",
].join("\n"));
assert.equal(parts.description, "We build media products.");
assert.equal(parts.responsibilities, "Responsibilities:\n- Edit videos");
assert.equal(parts.requirements, "Qualifications\n- Premiere Pro\nNice to have:\n- After Effects");

// Heading with "benefits" in the middle is dropped; bullet lines and "ส่วนติดต่อผู้ใช้" are content
const p2 = splitSections("Requirements\n- Contact with clients\n2. พัฒนาส่วนติดต่อผู้ใช้\nส่วนติดต่อผู้ใช้งาน\nCulture & benefits:\n- Free lunch");
assert.equal(p2.requirements, "Requirements\n- Contact with clients\n2. พัฒนาส่วนติดต่อผู้ใช้\nส่วนติดต่อผู้ใช้งาน");
// "Responsibilities: Odoo" keeps Odoo; Thai bonus heading stays in requirements (seen in Dataset 2026.02)
const p3 = splitSections("Responsibilities: Odoo\n- ERP\nคุณสมบัติผู้สมัคร\n- PHP\nคุณสมบัติที่จะได้รับการพิจารณาเป็นพิเศษ\n- Docker");
assert.equal(p3.responsibilities, "Responsibilities: Odoo\n- ERP");
assert.equal(p3.requirements, "คุณสมบัติผู้สมัคร\n- PHP\nคุณสมบัติที่จะได้รับการพิจารณาเป็นพิเศษ\n- Docker");
// Real JobsDB posting (2026-11-30): heading "Skills / experience required" must switch to requirements
const p4 = splitSections("Responsibilities:\n• Design wireframes\n \nSkills / experience required\n• Figma\n• HTML is a plus");
assert.equal(p4.responsibilities, "Responsibilities:\n• Design wireframes");
assert.equal(p4.requirements, "Skills / experience required\n• Figma\n• HTML is a plus");
// A short content line that looks like a heading stays in the text (headings are kept, never dropped)
assert.match(splitSections("Requirements\nBachelor degree required\n- PHP").requirements, /Bachelor degree required/);
// No headings at all -> description (COLLECTION_GUIDE.md §4)
assert.deepEqual({ ...splitSections("- Photoshop\n- Illustrator") },
  { responsibilities: "", requirements: "", description: "- Photoshop\n- Illustrator" });
// A long line that starts like a heading is content, not a heading
assert.match(splitSections("Responsibilities include leading the whole creative team across many brands").description, /leading/);

// Personal data
assert.equal(removePii("mail hr@abc.co.th or 02 123 4567, Line ID: @abcjobs"),
  "mail [removed] or [removed], [removed]");
assert.equal(removePii("1-3 years, 15,000 THB"), "1-3 years, 15,000 THB");

assert.equal(sourceFromUrl("https://th.jobsdb.com/job/123"), "JobsDB");
assert.equal(sourceFromUrl("https://www.jobthai.com/th/company/job/1"), "JobThai");

// Validation mirrors check_raw.py REQUIRED + requirements-or-description
const row = { source: "JobsDB", source_url: "https://th.jobsdb.com/job/1", search_keyword: "video editor",
  date_collected: "2026-12-01", job_title: "Video Editor", company: "Example", requirements: "- Premiere" };
assert.deepEqual([...problems(row)], []);
assert.equal(problems({ ...row, requirements: "", date_posted: "1/12/2026" }).length, 2);

// Output: 15 cells (columns B..P), multi-line text stays in one cell
assert.equal(COLUMNS.length, 15);
assert.equal((toHtml(row).match(/<td>/g) || []).length, 15);
assert.match(toHtml({ ...row, requirements: "a\n<b>" }), /<td>a<br>&lt;b&gt;<\/td>/);
assert.equal(toTsv({ ...row, requirements: 'a\n"b"' }).split("\t")[12], '"a\n""b"""');

// sheet_append.gs: pure functions only (doPost needs Apps Script)
const gs = {};
vm.runInNewContext(readFileSync(new URL("./sheet_append.gs", import.meta.url), "utf8") +
  ";Object.assign(this, { place, validate, COLUMNS });", gs);
assert.deepEqual([...gs.COLUMNS], [...COLUMNS]); // both files send / expect the same columns
const header = ["posting_ref", ...COLUMNS];
const blank = (ref, extra = {}) => header.map((h) => (h === "posting_ref" ? ref : extra[h] || ""));
const filled = blank("JP-0158", { source_url: "https://www.jobthai.com/job/1?x=1", job_title: "PHP" });
// pre-numbered rows like the real sheet: source / keyword already typed, URL and title empty
const sheet = [header, filled, blank("JP-0159", { source: "JobsDB", search_keyword: "web application developer" }), blank("JP-0160")];

let r = gs.place(sheet, row, false);
assert.equal(r.status, "ok");
assert.equal(r.index, 2);
assert.equal(r.ref, "JP-0159");
assert.equal(r.cells[header.indexOf("search_keyword")], "video editor"); // form value replaces the pre-typed one
assert.equal(r.cells.length, header.length);

// No empty pre-numbered row left -> new row with next number
r = gs.place([header, filled], row, false);
assert.equal(r.index, 2);
assert.equal(r.ref, "JP-0159");

// Duplicate URL (query string ignored) needs force
const dupRow = { ...row, source_url: "https://www.jobthai.com/job/1/" };
assert.deepEqual({ ...gs.place(sheet, dupRow, false) }, { status: "duplicate", refs: ["JP-0158"] });
assert.equal(gs.place(sheet, dupRow, true).status, "ok");

// Trust boundary: bad input is refused
assert.equal(gs.place(sheet, { ...row, company: "" }, false).status, "error");
assert.equal(gs.place(sheet, { ...row, source: "LinkedIn" }, false).status, "error");
assert.equal(gs.place(sheet, { ...row, requirements: 5 }, false).status, "error");
assert.equal(gs.place(sheet, null, false).status, "error");
assert.equal(gs.place([["posting_ref", "source"]], row, false).status, "error"); // wrong sheet / header

// Progress tab: 2 header rows + 15 groups, formulas point at the data tab by name
vm.runInNewContext("Object.assign(this, { progressRows, GROUPS })", gs);
const prog = gs.progressRows("Sheet1");
assert.equal(prog.length, 17);
assert.equal(gs.GROUPS.length, 15);
assert.equal(prog[11][0], "CF10");
assert.equal(prog[11][3], `=SUMPRODUCT(REGEXMATCH('Sheet1'!$G$2:$G&"","(?i)"&$I12)*(REGEXMATCH('Sheet1'!$P$2:$P&"","(?i)^exclude:")=FALSE))`);
assert.match(prog[11][4], /\*\('Sheet1'!\$B\$2:\$B="JobsDB"\)\)$/);
assert.equal(prog[11][6], "=MAX(0,30-D12)");
assert.match(gs.progressRows("it's")[2][3], /'it''s'!/); // quote in tab name escaped
assert.equal(prog[11][2], "(หยุดเก็บแล้ว)"); // C = search words
assert.equal(prog[13][2], "seo, content writer, web content, content editor");
assert.equal(prog[11][8], gs.GROUPS[9][2]); // I = counting pattern
assert.ok(prog.every((r) => r.length === 9));
for (const [, , p] of gs.GROUPS) new RegExp(p, "i"); // every pattern compiles

// Search words: the progress tab and collect.html suggest only words check_raw.py accepts
const checkRaw = readFileSync(new URL("../check_raw.py", import.meta.url), "utf8");
const inCheckRaw = (k) => checkRaw.includes(`"${k}"`);
for (const g of gs.GROUPS) if (g[0] !== "CF10") for (const k of g[3].split(", ")) assert.ok(inCheckRaw(k), "check_raw.py lacks " + k);
for (const k of ctx.KEYWORDS) assert.ok(inCheckRaw(k), "check_raw.py lacks " + k);

console.log("collect.html + sheet_append.gs: all checks passed");
