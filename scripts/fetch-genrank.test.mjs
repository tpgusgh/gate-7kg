import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, weekIsFinal } from "./fetch-genrank.mjs";

const data = () => ({
  week_start: "2026-12-27",
  question: { slug: "q", text: "?", categories: ["c"] },
  models: [{ model_id: "m1", name: "One" }, { model_id: "m2", name: "Two" }],
  responses: [{ model_id: "m1", entities: [{ slug: "bag-a" }] }, { model_id: "m2", entities: [] }],
  entities: [{ id: "1", slug: "bag-a" }, { id: "2", slug: "bag-a-long" }],
  cells_4w: { from_week: "2026-12-06", cells: [
    { entity_id: "1", model_id: "m1", trials: 4, mentions: 2 },
    { entity_id: "2", model_id: "m1", trials: 4, mentions: 1 },
    { entity_id: "2", model_id: "m2", trials: 4, mentions: 1 },
  ] },
});
const bags = [{ slug: "a", genrank: ["bag-a", "bag-a-long"] }, { slug: "b", genrank: ["other"] }];

test("two spellings of one product are not counted twice", () => {
  const s = summarize(data(), bags);
  assert.equal(s.trials, 8);
  assert.deepEqual(s.products.a, { mentions: 3, pages: ["bag-a-long", "bag-a"], models: ["One", "Two"], thisWeek: ["One"] });
  assert.equal(s.products.b.mentions, 0);
});

test("empty answers throw instead of replacing last week's file", () => {
  assert.throws(() => summarize({ ...data(), responses: [] }, bags));
  assert.throws(() => summarize({}, bags));
  assert.throws(() => summarize(data(), [bags[1]]));
});

test("a failed manual re-run does not block a completed week, a running one does", () => {
  const run = (trigger_type, status) => ({ week_start: "w", trigger_type, status });
  assert.equal(weekIsFinal([run("manual", "failed"), run("scheduled", "completed")], "w"), true);
  assert.equal(weekIsFinal([run("scheduled", "running"), run("scheduled", "completed")], "w"), false);
  assert.equal(weekIsFinal([], "w"), false);
});
