// Google Apps Script bound to the job_postings Google Sheet (COLLECTION_GUIDE.md §8).
// collect.html POSTs one row here; this script writes it into the next pre-numbered
// empty row (or a new row with the next posting_ref), under a lock so two
// collectors never get the same number. It only appends: it never returns sheet data.
// The secret lives in Script Properties (key TOKEN), never in Git (CLAUDE.md §13).
// Test (pure functions only): node scripts/dataset/jobs/collect.test.mjs

const COLUMNS = ["source", "source_url", "search_keyword", "date_collected", "date_posted", "job_title",
  "company", "location", "employment_type", "experience", "education",
  "responsibilities", "requirements", "description", "notes"];
const REQUIRED = ["source", "source_url", "search_keyword", "date_collected", "job_title", "company"];
const SOURCES = ["JobsDB", "JobThai"];
const MAX_CELL = 20000; // Sheets allows 50,000 characters per cell

function urlKey(url) { // same as check_raw.py url_key
  return String(url).split("?")[0].split("#")[0].replace(/\/+$/, "").toLowerCase();
}

function validate(row) {
  if (!row || typeof row !== "object") return "no row";
  for (const c of COLUMNS) {
    if (row[c] != null && typeof row[c] !== "string") return c + " must be text";
    if ((row[c] || "").length > MAX_CELL) return c + " is too long";
  }
  const missing = REQUIRED.filter((c) => !(row[c] || "").trim());
  if (missing.length) return "missing: " + missing.join(", ");
  if (!(row.requirements || "").trim() && !(row.description || "").trim()) return "missing: requirements or description";
  if (SOURCES.indexOf(row.source) < 0) return "source must be JobsDB or JobThai";
  if (!/^https?:\/\//i.test(row.source_url)) return "source_url is not a URL";
  return "";
}

// values = whole sheet (row 0 = header). Returns where and what to write, without touching the sheet.
function place(values, row, force) {
  const header = values[0].map(String);
  const col = {};
  for (const c of ["posting_ref"].concat(COLUMNS)) {
    col[c] = header.indexOf(c);
    if (col[c] < 0) return { status: "error", message: "sheet has no column " + c };
  }
  const problem = validate(row);
  if (problem) return { status: "error", message: problem };

  const key = urlKey(row.source_url);
  const dups = values.slice(1).filter((r) => r[col.source_url] && urlKey(r[col.source_url]) === key)
    .map((r) => String(r[col.posting_ref]));
  if (dups.length && !force) return { status: "duplicate", refs: dups };

  // First pre-numbered row with no URL and no title; otherwise a new row after the last one.
  let index = values.findIndex((r, i) => i > 0 && /^JP-\d{4}$/.test(r[col.posting_ref]) &&
    !r[col.source_url] && !r[col.job_title]);
  let cells;
  if (index > 0) {
    cells = values[index].slice();
  } else {
    const max = Math.max(0, ...values.slice(1).map((r) => (/^JP-(\d{4})$/.exec(r[col.posting_ref]) || [0, 0])[1] * 1));
    index = values.length;
    cells = header.map(() => "");
    cells[col.posting_ref] = "JP-" + String(max + 1).padStart(4, "0");
  }
  for (const c of COLUMNS) cells[col[c]] = (row[c] || "").trim();
  return { status: "ok", index: index, ref: String(cells[col.posting_ref]), cells: cells };
}

// ---- Progress tab (run setupProgressTab once from the Apps Script editor) ----
// Title keywords per group: collection progress only, NOT labels (labels come later
// from two independent raters). One title may count in more than one group. RE2 syntax.
const PROGRESS_TAB = "ความคืบหน้า";
const GROUPS = [
  ["CF01", "Film & Video Production", "videograph|camera|ช่างภาพ|photograph|cinematograph|producer|โปรดิวเซอร์|ผู้กำกับ|film|ถ่ายทำ|ช่างกล้อง", "videographer, ช่างภาพวิดีโอ, video producer, ผู้กำกับ, cameraman"],
  ["CF02", "Post-Production & Motion/VFX", "video editor|editor.*video|ตัดต่อ|motion|vfx|colorist|compositor|post[\\s-]?production", "video editor, ตัดต่อวิดีโอ, motion graphic, vfx"],
  ["CF03", "Broadcast & Audio", "sound|audio|ช่างเสียง|broadcast|announcer|ผู้ประกาศ|radio|วิทยุ|\\bdj\\b|podcast", "sound engineer, audio engineer, ช่างเสียง, broadcast engineer"],
  ["CF04", "Advertising & Creative", "copywriter|copy writer|ก๊อปปี้|คอปปี้|creative|ครีเอทีฟ|account executive|art director", "copywriter, ก๊อปปี้ไรเตอร์, creative director, art director, account executive"],
  ["CF05", "Digital Marketing & Content", "content creator|content marketing|digital marketing|social media|ดิจิทัลมาร์เก็ตติ้ง|การตลาดออนไลน์|online marketing|tiktok|influencer|แอดมินเพจ", "digital marketing, content creator, social media, การตลาดออนไลน์"],
  ["CF06", "PR & Corporate Communication", "public relations|ประชาสัมพันธ์|\\bpr\\b|corporate communication|สื่อสารองค์กร|communications? (officer|specialist|manager|executive)", "public relations, corporate communication, สื่อสารองค์กร, ประชาสัมพันธ์"],
  ["CF07", "Graphic & Visual Communication", "graphic|กราฟิก|กราฟฟิก|visual designer|illustrat", "graphic designer, กราฟิก, กราฟฟิก"],
  ["CF08", "Packaging & Print Design", "packaging|บรรจุภัณฑ์|print designer|label design", "packaging designer, ออกแบบบรรจุภัณฑ์"],
  ["CF09", "Prepress & Print Production", "prepress|pre-press|print production|งานพิมพ์|โรงพิมพ์|ช่างพิมพ์|printing", "prepress, print production, งานพิมพ์"],
  ["CF10", "Web Development", "full[\\s-]?stack|front[\\s-]?end|back[\\s-]?end|web (developer|programmer|application)|programmer|โปรแกรมเมอร์|software (developer|engineer)", "(หยุดเก็บแล้ว)"],
  ["CF11", "UI/UX & Digital Product", "\\bux\\b|\\bui\\b|user experience|product design|web designer", "ux ui designer, ui designer, ux designer, web designer"],
  ["CF12", "Web Content & Marketing", "\\bseo\\b|\\bsem\\b|web content|content editor|content writer|webmaster|web master", "seo, content writer, web content, content editor"],
  ["CF13", "Game Design & Production", "game (designer|tester|qa|producer|planner)|level designer|ทดสอบเกม", "game designer, game tester, game qa, ทดสอบเกม"],
  ["CF14", "Game Development & Technical", "game (developer|programmer|engineer)|unity|unreal", "game developer, game programmer, unity, unreal"],
  ["CF15", "Game Art & Animation", "\\b3d\\b|\\b2d\\b|concept art|animator|animation|แอนิเมชั่น|แอนิเมชัน|แอนิเมเตอร์|character artist|game artist", "3d artist, 2d artist, concept artist, animator, แอนิเมชัน"],
];
const TARGET = 30;

// Rows for the progress tab; formulas read the data tab (job_title = G, notes = P, source = B).
function progressRows(dataTab) {
  const d = "'" + dataTab.replace(/'/g, "''") + "'!";
  const active = "(REGEXMATCH(" + d + "$P$2:$P&\"\",\"(?i)^exclude:\")=FALSE)";
  const rows = [
    ["คอลัมน์ C = คำที่พิมพ์ค้นใน JobsDB และ JobThai (ใช้ตามลำดับ) | ยอดนับจากชื่อตำแหน่งด้วยกฎในคอลัมน์ I ใช้ดูความคืบหน้าเท่านั้น ไม่ใช่ป้ายกำกับ ชื่อหนึ่งอาจนับได้มากกว่า 1 กลุ่ม", "", "", "", "", "", "", "", ""],
    ["กลุ่ม", "ชื่อ", "คำค้นในเว็บ (ตามลำดับ)", "รวม", "JobsDB", "JobThai", "ยังขาด (เป้า " + TARGET + ")", "สถานะ", "กฎนับจากชื่อตำแหน่ง (ไม่ต้องแก้)"],
  ];
  GROUPS.forEach(function (g, i) {
    const r = i + 3;
    const title = "REGEXMATCH(" + d + "$G$2:$G&\"\",\"(?i)\"&$I" + r + ")";
    const src = (s) => "*(" + d + "$B$2:$B=\"" + s + "\")";
    rows.push([g[0], g[1], g[3],
      "=SUMPRODUCT(" + title + "*" + active + ")",
      "=SUMPRODUCT(" + title + "*" + active + src("JobsDB") + ")",
      "=SUMPRODUCT(" + title + "*" + active + src("JobThai") + ")",
      "=MAX(0," + TARGET + "-D" + r + ")",
      "=IF(D" + r + ">=" + TARGET + ",\"ครบ\",\"\")", g[2]]);
  });
  return rows;
}

function setupProgressTab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const data = ss.getSheets()[0];
  if (data.getName() === PROGRESS_TAB) throw new Error("แท็บแรกต้องเป็นแท็บข้อมูล ย้ายแท็บ " + PROGRESS_TAB + " ไปทางขวา");
  const tab = ss.getSheetByName(PROGRESS_TAB) || ss.insertSheet(PROGRESS_TAB, ss.getNumSheets());
  tab.clear();
  const rows = progressRows(data.getName());
  tab.getRange(3, 9, GROUPS.length, 1).setNumberFormat("@"); // patterns stay text
  tab.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  tab.setFrozenRows(2);
  tab.autoResizeColumns(1, 3);
}

function doPost(e) {
  const reply = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return reply({ status: "error", message: "bad request" }); }
  const token = PropertiesService.getScriptProperties().getProperty("TOKEN");
  if (!token || data.token !== token) return reply({ status: "error", message: "wrong token" });
  if (data.ping) return reply({ status: "ok" });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return reply({ status: "error", message: "sheet busy, try again" });
  try {
    // ponytail: first tab holds the data; name the tab here if more tabs are added before it
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    const values = sheet.getDataRange().getValues();
    const result = place(values, data.row, data.force === true);
    if (result.status !== "ok") return reply(result);
    const range = sheet.getRange(result.index + 1, 1, 1, result.cells.length);
    range.setNumberFormat("@"); // plain text: "- item" and "=..." are not read as formulas
    range.setValues([result.cells.map(String)]);
    SpreadsheetApp.flush();
    return reply({ status: "ok", ref: result.ref, row: result.index + 1 });
  } finally {
    lock.releaseLock();
  }
}
