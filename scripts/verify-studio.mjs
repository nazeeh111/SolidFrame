// SPDX-License-Identifier: AGPL-3.0-only
import assert from "node:assert/strict";

// Independent ASCII STL reader. Opposite directed edges must pair exactly once.
export function verify(text, bounds, volume, euler) {
    const points = Array.from(text.matchAll(/^vertex (.*)$/gm), (m) => m[1].split(" ").map(Number));
    const vertices = new Set(points.map(String)),
        edges = new Set();
    for (const k of [0, 1, 2]) {
        const values = points.map((p) => p[k]);
        assert.equal(Math.min(...values), 0);
        assert.equal(Math.max(...values), bounds[k]);
    }
    let sum = 0;
    for (let i = 0; i < points.length; i += 3) {
        const [a, b, c] = points.slice(i, i + 3);
        for (const [u, v] of [
            [a, b],
            [b, c],
            [c, a],
        ]) {
            const edge = u + "|" + v;
            assert.ok(!edges.has(edge));
            edges.add(edge);
        }
        for (let j = 0; j < 3; j++) {
            const k = (j + 1) % 3,
                l = (j + 2) % 3;
            sum += a[j] * (b[k] * c[l] - b[l] * c[k]);
        }
    }
    for (const edge of edges) assert.ok(edges.has(edge.split("|").reverse().join("|")));
    assert.equal(vertices.size - edges.size / 2 + points.length / 3, euler);
    assert.ok(Math.abs(sum / 6 - volume) < 1e-6);
}
