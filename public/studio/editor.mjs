// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
import { Timeline, rebuild, stl } from "./model.mjs";
const history = new Timeline();
const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas"),
    ctx = canvas.getContext("2d");
let yaw = -1,
    pitch = 0.6;
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
function render() {
    const { width: w, height: h, depth: d } = history.part;
    const { faces, profile, volume } = rebuild(history.part);
    document.querySelector("output").value =
        [w, h, d].join(" × ") +
        " mm　 " +
        volume.toLocaleString("en-US", { maximumFractionDigits: 6 }) +
        " mm³";
    const W = canvas.clientWidth,
        H = canvas.clientHeight;
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    const a = d ? yaw : -Math.PI / 2,
        b = d ? pitch : Math.PI / 2;
    const right = [-Math.sin(a), Math.cos(a), 0],
        up = [-Math.cos(a) * Math.sin(b), -Math.sin(a) * Math.sin(b), Math.cos(b)];
    const eye = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
    const span = (v) => dot(v.map(Math.abs), [w, h, d]);
    const scale = 0.79 * Math.min(W / span(right), H / span(up));
    function project([x, y, z = 0]) {
        const p = [x - w / 2, y - h / 2, z - d / 2];
        return [W / 2 + scale * dot(right, p), H / 2 - scale * dot(up, p)];
    }
    function path(points) {
        ctx.beginPath();
        points.forEach((p) => ctx.lineTo(...project(p)));
        ctx.closePath();
    }
    ctx.strokeStyle = "#174656";
    if (!d) {
        path(profile);
        ctx.fillStyle = "#c4ede8";
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#163f53";
        ctx.font = "bold 14px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(w + " mm", W / 2, H / 2 - (h * scale) / 2 - 10);
        ctx.fillText(h + " mm", W / 2, H / 2 + 5);
        return;
    }
    // Along any viewing ray the grid indices change monotonically.
    const visible = faces
        .filter((f) => dot(f.normal, eye) > 1e-9)
        .sort((a, b) => dot(a.cell, eye) - dot(b.cell, eye));
    const edges = new Map();
    for (const f of visible) {
        f.edges = f.points.map((p, i) => {
            const q = f.points[(i + 1) % 4],
                key = [String(p), String(q)].sort().join("|");
            const previous = edges.get(key);
            edges.set(key, previous && dot(previous, f.normal) === 1 ? null : f.normal);
            return [key, p, q];
        });
    }
    for (const f of visible) {
        path(f.points);
        ctx.fillStyle = ctx.strokeStyle = f.normal[2] ? "#a6ded9" : f.normal[0] ? "#428a95" : "#69b8b7";
        ctx.stroke();
        ctx.fill();
        ctx.strokeStyle = "#1a4856";
        for (const [key, p, q] of f.edges)
            if (edges.get(key)) {
                ctx.beginPath();
                ctx.moveTo(...project(p));
                ctx.lineTo(...project(q));
                ctx.stroke();
            }
    }
}
function fill(id, data) {
    for (const input of $(id).querySelectorAll("input")) input.value = data[input.name] || "";
}
function select() {
    const cut = history.part.cuts[Number($("feature").value)];
    fill("cut", cut ?? { x: 12, y: 10, w: 20, h: 16 });
    $("remove").hidden = !cut;
    $("apply").textContent = cut ? "Update cut" : "Add cut";
}
function refresh() {
    const part = history.part;
    fill("stock", part);
    $("feature").replaceChildren(
        new Option("New rectangle", "-1"),
        ...part.cuts.map((c, i) => new Option("Cut " + (i + 1) + " · " + (c.d ? c.d + " mm" : "through"), i)),
    );
    select();
    $("undo").disabled = !history.undoable;
    $("redo").disabled = !history.redoable;
    $("export").disabled = $("apply").disabled = !part.depth;
    $("error").textContent = "";
    render();
}
function edit(fn) {
    try {
        const p = history.part;
        fn(p);
        history.commit(p);
        refresh();
    } catch (e) {
        $("error").textContent = e.message;
    }
}
function read(form) {
    return Object.fromEntries(
        [...new FormData(form)].map(([k, v]) => [
            k,
            v === "" && ["d", "depth"].includes(k) ? 0 : /^\d+(\.\d+)?$/.test(v) ? Number(v) : NaN,
        ]),
    );
}
$("stock").onsubmit = (e) => {
    e.preventDefault();
    edit((p) => Object.assign(p, read(e.target)));
};
$("feature").onchange = select;
$("cut").onsubmit = (e) => {
    e.preventDefault();
    edit((p) => {
        const i = Number($("feature").value);
        p.cuts[i < 0 ? p.cuts.length : i] = read(e.target);
    });
};
$("remove").onclick = () => edit((p) => p.cuts.splice(Number($("feature").value), 1));
$("reset").onclick = refresh;
for (const key of ["undo", "redo"])
    $(key).onclick = () => {
        history[key]();
        refresh();
    };
function download(name, data) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([data]));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
$("save").onclick = () => download("part.sfpart", JSON.stringify(history.part, null, 2));
$("export").onclick = () => download("part.stl", stl(rebuild(history.part)));
$("open").onclick = () => $("file").click();
$("file").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    try {
        if (file.size > 100000) throw Error();
        history.commit(JSON.parse(await file.text()));
        refresh();
    } catch {
        $("error").textContent = "Invalid part file. Current model retained.";
    }
};
for (const [key, angles] of Object.entries({
    iso: [-1, 0.6],
    top: [-Math.PI / 2, Math.PI / 2],
    front: [-Math.PI / 2, 0],
}))
    $(key).onclick = () => {
        [yaw, pitch] = angles;
        render();
    };
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
        yaw -= e.movementX * 0.01;
        pitch = Math.max(-1.57, Math.min(1.57, pitch + e.movementY * 0.01));
        render();
    }
};
new ResizeObserver(render).observe(canvas);
refresh();
