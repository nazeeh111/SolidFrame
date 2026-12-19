// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
export const blank = { format: "SolidFrame/1", width: 90, height: 40, depth: 0, cuts: [] };
function check(ok, message) {
    if (!ok) throw Error(message);
}
const mm = (n) => Number.isFinite(n) && n >= 0 && n <= 10000 && Math.round(n * 100) / 100 === n;
const ticks = (n) => Math.round(n * 100);

// The lower left corner is fixed. Coincident endpoints and horizontal/vertical
// constraints leave two driving lengths. Cuts reference the same datum.
export function rebuild(part) {
    const { format, width, height, depth, cuts } = part;
    check(Object.keys(part).sort().join() === "cuts,depth,format,height,width", "Unknown part fields.");

    check(
        format === blank.format && Array.isArray(cuts) && cuts.length <= 12,
        "Expected a SolidFrame/1 file with up to 12 cuts.",
    );
    check(
        [width, height, depth].every(mm) && width > 0 && height > 0,
        "Use positive dimensions up to 10000 mm with at most two decimals.",
    );
    const profile = [
        [0, 0],
        [width, 0],
        [width, height],
        [0, height],
    ];
    const bounds = [width, height, depth].map(ticks);
    for (const cut of cuts) check(Object.keys(cut).sort().join() === "d,h,w,x,y", "Unknown cut fields.");
    const boxes = cuts.map(({ x, y, w, h, d }, i) => {
        check(
            depth > 0 && [x, y, w, h, d].every(mm) && w * h > 0 && d <= depth,
            "Check size and depth of cut " + (i + 1),
        );
        const lo = [ticks(x), ticks(y), d ? ticks(depth) - ticks(d) : 0];
        const hi = [lo[0] + ticks(w), lo[1] + ticks(h), bounds[2]];
        check(
            lo[0] > 0 && lo[1] > 0 && hi[0] < bounds[0] && hi[1] < bounds[1],
            "Cut " + (i + 1) + " needs material on all four sides.",
        );
        return { lo, hi };
    });
    for (const [i, a] of boxes.entries())
        for (const b of boxes.slice(0, i))
            check(
                [0, 1].some((k) => a.hi[k] < b.lo[k] || b.hi[k] < a.lo[k]),
                "Keep cuts separated by a wall.",
            );
    const axes = bounds.map((n, k) =>
        [...new Set([0, n, ...boxes.flatMap((b) => [b.lo[k], b.hi[k]])])].sort((a, b) => a - b),
    );
    const faces = [];
    let volume = 0;
    // Split at every feature plane so adjacent faces share identical vertices.
    function solid(cell) {
        const p = cell.map((v, k) => axes[k][v]);
        return (
            p.every((v, k) => v >= 0 && v < bounds[k]) &&
            !boxes.some((b) => p.every((v, k) => v >= b.lo[k] && v < b.hi[k]))
        );
    }
    for (let x = 0; x < axes[0].length - 1; x++)
        for (let y = 0; y < axes[1].length - 1; y++)
            for (let z = 0; z < axes[2].length - 1; z++) {
                const cell = [x, y, z];
                if (!solid(cell)) continue;
                volume += cell.reduce((v, n, k) => (v * (axes[k][n + 1] - axes[k][n])) / 100, 1);
                for (let k = 0; k < 3; k++)
                    for (const sign of [-1, 1]) {
                        const next = cell.slice();
                        next[k] += sign;
                        if (solid(next)) continue;
                        const normal = [0, 0, 0];
                        normal[k] = sign;
                        const points = [
                            [0, 0],
                            [1, 0],
                            [1, 1],
                            [0, 1],
                        ].map(([u, v]) => {
                            const offset = [];
                            offset[k] = Number(sign > 0);
                            offset[(k + 1) % 3] = u;
                            offset[(k + 2) % 3] = v;
                            return cell.map((n, j) => axes[j][n + offset[j]] / 100);
                        });
                        if (sign < 0) points.reverse();
                        faces.push({ points, normal, cell });
                    }
            }
    return { profile, faces, volume };
}

export function stl({ faces }) {
    check(faces.length, "Extrude before exporting.");
    const lines = ["solid SolidFrame"];
    for (const { normal, points } of faces)
        for (const i of [1, 2]) {
            lines.push("facet normal " + normal.join(" "), "outer loop");
            for (const p of [points[0], points[i], points[i + 1]]) lines.push("vertex " + p.join(" "));
            lines.push("endloop", "endfacet");
        }
    return [...lines, "endsolid SolidFrame", ""].join("\n");
}

export class Timeline {
    #past = [];
    #future = [];
    #current;
    constructor(part = blank) {
        this.commit(part);
    }
    get part() {
        return structuredClone(this.#current);
    }
    get undoable() {
        return this.#past.length > 0;
    }
    get redoable() {
        return this.#future.length > 0;
    }
    commit(part) {
        const candidate = structuredClone(part);
        rebuild(candidate);
        if (JSON.stringify(candidate) === JSON.stringify(this.#current)) return;
        if (this.#current) this.#past.push(this.#current);
        this.#current = candidate;
        this.#future = [];
    }
    undo() {
        if (this.undoable) {
            this.#future.push(this.#current);
            this.#current = this.#past.pop();
        }
    }
    redo() {
        if (this.redoable) {
            this.#past.push(this.#current);
            this.#current = this.#future.pop();
        }
    }
}
