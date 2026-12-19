// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
// Numeric keys are part of the persisted .cd format.
export enum ConstraintKind {
    P2PCoincident = 0,
    P2PDistance = 1,
    Equal = 2,
    PointOnLine = 3,
    Horizontal = 4,
    Vertical = 5,
    Parallel = 6,
    Perpendicular = 7,
    P2LDistance = 8,
    Angle = 9,
    Radius = 10,
    EqualLength = 11,
    EqualRadius = 12,
    PointOnCircle = 13,
    Midpoint = 14,
    Symmetric = 15,
    TangentLineCircle = 16,
    TangentCircleCircle = 17,
    HorizontalDistance = 18,
    VerticalDistance = 19,
    HorizontalAlign = 20,
    VerticalAlign = 21,
    Fix = 22,
    PointOnArc = 23,
    EqualArcRadius = 24,
    TangentLineArc = 25,
    TangentArcArc = 26,
    TangentCircleArc = 27,
}
const K = ConstraintKind;
const driven = new Set([
    K.P2PDistance,
    K.P2LDistance,
    K.Angle,
    K.Radius,
    K.HorizontalDistance,
    K.VerticalDistance,
]);

function residual(kind: ConstraintKind, p: number[], internal: boolean) {
    const dx = (i: number, j: number) => p[j] - p[i];
    const dy = (i: number, j: number) => dx(i + 1, j + 1);
    const length = (i: number, j: number) => Math.hypot(dx(i, j), dy(i, j));
    const side = (i: number, j: number, k: number) =>
        (dy(i, j) * dx(i, k) - dx(i, j) * dy(i, k)) / length(i, j);
    const tangent = (i: number, r: number, s: number) => length(0, i) - (internal ? Math.abs(r - s) : r + s);
    switch (kind) {
        case K.P2PCoincident:
        case K.Fix:
            return [dx(0, 2), dy(0, 2)];
        case K.Horizontal:
        case K.HorizontalAlign:
            return [dy(0, 2)];
        case K.Vertical:
        case K.VerticalAlign:
            return [dx(0, 2)];
        case K.HorizontalDistance:
            return [dx(0, 2) - p[4]];
        case K.VerticalDistance:
            return [dy(0, 2) - p[4]];
        case K.P2PDistance:
        case K.PointOnCircle:
            return [length(0, 2) - p[4]];
        case K.Equal:
        case K.Radius:
        case K.EqualRadius:
            return [p[0] - p[1]];
        case K.PointOnLine:
            return [side(2, 4, 0)];
        case K.P2LDistance:
            return [side(2, 4, 0) - p[6]];
        case K.Midpoint:
            return [dx(0, 2) + dx(0, 4), dy(0, 2) + dy(0, 4)];
        case K.Symmetric:
            return [
                side(4, 6, 0) + side(4, 6, 2),
                (dx(0, 2) * dx(4, 6) + dy(0, 2) * dy(4, 6)) / length(4, 6),
            ];
        case K.EqualLength:
        case K.EqualArcRadius:
            return [length(0, 2) - length(4, 6)];
        case K.PointOnArc:
            return [length(0, 2) - length(2, 4)];
        case K.TangentLineCircle:
            return [Math.abs(side(0, 2, 4)) - p[6]];
        case K.TangentLineArc:
            return [Math.abs(side(0, 2, 4)) - length(4, 6)];
        case K.TangentCircleCircle:
            return [tangent(3, p[2], p[5])];
        case K.TangentCircleArc:
            return [tangent(3, p[2], length(3, 5))];
        case K.TangentArcArc:
            return [tangent(4, length(0, 2), length(4, 6))];
        case K.Parallel:
        case K.Perpendicular:
        case K.Angle: {
            const cross = dx(0, 2) * dy(4, 6) - dy(0, 2) * dx(4, 6);
            const dot = dx(0, 2) * dx(4, 6) + dy(0, 2) * dy(4, 6);
            if (!length(0, 2) || !length(4, 6)) return [NaN];
            const a = Math.atan2(cross, dot);
            if (kind === K.Angle) return [Math.atan2(Math.sin(a - p[8]), Math.cos(a - p[8]))];
            // Lines are unoriented. Use the nearest equivalent target modulo π.
            // Unlike a dot product this has a gradient at parallel starts.
            const difference = kind === K.Parallel ? a : a - Math.PI / 2;
            return [difference - Math.PI * Math.round(difference / Math.PI)];
        }
        default:
            throw Error("Unknown sketch constraint");
    }
}

