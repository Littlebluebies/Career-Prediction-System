// Self-check for collect.html. Run from the repo root: node scripts/dataset/jobs/collect.test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./collect.html", import.meta.url), "utf8");
const ctx = {};
vm.runInNewContext(html.match(/<script>([\s\S]*)<\/script>/)[1] +
  ";Object.assign(this, { splitSections, removePii, sourceFromUrl, problems, toHtml, toTsv, urlKey, facebookHint, COLUMNS, KEYWORDS, SOURCES });", ctx);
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
assert.match(gs.progressRows("it's")[2][3], /'it''s'!/); // quote in tab name escaped
assert.equal(prog[11][2], "(หยุดเก็บแล้ว)"); // C = search words
assert.ok(prog.every((r) => r.length === 14));
assert.equal(prog[1][7], "แหล่งอื่น");
assert.equal(prog[14][7], "=D15-E15-F15-G15");
assert.match(prog[14][3], /\$K15/); // counting pattern moved to column K
assert.equal(prog[14][10], gs.GROUPS[12][2]);
for (const [, , p] of gs.GROUPS) new RegExp(p, "i"); // every pattern compiles
// Reviewed rows: M = not counted, N = counted although the title does not match, "^-$" = none
const cf13 = prog[14], cf05 = prog[6];
assert.ok(new RegExp(cf13[12]).test("JP-0505") && !new RegExp(cf13[12]).test("JP-0506") && new RegExp(cf13[13]).test("JP-0472"));
assert.ok(cf05[12] === "^-$" && cf05[13] === "^-$" && !new RegExp("^-$").test("JP-0001") && !new RegExp("^-$").test(""));
assert.ok(cf13[3].startsWith(`=SUMPRODUCT(((REGEXMATCH('Sheet1'!$G$2:$G&"","(?i)"&$K15)*(REGEXMATCH('Sheet1'!$A$2:$A&"",$M15)=FALSE)+REGEXMATCH('Sheet1'!$A$2:$A&"",$N15))>0)*(REGEXMATCH(`), cf13[3]);
assert.ok(!new RegExp(gs.GROUPS[13][2], "i").test("Event Coordinator (AV & Community Events)"));

// Company sites, Facebook and other boards (ADR 0012 §18)
assert.equal(sourceFromUrl("https://www.jobbkk.com/jobs/detail/1/2"), "Jobbkk");
assert.equal(sourceFromUrl("https://supersplinestudios.com/jobs/#LEAD"), "Company site");
assert.equal(sourceFromUrl("https://job-boards.greenhouse.io/neteasegames/jobs/5166671007"), "Company site");
assert.equal(sourceFromUrl("https://www.facebook.com/groups/1/posts/2/"), "Facebook");
assert.equal(sourceFromUrl("https://fb.watch/abc"), "Facebook");
assert.equal(sourceFromUrl("https://www.workwithindies.com/careers/x"), "Other job board");
assert.equal(sourceFromUrl("https://www.linkedin.com/jobs/view/1/"), "Other job board");
assert.equal(sourceFromUrl("not a url"), "");
vm.runInNewContext("Object.assign(this, { SOURCES, urlKey })", gs);
assert.deepEqual([...gs.SOURCES], [...ctx.SOURCES]);

// Same job -> same key; different job on the same page -> different key. Both files agree.
const same = [
  ["https://th.jobsdb.com/th/job/9?ref=x", "https://th.jobsdb.com/company/job/9"],
  ["https://www.studio.com/jobs/1/?utm_source=fb&fbclid=2", "http://studio.com/jobs/1"],
  ["https://www.facebook.com/groups/11/posts/222/?__cft__=1", "https://m.facebook.com/groups/11/permalink/222/"],
  ["https://www.facebook.com/groups/11/?multi_permalinks=222&x=1", "https://www.facebook.com/groups/11/posts/222"],
];
const differ = [
  ["https://supersplinestudios.com/jobs/#LEAD", "https://supersplinestudios.com/jobs/#ARTIST"],
  ["https://www.nexters.com/careers/?vacancy=a-1", "https://www.nexters.com/careers/?vacancy=b-2"],
  ["https://studio.com/careers?gh_jid=1", "https://studio.com/careers?gh_jid=2"],
  ["https://www.facebook.com/groups/11/posts/222/", "https://www.facebook.com/groups/11/posts/333/"],
];
for (const key of [ctx.urlKey, gs.urlKey]) {
  for (const [a, b] of same) assert.equal(key(a), key(b), a);
  for (const [a, b] of differ) assert.notEqual(key(a), key(b), a);
}

