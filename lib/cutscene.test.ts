import { test } from "node:test";
import assert from "node:assert/strict";
import { BELT, buildCutscene, captionAt, FLOOR, GATE, sample } from "./cutscene.ts";

test("a wide bag stops on the rim and leaves on the belt", () => {
  const c = buildCutscene([55, 40, 20], [56, 36, 23], [{ side: "middle", cm: 4 }], null);
  assert.equal(sample(c.bag, 6)[1], FLOOR + 56);
  assert.equal(sample(c.bag, c.length)[0], BELT[0]);
  assert.equal(captionAt(c, 6), "폭이 4cm 커서 걸렸어요");
  assert.match(captionAt(c, 9), /부쳐야/);
});

test("a bag that fits goes down inside and leaves through the gate", () => {
  const c = buildCutscene([55, 40, 20], [55, 40, 20], [], null);
  assert.equal(sample(c.bag, 6)[1], FLOOR);
  assert.equal(sample(c.bag, c.length)[0], GATE[0]);
});

test("sum rule shows the arithmetic and never lifts the bag into a frame", () => {
  const c = buildCutscene([55, 38, 22], null, [], 115);
  assert.equal(captionAt(c, 6), "합치면 115cm, 기준은 115cm예요");
  assert.equal(sample(c.bag, 5)[1], 0);
});

test("a first frame stamped just before the start still has a caption", () => {
  assert.match(captionAt(buildCutscene([55, 40, 20], [55, 40, 20], [], null), -0.01), /탑승구/);
});

test("keys are in time order", () => {
  for (const over of [[], [{ side: "short" as const, cm: 3 }]])
    for (const box of [null, [55, 40, 20] as [number, number, number]])
      for (const track of [buildCutscene([55, 40, 23], box, over, 115)].flatMap((c) => [c.bag, c.camera, c.aim]))
        track.forEach((k, i) => i && assert.ok(k[0] > track[i - 1][0], JSON.stringify(track)));
});