type Row = Map<number, number>;
interface Equation {
    kind: ConstraintKind;
    ids: number[];
    internal: boolean;
}
function dot(a: Row, b: Row) {
    let value = 0;
    for (const [id, x] of a) value += x * (b.get(id) ?? 0);
    return value;
}
function accumulate(a: Row, b: Row, scale: number) {
    if (!scale) return;
    for (const [id, x] of b) a.set(id, (a.get(id) ?? 0) + scale * x);
}

// Solve the linearized equations in their row space. Each new correction
// is perpendicular to earlier rows, leaving free directions undisturbed.
export class EquationSystem {
    private values: Row = new Map();
    private constraints = new Map<number, Equation>();
    private dragged = new Set<number>();
    private sequence = 1;
    add_params(_types: Uint8Array, values: Float64Array) {
        return Uint32Array.from(values, (x) => {
            const id = this.sequence++;
            this.set_param(id, x);
            return id;
        });
    }
    set_param(id: number, value: number) {
        if (!Number.isFinite(value)) throw Error("Non-finite sketch coordinate");
        this.values.set(id, value);
    }
    get_params(ids: Uint32Array) {
        return Float64Array.from(ids, (id) => this.values.get(id) ?? NaN);
    }
    remove_param(id: number) {
        this.values.delete(id);
        this.dragged.delete(id);
    }
    mark_dragged(ids: Uint32Array) {
        for (const id of ids) this.dragged.add(id);
    }
    clear_dragged(ids: Uint32Array) {
        for (const id of ids) this.dragged.delete(id);
    }
    add_constraint(kind: ConstraintKind, params: Uint32Array) {
        const ids = Array.from(params);
        const p = Array.from(this.get_params(params));
        const internal =
            [K.TangentCircleCircle, K.TangentArcArc, K.TangentCircleArc].includes(kind) &&
            Math.abs(residual(kind, p, true)[0]) < Math.abs(residual(kind, p, false)[0]);
        const key = this.sequence++;
        this.constraints.set(key, { kind, ids, internal });
        return key;
    }
    remove_constraint(id: number) {
        this.constraints.delete(id);
    }
    free() {
        this.constraints.clear();
        this.values.clear();
        this.dragged.clear();
    }

