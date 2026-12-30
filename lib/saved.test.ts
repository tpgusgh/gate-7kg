import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Airline, Bag } from "./fit.ts";
import { changes, reminder, toSaved } from "./saved.ts";

const load = (n: string) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), "utf8"));
const a: Airline = load("airlines")[0], b: Bag = load("bags")[0];

test("a saved check reports only what really changed", () => {
  const s = toSaved(a, b, "2026-12-30");
  assert.deepEqual(changes(s, a, b), []);
  assert.deepEqual(changes(s, { ...a, weightKg: 5 }, b), ["항공사 규정이 바뀌었어요"]);
  assert.deepEqual(changes(s, a, { ...b, weight: 9 }), ["캐리어 정보가 바뀌었어요"]);
});

test("the reminder rings the evening before, across a year end, in valid lines", () => {
  const ics = reminder("2027-01-01", "짐 확인, 에어아시아", "가\n나", new Date("2026-12-30T01:02:03.456Z"));
  assert.match(ics, /DTSTART:20261231T190000\r\n/);
  assert.match(ics, /DTSTAMP:20261230T010203Z\r\n/);
  assert.ok(ics.replace(/\r\n /g, "").includes("SUMMARY:짐 확인\\, 에어아시아"));
  assert.ok(ics.replace(/\r\n /g, "").includes("DESCRIPTION:가\\n나"));
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
});
