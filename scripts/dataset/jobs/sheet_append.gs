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
const SOURCES = ["JobsDB", "JobThai", "Jobbkk", "Company site", "Facebook", "Other job board"];
const THAI_BOARDS = SOURCES.slice(0, 3); // the others must state a location (Thai or foreign posting)
const MAX_CELL = 20000; // Sheets allows 50,000 characters per cell

function urlKey(url) { // same in collect.html, sheet_append.gs and check_raw.py url_key
  const raw = String(url).trim();
  const bare = raw.split("?")[0].split("#")[0].replace(/\/+$/, "").toLowerCase();
  // Same job, different address (/th/job/1, /company/job/1, ?ref=...) -> same key: site + job number.
  const m = /(jobsdb|jobthai|jobbkk)\.com\/.*\/(\d+)$/.exec(bare);
  if (m) return m[1] + ":" + m[2];
  if (/(jobsdb|jobthai|jobbkk)\./.test(bare)) return bare;
  const f = /facebook\.com/i.test(bare) &&
    (/(?:posts|permalink|videos|reel)\/(?:[^\/?#]*\/)?(\d+|pfbid\w+)/i.exec(raw) || /(?:story_fbid|multi_permalinks|fbid)=(\d+|pfbid\w+)/i.exec(raw));
  if (f) return "facebook:" + f[1].toLowerCase();
  // Company sites may name the job only after ? or # (careers/?vacancy=7, jobs/#LEAD): keep both, drop tracking.
  const cut = raw.indexOf("#");
  const hash = cut < 0 || raw.startsWith("#:~:", cut) ? "" : raw.slice(cut);
  const parts = (cut < 0 ? raw : raw.slice(0, cut)).split("?");
  const query = parts.slice(1).join("?").split("&")
    .filter((p) => p && !/^(utm_|fbclid|gclid|gh_src|lever-|trk|refid|trackingid|(ref|source|src)=)/i.test(p)).sort().join("&");
  return (parts[0].replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "") + (query && "?" + query) + hash).toLowerCase();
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
  if (SOURCES.indexOf(row.source) < 0) return "source must be one of: " + SOURCES.join(", ");
  if (THAI_BOARDS.indexOf(row.source) < 0 && !(row.location || "").trim()) return "missing: location";
  if (row.source === "Facebook" && !/^https?:\/\/([^\/]+\.)?(facebook\.com|fb\.com|fb\.watch|fb\.me)\//i.test(row.source_url)) return "source Facebook needs a facebook.com link";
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
  ["CF01", "Film & Video Production", "videograph|camera|ช่างภาพ|photograph|cinematograph|producer|โปรดิวเซอร์|ผู้กำกับ|film|ถ่ายทำ|ช่างกล้อง|gaffer|จัดแสง|กองถ่าย", "videographer, ช่างภาพวิดีโอ, video producer, ผู้กำกับ, cameraman, photographer, ช่างภาพ", "photographer, ช่างภาพ"],
  ["CF02", "Post-Production & Motion/VFX", "(video|vdo) edit[eo]r|editor.*video|ตัดต่อ|motion|vfx|colorist|compositor|post[\\s-]?production", "video editor, ตัดต่อวิดีโอ, motion graphic, vfx", ""],
  ["CF03", "Broadcast & Audio", "sound|audio|บันทึกเสียง|ช่างเสียง|เทคนิคเสียง|ควบคุมเสียง|ระบบเสียง|เครื่องเสียง|โสตทัศน|\\bav\\b|broadcast|announcer|ผู้ประกาศ|พิธีกร|ผู้ดำเนินรายการ|ผลิตรายการ|โทรทัศน์|ห้องส่ง|ถ่ายทอดสด|\\bradio\\b|(สถานี|รายการ|นักจัด)วิทยุ|จัดรายการ|นักพากย์|\\bdj\\b|ดีเจ|podcast|master control", "sound recordist, บันทึกเสียง, โสตทัศนูปกรณ์, audio visual, av technician, sound technician, ระบบเสียง, เครื่องเสียง, ห้องส่ง, ถ่ายทอดสด, ผู้ดำเนินรายการ, สถานีโทรทัศน์, สถานีวิทยุ, นักพากย์, ช่างเทคนิคเสียง, ช่างควบคุมเสียง, sound engineer, audio engineer, ช่างเสียง, sound designer, ผู้ประกาศข่าว, พิธีกร, ผู้ผลิตรายการ, ช่างเทคนิคโทรทัศน์, ช่างเทคนิคห้องส่ง, broadcast engineer, นักจัดรายการวิทยุ, ดีเจ, podcast", "โสตทัศนูปกรณ์, audio visual, av technician, sound technician, ระบบเสียง, เครื่องเสียง, ห้องส่ง, ถ่ายทอดสด, ผู้ดำเนินรายการ, สถานีโทรทัศน์, สถานีวิทยุ, นักพากย์"],
  ["CF04", "Advertising & Creative", "copywriter|copy writer|ก๊อปปี้|คอปปี้|creative|ครีเอทีฟ|account executive|art director", "copywriter, ก๊อปปี้ไรเตอร์, creative director, art director, account executive, creative, ครีเอทีฟ", "creative, ครีเอทีฟ"],
  ["CF05", "Digital Marketing & Content", "content creator|content marketing|digital marketing|social media|ดิจิทัลมาร์เก็ตติ้ง|การตลาดออนไลน์|online marketing|tiktok|influencer|แอดมินเพจ", "digital marketing, content creator, social media, การตลาดออนไลน์", ""],
  ["CF06", "PR & Corporate Communication", "public relations?|ประชาสัมพันธ์|\\bpr\\b|corporate communication|สื่อสารองค์กร|communications? (officer|specialist|manager|executive)|internal communication|corporate affairs|media relations|brand communication|marketing communications?|สื่อสารการตลาด|ผู้สื่อข่าว|\\bcsr\\b", "pr, pr marketing, pr communication, marketing communication, สื่อสารการตลาด, communications, csr, press release, ผู้สื่อข่าว, นิเทศศาสตร์, นักประชาสัมพันธ์, PR Executive, PR Officer, public relations, เจ้าหน้าที่สื่อสารองค์กร, corporate communication, สื่อสารองค์กร, communication officer, internal communication, corporate affairs, media relations, brand communication, ประชาสัมพันธ์", "pr, pr marketing, pr communication, marketing communication, สื่อสารการตลาด, communications, csr, press release, ผู้สื่อข่าว, นิเทศศาสตร์"],
  ["CF07", "Graphic & Visual Communication", "graphic|กราฟิก|กราฟฟิก|visual designer|illustrat", "graphic designer, กราฟิก, กราฟฟิก", ""],
  ["CF08", "Packaging & Print Design", "packaging|บรรจุภัณฑ์|print designer|label design|ออกแบบ(กล่อง|ฉลาก|สิ่งพิมพ์)", "packaging design, packaging engineer, product packaging, structural designer, ออกแบบกล่อง, ออกแบบฉลาก, ออกแบบสิ่งพิมพ์, กล่องกระดาษ, packaging designer, ออกแบบบรรจุภัณฑ์", "packaging design, packaging engineer, product packaging, structural designer, ออกแบบกล่อง, ออกแบบฉลาก, ออกแบบสิ่งพิมพ์, กล่องกระดาษ"],
  ["CF09", "Prepress & Print Production", "prepress|pre-press|print production|งานพิมพ์|โรงพิมพ์|ช่างพิมพ์|printing|เพลท|ออฟเซ็ท|ออฟเซท|offset|ปรู๊ฟ|\\bproof|artwork|อาร์ตเวิร์ค|ไดคัท|die[\\s-]?cut|ผลิตสิ่งพิมพ์|print planner|ผลิตพิมพ์|ก่อนพิมพ์|หลังพิมพ์|พิสูจน์อักษร|พริ้นติ้ง", "ก่อนพิมพ์, เตรียมไฟล์พิมพ์, พริ้นติ้ง, pre-press operator, artwork designer, พิสูจน์อักษร, ช่างพิมพ์สกรีน, หลังพิมพ์, เข้าเล่ม, เทคโนโลยีการพิมพ์, prepress, ช่างพิมพ์ออฟเซ็ท, ช่างพิมพ์, ช่างเพลท, ฝ่ายผลิตสิ่งพิมพ์, print production, artwork, อาร์ตเวิร์ค, ตรวจปรู๊ฟ, ควบคุมคุณภาพงานพิมพ์, วางแผนการผลิตโรงพิมพ์, ช่างไดคัท, digital printing, ช่างพิมพ์ดิจิทัล, โรงพิมพ์, งานพิมพ์", "ก่อนพิมพ์, เตรียมไฟล์พิมพ์, พริ้นติ้ง, pre-press operator, artwork designer, พิสูจน์อักษร, ช่างพิมพ์สกรีน, หลังพิมพ์, เข้าเล่ม, เทคโนโลยีการพิมพ์"],
  ["CF10", "Web Development", "full[\\s-]?stack|front[\\s-]?end|back[\\s-]?end|web (developer|programmer|application)|programmer|โปรแกรมเมอร์|software (developer|engineer)", "(หยุดเก็บแล้ว)", ""],
  ["CF11", "UI/UX & Digital Product", "\\bux\\b|\\bui\\b|user experience|product design|web designer|ux[\\s/&-]*ui|ui[\\s/&-]*ux", "ux ui designer, ui designer, ux designer, web designer", ""],
  ["CF12", "Web Content & Marketing", "\\bseo\\b|\\bsem\\b|web content|content editor|content writer|webmaster|web master", "seo, content writer, web content, content editor", ""],
  ["CF13", "Game Design & Production", "game (designer|tester|testing|qa|producer|planner|master|writer|balancer|director|operations?|project manager)|in-game|(level|gameplay|narrative|quest|combat|economy|encounter) designer|\\blqa\\b|playtest|ทดสอบเกม|ออกแบบเกม|เกมมาสเตอร์", "เกม, game, in-game, game operation, game project manager, game producer, game planner, game master, game localization, level designer, นักออกแบบเกม, game designer, game tester, game qa, ทดสอบเกม", "เกม, game, in-game, game operation, game project manager, game producer, game planner, game master, game localization, level designer, นักออกแบบเกม"],
  ["CF14", "Game Development & Technical", "game.{0,12}(developer|programmer|engineer)|(graphics|rendering|engine|creature|physics|multiplayer) (programmer|engineer)|\\bunity\\b|unreal|พัฒนาเกม|\\b(vr|ar) developer", "พัฒนาเกม, นักพัฒนาเกม, unity developer, gameplay programmer, game server, game engineer, vr developer, ar vr, interactive developer, game developer, game programmer, unity, unreal", "พัฒนาเกม, นักพัฒนาเกม, unity developer, gameplay programmer, game server, game engineer, vr developer, ar vr, interactive developer"],
  ["CF15", "Game Art & Animation", "\\b[23]d\\b.{0,15}(artist|animat|model|generalist)|concept art|animator|animation|แอนิเมชั่น|แอนิเมชัน|แอนิเมเตอร์|character (artist|designer)|(game|environment|lighting|technical|tech|props?|pixel|texture|background|cinematic) artist|(game|character|environment) modell?er|\\brigg(er|ing)\\b|นักวาดภาพประกอบ|storyboard", "game modeler, 3d modeler, 3d animator, 2d animator, 3d designer, ปั้นโมเดล, illustrator, นักวาดภาพประกอบ, character designer, storyboard, game artist, vfx artist, 3d artist, 2d artist, concept artist, animator, แอนิเมชัน", "3d modeler, 3d animator, 2d animator, 3d designer, ปั้นโมเดล, illustrator, นักวาดภาพประกอบ, character designer, storyboard, game artist, vfx artist"],
];
const TARGET = 30;

// Corrections after reading the duties of every counted row (Sheet of 2026-12-29, up to JP-0547).
// Progress only, NOT labels. skip = title matches but the work does not, or a repeat of another row;
// add = the work matches but the title does not. Extend after the next review.
const REVIEWED = {
  CF01: { skip: "0273 0494 0496" },
  CF02: { skip: "0273" },
  CF03: { skip: "0495 0498" },
  CF04: { skip: "0132 0241 0313 0316 0318 0320 0325 0326 0327 0328 0463 0464 0516 0544" },
  CF06: { skip: "0407 0408 0409 0410 0415 0416 0417 0418 0419 0420 0421 0422 0424 0425 0426 0429 0430 0431" },
  CF07: { skip: "0274 0299 0300" },
  CF08: { skip: "0243 0360 0368 0370 0438 0501" },
  CF09: { skip: "0438" },
  CF10: { skip: "0028 0037 0113 0141 0451 0506 0507 0511 0524 0535 0546 0547" },
  CF11: { skip: "0359 0534" },
  CF12: { skip: "0265 0334 0336 0351 0357" },
  CF13: { skip: "0505", add: "0463 0464 0472 0484 0512 0525" },
  CF14: { skip: "0471 0528 0546", add: "0455 0506 0524" },
  CF15: { add: "0516 0517" },
};
function refPattern(refs) { return refs ? "^JP-(" + refs.split(" ").join("|") + ")$" : "^-$"; } // "^-$" matches no row

// Rows for the progress tab; formulas read the data tab (posting_ref = A, source_url = C, job_title = G, notes = P).
// The site is read from the URL, so a mistyped source does not change the counts.
function progressRows(dataTab) {
  const d = "'" + dataTab.replace(/'/g, "''") + "'!";
  const rows = [
    ["คอลัมน์ C = คำค้นทั้งหมด (คำใหม่อยู่หน้า) | นับเว็บจาก URL ไม่ใช่คอลัมน์ source | ใช้ดูความคืบหน้าเท่านั้น ไม่ใช่ป้ายกำกับ ชื่อหนึ่งอาจนับได้มากกว่า 1 กลุ่ม | แถวที่อ่านหน้าที่งานแล้วไม่ตรงกลุ่มหรือซ้ำ ไม่นับ (ตรวจถึง JP-0547)", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["กลุ่ม", "ชื่อ", "คำค้นในเว็บ (ตามลำดับ)", "รวม", "JobsDB", "JobThai", "Jobbkk", "แหล่งอื่น", "ยังขาด (เป้า " + TARGET + ")", "สถานะ", "กฎนับจากชื่อตำแหน่ง (ไม่ต้องแก้)", "คำที่เพิ่มรอบนี้", "ไม่นับ", "นับเพิ่ม"],
  ];
  GROUPS.forEach(function (g, i) {
    const r = i + 3;
    const reviewed = REVIEWED[g[0]] || {};
    const ref = (c) => "REGEXMATCH(" + d + "$A$2:$A&\"\",$" + c + r + ")";
    const hit = "((REGEXMATCH(" + d + "$G$2:$G&\"\",\"(?i)\"&$K" + r + ")*(" + ref("M") + "=FALSE)+" + ref("N") + ")>0)*(REGEXMATCH(" + d + "$P$2:$P&\"\",\"(?i)^exclude:\")=FALSE)";
    const site = (s) => "=SUMPRODUCT(" + hit + "*REGEXMATCH(" + d + "$C$2:$C&\"\",\"(?i)" + s + "\\.com\"))";
    rows.push([g[0], g[1], g[3], "=SUMPRODUCT(" + hit + ")", site("jobsdb"), site("jobthai"), site("jobbkk"), "=D" + r + "-E" + r + "-F" + r + "-G" + r,
      "=MAX(0," + TARGET + "-D" + r + ")", "=IF(D" + r + ">=" + TARGET + ",\"ครบ\",\"\")", g[2], g[4], refPattern(reviewed.skip), refPattern(reviewed.add)]);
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
  for (const c of [11, 13, 14]) tab.getRange(3, c, GROUPS.length, 1).setNumberFormat("@"); // patterns stay text
  tab.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  tab.setFrozenRows(2);
  tab.autoResizeColumns(1, 3);
  tab.hideColumns(13, 2); // hidden so the later label raters are not influenced
}

// ---- Exclude reviewed rows (run markExcluded once from the Apps Script editor) ----
// Repeats leak between training and test data; the others fit none of the 15 groups.
// Doubtful rows are left for the two label raters. Rows are never deleted (COLLECTION_GUIDE.md).
const EXCLUDE = {
  "duplicate of JP-0022 (same text)": "0141",
  "duplicate of JP-0026 (same text)": "0028",
  "duplicate of JP-0034 (same text)": "0037",
  "duplicate of JP-0109 (same text)": "0113",
  "duplicate of JP-0239 (same text)": "0368",
  "duplicate of JP-0240 (same text)": "0243",
  "duplicate of JP-0264 (same text)": "0273",
  "duplicate of JP-0284 (same text)": "0496",
  "duplicate of JP-0341 (same text)": "0351",
  "duplicate of JP-0405 (same posting)": "0407",
  "duplicate of JP-0506 (same posting)": "0547",
  "duplicate of JP-0507 (same posting)": "0546",
  "out of scope (receptionist or customer service)": "0408 0409 0410 0415 0416 0417 0418 0419 0420 0421 0422 0424 0425 0426 0429 0505",
  "out of scope (product or service sales)": "0316 0318 0320 0325 0327 0328 0430 0438 0498",
  "out of scope (electronics assembly)": "0489",
  "out of scope (machine learning engineer)": "0460",
  "no job description": "0431",
};

// Returns [{ row, col, note }] (1-based) for rows not excluded yet; an existing note is kept after the reason.
function excludeNotes(values) {
  const header = values[0].map(String);
  const ref = header.indexOf("posting_ref"), notes = header.indexOf("notes"), title = header.indexOf("job_title");
  if (ref < 0 || notes < 0 || title < 0) throw new Error("แท็บแรกไม่ใช่แท็บข้อมูลประกาศ");
  const reason = {};
  for (const why in EXCLUDE) for (const n of EXCLUDE[why].split(" ")) reason["JP-" + n] = why;
  const out = [];
  values.forEach((r, i) => {
    const why = i > 0 && r[title] && reason[r[ref]];
    const old = String(r[notes] || "").trim();
    if (why && !/^exclude:/i.test(old)) out.push({ row: i + 1, col: notes + 1, note: "exclude: " + why + (old ? " | " + old : "") });
  });
  return out;
}

function markExcluded() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  const todo = excludeNotes(sheet.getDataRange().getValues());
  todo.forEach((t) => sheet.getRange(t.row, t.col).setValue(t.note));
  ss.toast("ใส่ exclude แล้ว " + todo.length + " แถว");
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