    private linearize(values: Row, drag: boolean) {
        const constants = new Set<number>();
        for (const { kind, ids } of this.constraints.values()) {
            if (kind === K.Fix || driven.has(kind))
                for (const id of ids.slice(kind === K.Fix ? -2 : -1)) constants.add(id);
        }
        const weight = (id: number) => (drag && this.dragged.has(id) ? 0.001 : 1);
        const basis: Row[] = [];
        const delta: Row = new Map();
        for (const { kind, ids, internal } of this.constraints.values()) {
            const p = ids.map((id) => values.get(id)!);
            const errors = residual(kind, p, internal);
            const rows = errors.map(() => new Map<number, number>());
            for (let j = 0; j < p.length; j++) {
                const id = ids[j];
                if (constants.has(id)) continue;
                const x = p[j],
                    h = 1e-6 * Math.max(1, Math.abs(x));
                p[j] = x + h;
                const plus = residual(kind, p, internal);
                p[j] = x - h;
                const minus = residual(kind, p, internal);
                p[j] = x;
                rows.forEach((row, i) => {
                    let change = plus[i] - minus[i];
                    // Central differences can straddle the angular branch cut.
                    const period =
                        kind === K.Angle
                            ? 2 * Math.PI
                            : kind === K.Parallel || kind === K.Perpendicular
                              ? Math.PI
                              : 0;
                    if (period) change -= Math.round(change / period) * period;
                    let slope = change / (2 * h);
                    if (Math.abs(slope) < 1e-10 && Math.abs(plus[i] - errors[i]) > h * 0.5)
                        slope = (plus[i] - errors[i]) / h;
                    if (slope) row.set(id, (row.get(id) ?? 0) + slope * weight(id));
                });
            }
            rows.forEach((row, i) => {
                const rhs = -errors[i] - dot(row, delta);
                for (const q of basis) accumulate(row, q, -dot(row, q));
                const norm = Math.sqrt(dot(row, row));
                if (norm < 1e-8) return;
                for (const [id, v] of row) row.set(id, v / norm);
                basis.push(row);
                accumulate(delta, row, rhs / norm);
            });
        }
        for (const [id, v] of delta) delta.set(id, v * weight(id));
        return { delta, dofs: values.size - constants.size - basis.length };
    }
    dofs() {
        return this.linearize(this.values, false).dofs;
    }
    private error(values: Row, reference?: Row) {
        let total = 0;
        for (const { kind, ids, internal } of this.constraints.values()) {
            // Measure rotations by arc travel in model units. Freeze the lever
            // arm across trial steps so shortening a line cannot buy a better score.
            let weight = 1;
            if (reference && (kind === K.Angle || kind === K.Parallel || kind === K.Perpendicular)) {
                for (const j of [0, 4]) {
                    const dx = reference.get(ids[j + 2])! - reference.get(ids[j])!;
                    const dy = reference.get(ids[j + 3])! - reference.get(ids[j + 1])!;
                    weight = Math.max(weight, dx * dx + dy * dy);
                }
            }
            for (const v of residual(
                kind,
                ids.map((id) => values.get(id)!),
                internal,
            ))
                total += weight * v * v;
        }
        return total;
    }
    solve(fine: boolean) {
        let current = this.values;
        let error = this.error(current);
        const tolerance = fine ? 1e-20 : 1e-14;
        for (let i = 0; i < (fine ? 48 : 16) && error > tolerance; i++) {
            const { delta } = this.linearize(current, true);
            const score = this.error(current, current);
            let improved = false;
            for (let factor = 1; factor >= 1 / 1024; factor /= 2) {
                const trial = new Map(current);
                accumulate(trial, delta, factor);
                if (this.error(trial, current) < score) {
                    current = trial;
                    error = this.error(current);
                    improved = true;
                    break;
                }
            }
            if (!improved) break;
        }
        if (!(error <= tolerance)) return { result: "Conflicting" };
        // Propagate exact datum coordinates through coincident endpoints.
        // A residual near zero still leaves tiny gaps in downstream wires.
        const pinned = new Map<number, number>();
        const links = new Map<number, number[]>();
        for (const { kind, ids } of this.constraints.values()) {
            if (kind === K.Fix) {
                pinned.set(ids[0], current.get(ids[2])!);
                pinned.set(ids[1], current.get(ids[3])!);
            }
            if (kind === K.P2PCoincident) {
                for (let i = 0; i < 4; i++) {
                    const neighbors = links.get(ids[i]) ?? [];
                    neighbors.push(ids[(i + 2) % 4]);
                    links.set(ids[i], neighbors);
                }
            }
        }
        const exact = new Map(current);
        for (const [id, value] of pinned) {
            exact.set(id, value);
            for (const neighbor of links.get(id) ?? []) {
                if (!pinned.has(neighbor)) pinned.set(neighbor, value);
            }
        }
        this.values = this.error(exact) <= tolerance ? exact : current;
        return { result: "Ok" };
    }
}
