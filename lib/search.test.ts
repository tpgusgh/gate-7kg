import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Airline, Bag } from "./fit.ts";
import { matches } from "./search.ts";

const load = (n: string) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), "utf8"));
const bags = (q: string) => (load("bags") as Bag[]).filter((b) => matches(`${b.brand} ${b.name} ${b.alias}`, q)).map((b) => b.slug);
const airlines = (q: string) => (load("airlines") as Airline[]).filter((a) => matches(`${a.name} ${a.alias}`, q)).map((a) => a.slug);

test("finds by Korean, English, spacing and half-typed names", () => {
  assert.deepEqual(airlines("대하"), ["korean-air"]);
  assert.deepEqual(airlines("Korean Air"), ["korean-air"]);
  assert.deepEqual(airlines("티웨이"), ["tway-air"]);
  assert.deepEqual(airlines("jal"), ["japan-airlines"]);
  assert.deepEqual(bags("리모와 S"), bags("rimowa s"));
  assert.ok(bags("샘소나이트 clite").includes("samsonite-c-lite-55"));
  assert.ok(bags("아메리칸 투어리스터").length >= 9);
});

test("empty query shows all, nonsense shows none", () => {
  assert.equal(bags("  ").length, load("bags").length);
  assert.deepEqual(bags("없는가방"), []);
});
