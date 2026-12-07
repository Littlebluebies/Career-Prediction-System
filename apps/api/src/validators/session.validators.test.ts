import assert from "node:assert/strict";
import { test } from "node:test";

import { HttpError } from "../middlewares/error.middleware";
import * as v from "./session.validators";

const rejects = (fn: () => unknown, status = 400) =>
  assert.throws(fn, (e: unknown) => e instanceof HttpError && e.status === status);

test("createSession needs consent and a major", () => {
  assert.deepEqual(v.createSession({ consent: true, major_id: 3 }), { majorId: 3 });
  rejects(() => v.createSession({ consent: false, major_id: 3 }));
  rejects(() => v.createSession({ consent: true, major_id: "3" }));
});

test("profile allows 1-3 known career families", () => {
  assert.deepEqual(v.profile({ gender: "FEMALE", target_families: ["CF10", "CF10", "CF02"] }), {
    gender: "FEMALE",
    targetFamilies: ["CF10", "CF02"],
  });
  rejects(() => v.profile({ gender: "FEMALE", target_families: [] }));
  rejects(() => v.profile({ gender: "FEMALE", target_families: ["CF01", "CF02", "CF03", "CF04"] }));
  rejects(() => v.profile({ gender: "FEMALE", target_families: ["CF16"] }));
  rejects(() => v.profile({ gender: "X", target_families: ["CF01"] }));
});

test("resume text is the free-text fields only, never the picked skills", () => {
  const { content, text } = v.resume({
    content: { skills_text: " Premiere ", selected_skills: ["Figma"], projects: ["Short film"], certificates: [] },
  });
  assert.equal(text, "Premiere\nShort film");
  assert.deepEqual(content.selected_skills, ["Figma"]);
  assert.deepEqual(content.experience, []);
  rejects(() => v.resume({ content: {} }));
  rejects(() => v.resume({ content: { skills_text: "x".repeat(v.MAX_RESUME_TEXT + 1) } }));
  rejects(() => v.resume({ content: { projects: "not a list" } }));
});

test("task events", () => {
  assert.deepEqual(v.taskEvent("2", { event: "start" }), { taskNo: 2, event: "start", success: null });
  assert.deepEqual(v.taskEvent("4", { event: "finish", success: true }), { taskNo: 4, event: "finish", success: true });
  rejects(() => v.taskEvent("5", { event: "start" }));
  rejects(() => v.taskEvent("1", { event: "finish" }));
});

test("survey scores are 1-5 and items do not repeat", () => {
  assert.deepEqual(v.survey({ answers: [{ item_no: 1, score: 5 }], comment: "  " }), {
    answers: [{ itemNo: 1, score: 5 }],
    comment: null,
  });
  rejects(() => v.survey({ answers: [{ item_no: 1, score: 6 }] }));
  rejects(() => v.survey({ answers: [{ item_no: 1, score: 3 }, { item_no: 1, score: 4 }] }));
});

test("session id must be a UUID", () => {
  assert.equal(v.sessionId("3F2504E0-4F89-41D3-9A0C-0305E82C3301"), "3f2504e0-4f89-41d3-9a0c-0305e82c3301");
  rejects(() => v.sessionId("abc"), 401);
  rejects(() => v.sessionId(undefined), 401);
});