// New sources need a location, so Thai and foreign postings can be told apart later
const site = { ...row, source: "Company site", source_url: "https://studio.com/jobs/1" };
assert.equal(problems(site).length, 1);
assert.equal(problems({ ...site, location: "Worldwide (Remote)" }).length, 0);
assert.equal(gs.validate(site), "missing: location");
assert.equal(gs.validate({ ...site, location: "Worldwide (Remote)" }), "");
assert.equal(gs.validate({ ...row, source: "Facebook", source_url: "https://studio.com/1", location: "Bangkok" }), "source Facebook needs a facebook.com link");
assert.ok(ctx.facebookHint("Facebook")); assert.equal(ctx.facebookHint("Company site"), "");

// Real studio page (2026-12-22): plain headings, sentence with "UK AND EUROPE", apply line
const studio = splitSections("We are looking for an experienced gameplay animator.\nResponsibilities\nCreate high quality, hand keyed animations.\nRequirements\nIn depth knowledge of Maya.\nExperience in UE5 advantageous.\nAPPLY HERE\nUnfortunately we can only respond to successful candidates");
assert.equal(studio.requirements, "Requirements\nIn depth knowledge of Maya.\nExperience in UE5 advantageous.");
const us = splitSections("What You Will Do\nBuild levels\nWhat you'll bring\nUnreal\nPreferred Qualifications\nMaya\nCompensation\n$1\nEqual Opportunity Employer\nx");
assert.equal(us.responsibilities, "What You Will Do\nBuild levels");
assert.equal(us.requirements, "What you'll bring\nUnreal\nPreferred Qualifications\nMaya");
assert.equal(removePii("call +44 20 7946 0958 now"), "call [removed] now");
assert.equal(removePii("5+ years, C++ 17, 2020-2026, +3 years"), "5+ years, C++ 17, 2020-2026, +3 years");

// Progress: studio titles the old rules missed; animators and designers are not counted as programmers
const groupsOf = (title) => gs.GROUPS.filter((g) => new RegExp(g[2], "i").test(title)).map((g) => g[0]).join();
for (const [title, want] of [["LQA Tester", "CF13"], ["Game Testing", "CF13"], ["Narrative Designer", "CF13"],
  ["Senior Gameplay Animator", "CF15"], ["Gameplay Designer", "CF13"], ["Environment Artist", "CF15"],
  ["Technical Artist", "CF15"], ["Rigger", "CF15"], ["Lighting Artist", "CF15"], ["Gameplay Engineer", "CF14"],
  ["UX/UI Designer", "CF11"], ["Makeup Artist", ""],
  // faculty career list (rmutt programme pages, 2026-12-22); a factory "Production Manager" must stay uncounted
  ["ผู้จัดแสงในงานภาพยนตร์ (Gaffer)", "CF01"], ["ผู้จัดการกองถ่าย", "CF01"], ["Production Manager", ""],
  ["ผู้บันทึกเสียง", "CF03"], ["Sound Recordist", "CF03"], ["Game Modeler", "CF15"], ["QA Engineer", ""]]) assert.equal(groupsOf(title), want, title);

// markExcluded: writes only listed rows, keeps an old note, leaves rows already excluded
vm.runInNewContext("Object.assign(this, { excludeNotes, EXCLUDE })", gs);
const listed = Object.values(gs.EXCLUDE).join(" ").split(" ");
assert.equal(new Set(listed).size, listed.length); // no row has two reasons
const ex = gs.excludeNotes([header, blank("JP-0141", { job_title: "Web Developer", notes: "old" }), blank("JP-0142", { job_title: "x" }),
  blank("JP-0431", { job_title: "x", notes: "exclude: done" }), blank("JP-0489")]);
assert.deepEqual(JSON.parse(JSON.stringify(ex)),
  [{ row: 2, col: header.indexOf("notes") + 1, note: "exclude: duplicate of JP-0022 (same text) | old" }]);

const checkRaw = readFileSync(new URL("../check_raw.py", import.meta.url), "utf8");
for (const k of ctx.KEYWORDS) assert.ok(checkRaw.toLowerCase().includes(`"${k.toLowerCase()}"`), "check_raw.py lacks " + k);
for (const s of ctx.SOURCES) assert.ok(checkRaw.includes(`"${s}"`), "check_raw.py lacks " + s);

console.log("collect.html + sheet_append.gs: all checks passed");
