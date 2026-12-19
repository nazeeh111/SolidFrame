// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Plane } from "@chili3d/core";
import { SketchSolver } from "../../src/sketch/solver";

test("the archived rectangle keeps its constraint IDs and drives width after reopen", () => {
    const file = resolve(import.meta.dirname, "../../../../docs/presentation/rectangle-extrusion.cd");
    const document = JSON.parse(readFileSync(file, "utf8"));
    const data = JSON.parse(document.models.nodes[1].dataJson);
    const solver = new SketchSolver(Plane.XY, data);
    expect(solver.dofs()).toBe(1);
    expect(solver.setDatumSource(10, 125).isOk).toBe(true);
    expect(solver.solve(true).result).toBe("Ok");
    const copy = new SketchSolver(Plane.XY, JSON.parse(JSON.stringify(solver.toData())));
    try {
        expect(copy.entity(1)!.params[2]).toBeCloseTo(125, 8);
        expect(copy.entity(1)!.params[1]).toBeCloseTo(40, 8);
        expect(copy.entity(4)!.params.slice(0, 2)).toEqual([0, 0]);
        expect(copy.toData().constraints.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    } finally {
        copy.dispose();
        solver.dispose();
    }
});
