import assert from "node:assert/strict";
import { test } from "node:test";

import { hashPassword, issueToken, LoginLimiter, toCsv, TOKEN_TTL_MS, verifyPassword, verifyToken } from "./researcher.auth";

test("password hash round-trip; wrong password and malformed hash fail", () => {
  const stored = hashPassword("s3cret");
  assert.match(stored, /^scrypt:[0-9a-f]{32}:[0-9a-f]{64}$/);
  assert.equal(verifyPassword("s3cret", stored), true);
  assert.equal(verifyPassword("wrong", stored), false);
  assert.equal(verifyPassword("s3cret", "plain-text"), false);
});

test("token is valid until it expires and only with the same secret", () => {
  const now = 1_000_000;
  const { token } = issueToken("k1", now);
  assert.equal(verifyToken("k1", token, now + 1000), true);
  assert.equal(verifyToken("k2", token, now + 1000), false);
  assert.equal(verifyToken("k1", token, now + TOKEN_TTL_MS + 1), false);
  const [exp, sig] = token.split(".");
  assert.equal(verifyToken("k1", `${Number(exp) + 999999}.${sig}`, now), false); // extended expiry
  assert.equal(verifyToken("k1", "garbage", now), false);
});

test("login limiter blocks after 5 failures and resets after the window", () => {
  const l = new LoginLimiter();
  for (let i = 0; i < 5; i++) l.fail("ip", 0);
  assert.equal(l.blocked("ip", 1), true);
  assert.equal(l.blocked("ip", LoginLimiter.WINDOW_MS + 1), false);
  l.fail("ip2", 0);
  l.succeed("ip2");
  assert.equal(l.blocked("ip2", 1), false);
});

test("csv escapes commas, quotes and new lines and starts with a BOM", () => {
  const csv = toCsv([{ a: 'say "hi"', b: "x,y", c: null }, { a: "line\nbreak", b: 2, c: true }], ["a", "b", "c"]);
  assert.equal(csv, '﻿a,b,c\r\n"say ""hi""","x,y",\r\n"line\nbreak",2,true\r\n');
});
