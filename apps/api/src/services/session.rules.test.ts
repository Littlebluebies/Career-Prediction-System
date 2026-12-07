import assert from "node:assert/strict";
import { test } from "node:test";

import { gapStatus, shortCode, skillSource, skillType } from "./session.rules";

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
