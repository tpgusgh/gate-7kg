import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkSize, type Airline } from "./fit.ts";
import { planeRule, readTicket } from "./flight.ts";

const airlines: Airline[] = JSON.parse(readFileSync(new URL("../data/airlines.json", import.meta.url), "utf8"));
const read = (t: string) => readTicket(t, airlines).map((f) => [f.code, f.airline, f.kind]);

test("reads a flight number however it is typed", () => {
  for (const t of ["KE713", "ke 713", "KE-0713", " 편명:KE713편 "]) assert.deepEqual(read(t), [["KE713", "korean-air", null]], t);
  assert.deepEqual(read("7c1101"), [["7C1101", "jeju-air", null]]);
  assert.deepEqual(read("제주항공 타고 가요"), [["제주항공", "jeju-air", null]]);
});

test("reads every leg and its plane from a booking text", () => {
  const text = "홍길동 HONG/GILDONG 예약번호 AB12CD\n1. OZ102 ICN 09:00 - NRT 11:20\n기종 A350-900\n2027-01-15 수하물 23kg\n2. NH 1831 HND 13:00\nAircraft: DHC-8-400\n";
  assert.deepEqual(read(text), [["OZ102", "asiana", "wide"], ["NH1831", "ana", "small"]]);
  assert.deepEqual(read("TW201 Boeing 737-800"), [["TW201", "tway-air", "narrow"]]);
});

test("a codeshare follows the airline that flies, even one we do not cover", () => {
  assert.deepEqual(read("KE5741\n실제 운항사: 진에어"), [["KE5741", "jin-air", null]]);
  assert.deepEqual(read("KE5741 (진에어 운항)"), [["KE5741", "jin-air", null]]);
  assert.deepEqual(read("KE5001 Operated by Delta Air Lines"), [["KE5001", null, null]]);
});

test("unknown airlines and plain words are not guessed", () => {
  assert.deepEqual(read("DL27"), [["DL27", null, null]]);
  assert.deepEqual(read("내일 여행 가요 23kg 09:30"), []);
  assert.deepEqual(read(""), []);
});

test("small planes tighten the rule only where the airline publishes one", () => {
  const ana = airlines.find((a) => a.slug === "ana")!, ke = airlines.find((a) => a.slug === "korean-air")!;
  assert.equal(checkSize([55, 40, 20], ana).fits, true);
  assert.equal(checkSize([55, 40, 20], planeRule(ana, "small")).fits, false);
  assert.equal(planeRule(ke, "small"), ke);
});
