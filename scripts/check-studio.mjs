import assert from "node:assert/strict";
import { Timeline, blank, rebuild, stl } from "../packages/app/src/plate/model.mjs";
import { verify } from "./verify-studio.mjs";
const timeline = new Timeline();
const stock = { ...blank, depth: 12 };
const hole = { x: 12, y: 10, w: 20, h: 16, d: 0 };
const pocket = { x: 50, y: 4, w: 10, h: 10, d: 5 };
for (const [cuts, volume, euler] of [
    [[], 43200, 2],
    [[hole], 39360, 0],
    [[pocket], 42700, 2],
    [[hole, pocket], 38860, 0],
    [[hole, { ...pocket, d: 0 }], 38160, -2],
]) {
    timeline.commit({ ...stock, cuts });
    verify(stl(rebuild(timeline.part)), [90, 40, 12], volume, euler);
}
timeline.undo();
const before = timeline.part;
for (const edit of [
    { width: 32 },
    { width: NaN },
    { cuts: [hole, hole] },
    { depth: 4 },
    { format: "future" },
]) {
    assert.throws(() => timeline.commit({ ...before, ...edit }));
    assert.deepEqual(timeline.part, before);
}
timeline.redo();
assert.equal(timeline.part.cuts[1].d, 0);
timeline.undo();
timeline.commit({ ...before, width: 100 });
assert.equal(timeline.redoable, false);
verify(stl(rebuild(timeline.part)), [100, 40, 12], 43660, 0);
console.log("Model fixtures passed");
