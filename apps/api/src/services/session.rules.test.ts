import assert from "node:assert/strict";
import { test } from "node:test";

import { evidenceLevel, gapStatus, shortCode, skillSource, skillType } from "./session.rules";

test("skill source: picked from the list > found in the text > added by hand", () => {
  const selected = new Set(["Figma"]);
  const extracted = new Set(["Figma", "React"]);
  assert.equal(skillSource("Figma", selected, extracted), "SELECTED");
  assert.equal(skillSource("React", selected, extracted), "EXTRACTED");
  assert.equal(skillSource("Docker", selected, extracted), "ADDED");
});

test("gap status is identified or not identified, never missing", () => {
  assert.equal(gapStatus("React", new Set(["React"])), "IDENTIFIED");
  assert.equal(gapStatus("Docker", new Set(["React"])), "NOT_IDENTIFIED");
});

test("soft skills are COMMUNICATION and BUSINESS", () => {
  assert.equal(skillType("COMMUNICATION"), "SOFT");
  assert.equal(skillType("BUSINESS"), "SOFT");
  assert.equal(skillType("SOFTWARE_TOOL"), "HARD");
});

test("short code matches the database CHECK ^[A-Z0-9]{6}$", () => {
  for (let i = 0; i < 200; i++) assert.match(shortCode(), /^[A-Z0-9]{6}$/);
  assert.equal(shortCode(() => 0.999999), "999999");
});

test("evidence level: best resume section wins, certificate is only a flag (ADR 0016)", () => {
  const c = (projects: number, experience: number, certificates: number) => ({ projects, experience, certificates });
  assert.deepEqual(evidenceLevel(undefined), { level: 1, has_certificate: false });
  assert.deepEqual(evidenceLevel(c(0, 0, 1)), { level: 1, has_certificate: true });
  assert.deepEqual(evidenceLevel(c(2, 0, 0)), { level: 2, has_certificate: false });
  assert.deepEqual(evidenceLevel(c(1, 1, 0)), { level: 3, has_certificate: false });
});
