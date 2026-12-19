// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
import { EquationSystem, ConstraintKind as K } from "../../src/sketch/equations";

test("length and rotation converge together and contradictory edits preserve the solution", () => {
    for (let i = 1; i <= 500; i++) {
        const system = new EquationSystem();
        const length = 1 + ((i * 17) % 233);
        const angle = ((i % 59) - 29) * 0.09;
        // Two segments starting at the origin, a fixed origin and two driving values.
        const ids = system.add_params(
            new Uint8Array(12),
            new Float64Array([0, 0, 1, 0, 0, 0, 11, 0, 0, 0, length, angle]),
        );
        const add = (kind: K, ...keys: number[]) =>
            system.add_constraint(kind, Uint32Array.from(keys, (key) => ids[key]));
        add(K.Fix, 0, 1, 8, 9);
        add(K.Fix, 4, 5, 8, 9);
        add(K.Horizontal, 0, 1, 2, 3);
        add(K.P2PDistance, 4, 5, 6, 7, 10);
        add(K.Angle, 0, 1, 2, 3, 4, 5, 6, 7, 11);
        expect(system.solve(true).result).toBe("Ok");
        const values = system.get_params(ids);
        expect(values[6]).toBeCloseTo(length * Math.cos(angle), 7);
        expect(values[7]).toBeCloseTo(length * Math.sin(angle), 7);
        const bad = add(K.HorizontalDistance, 4, 5, 6, 7, 8);
        expect(system.solve(true).result).toBe("Conflicting");
        expect(system.get_params(ids)).toEqual(values);
        system.remove_constraint(bad);
        expect(system.solve(true).result).toBe("Ok");
        system.free();
    }
});
