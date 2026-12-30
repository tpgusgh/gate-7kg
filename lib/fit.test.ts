import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { judge, type Airline, type Bag } from "./fit.ts";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), "utf8"));
const bags: Bag[] = load("bags");
const airlines: Airline[] = load("airlines");
const run = (b: string, a: string) =>
  judge(bags.find((x) => x.slug === b)!, airlines.find((x) => x.slug === a)!);

test("fits closed, too deep when expanded", () => {
  const r = run("samsonite-c-lite-55", "jeju-air");
  assert.equal(r.verdict, "closed-only");
  assert.equal(r.size!.tight, true);
  assert.deepEqual(r.expanded!.over, [{ side: "short", cm: 3 }]);
  assert.equal(r.leftKg, 7.9);
});

test("too wide for AirAsia", () => {
  assert.deepEqual(run("samsonite-c-lite-55", "airasia").size!.over, [{ side: "middle", cm: 4 }]);
});

test("either rule is enough for Korean Air, both are needed for Air Busan", () => {
  assert.equal(run("samsonite-minter-55", "korean-air").verdict, "fits");
  assert.equal(run("samsonite-minter-55", "air-busan").verdict, "too-big");
});

test("side order does not matter", () => {
  const bag = bags[0];
  const air = airlines.find((a) => a.slug === "airasia")!;
  const turned = { ...air, box: [air.box![2], air.box![0], air.box![1]] as [number, number, number] };
  assert.deepEqual(judge(bag, turned), judge(bag, air));
});

test("missing size is unknown, missing weight stays null", () => {
  const r = judge({ ...bags[0], dims: null, weight: null }, airlines[0]);
  assert.equal(r.verdict, "unknown");
  assert.equal(r.leftKg, null);
});

test("a bag heavier than the limit goes negative for the page to flag", () => {
  assert.ok(judge({ ...bags[0], weight: 11 }, airlines[0]).leftKg! < 0);
});

test("every hand-checked record has an official source and date", () => {
  for (const r of [...bags, ...airlines]) {
    assert.match(r.source, /^https:\/\//, r.slug);
    assert.match(r.checkedAt, /^\d{4}-\d\d-\d\d$/, r.slug);
  }
  for (const list of [bags, airlines]) assert.equal(new Set(list.map((x) => x.slug)).size, list.length);
});

test("every suitcase has a 3D model file", () => {
  for (const b of bags) assert.ok(existsSync(new URL(`../public/models/${b.shape}.glb`, import.meta.url)), b.slug);
});
