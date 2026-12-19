// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
import { Timeline, rebuild, stl } from "./model.mjs";
export function editPlate(initial, submit) {
    return new Promise((resolve) => {
        const dialog = document.createElement("dialog");
        dialog.style.cssText =
            "width:94vw;height:90dvh;border:0;border-radius:10px;padding:0;background:#edf2f6";
        dialog.setAttribute("aria-label", "Pocket plate");
        dialog.dataset.plate = "true";
        const host = document.createElement("div");
        const root = host.attachShadow({ mode: "open" });
        root.innerHTML = `<style>* {
    box-sizing: border-box;
}
:host { display:block;
    margin: 0;
    font: 14px system-ui;
    color: #223548;
    background: #edf2f6;
}
header,
nav,
footer,
label {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}
header {
    background: #152c3f;
    color: #bfced9;
    padding: 12px 20px;
}
strong {
    font-size: 19px;
    letter-spacing: -0.6px;
    color: white;
    margin-right: 6px;
}
nav {
    margin-left: auto;
}
button,
input,
select {
    border: 1px solid #c6d1da;
    background: white;
    color: #1c364b;
    border-radius: 6px;
    padding: 7px 11px;
    font: inherit;
}
button {
    cursor: pointer;
    font-weight: 550;
}
button:hover {
    background: #def1fb;
}
button:disabled {
    opacity: 0.55;
    cursor: default;
}
.primary,
#export {
    background: #006d66;
    border-color: #006d66;
    color: white;
}
.primary:hover,
#export:hover {
    background: #00534f;
}
main {
    display: grid;
    grid-template-columns: 290px 1fr;
    height: calc(90dvh - 70px);
}
aside {
    background: white;
    padding: 0 20px 16px;
    overflow: auto;
    border-right: 1px solid #ccd7e1;
}
h2 {
    font-size: 15px;
    margin: 20px 0 10px;
}
p,
a,
footer {
    font-size: 13px;
    color: #45627a;
    line-height: 1.55;
}
label,
footer {
    justify-content: space-between;
}
input {
    width: 114px;
    text-align: right;
    font-variant-numeric: tabular-nums;
}
label,
select {
    margin-bottom: 6px;
}
select {
    width: 100%;
}
#reset {
    margin-top: 10px;
}
#error {
    color: #ac3226;
}
section {
    min-width: 0;
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr auto;
    padding: 18px;
    background: radial-gradient(#cdd8e1 1px, transparent 1px) 0 0/20px 20px;
}
canvas {
    width: 100%;
    height: 100%;
    min-height: 0;
    touch-action: none;
    cursor: grab;
}
output {
    font-weight: 650;
}
@media (max-width: 760px) {
    main {
        height: auto;
        display: flex;
        flex-direction: column-reverse;
    }
    section {
        height: 42dvh;
        position: sticky;
        top: 0;
        background-color: #edf2f6;
        padding: 8px;
    }
    header,
    nav {
        gap: 4px;
        padding: 6px;
        margin: 0;
    }
    button {
        padding: 6px;
        font-size: 13px;
    }
}
</style><header>
        <img src="favicon.svg" width="28" alt="" /><strong>SolidFrame</strong> Pocket plate
        <nav>
            <button id="undo">Undo</button><button id="redo">Redo</button> <button id="open">Open</button
            ><input hidden id="file" type="file" accept=".sfpart" /> <button id="save">Save .sfpart</button
            ><button id="export">Export STL</button>
        <button id="finish" class="primary">Apply to document</button><button id="cancel">Cancel</button></nav>
    </header>
    <main>
        <aside>
            <h2>01　XY sketch</h2>
            <p>Fixed origin · horizontal & vertical<br />Fully constrained rectangle</p>
            <form id="stock">
                <label>Width<input name="width" /></label><label>Height<input name="height" /></label>
                <h2>02　Extrude</h2>
                <label>Depth<input name="depth" placeholder="Sketch only" /></label>
                <button class="primary">Apply dimensions</button>
            </form>
            <h2>03　Cut from top</h2>
            <select id="feature" aria-label="Cut feature"></select>
            <form id="cut">
                <label>Left offset<input name="x" value="12" /></label
                ><label>Bottom offset<input name="y" value="10" /></label>
                <label>Width<input name="w" value="20" /></label
                ><label>Height<input name="h" value="16" /></label>
                <label>Depth<input name="d" placeholder="Through" /></label>
                <button class="primary" id="apply">Add cut</button
                ><button type="button" id="remove">Remove</button>
            </form>
            <button id="reset">Discard draft</button>
            <p id="error" role="alert"></p>
            </aside>
        <section>
            <div>
                <button id="iso">Isometric</button> <button id="top">Top</button>
                <button id="front">Front</button>
            </div>
            <canvas aria-label="Orthographic model preview"></canvas>
            <footer><output></output><span>mm　·　Drag to orbit</span></footer>
        </section>
    </main>
    `;
        dialog.append(host);
        dialog.addEventListener("keydown", (e) => e.stopPropagation());
        document.body.append(dialog);
        const history = new Timeline(initial);
        const $ = (id) => root.getElementById(id);
        const canvas = root.querySelector("canvas"),
            ctx = canvas.getContext("2d");
        let yaw = -1,
            pitch = 0.6;
        const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
        function render() {
            const { width: w, height: h, depth: d } = history.part;
            const { faces, profile, volume } = rebuild(history.part);
            root.querySelector("output").value =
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
                ctx.fillStyle = ctx.strokeStyle = f.normal[2]
                    ? "#a6ded9"
                    : f.normal[0]
                      ? "#428a95"
                      : "#69b8b7";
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
                ...part.cuts.map(
                    (c, i) => new Option("Cut " + (i + 1) + " · " + (c.d ? c.d + " mm" : "through"), i),
                ),
            );
            select();
            $("undo").disabled = !history.undoable;
            $("redo").disabled = !history.redoable;
            $("finish").disabled = $("export").disabled = $("apply").disabled = !part.depth;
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
        const resize = new ResizeObserver(render);
        resize.observe(canvas);
        let pending = false;
        dialog.oncancel = (e) => {
            if (pending) e.preventDefault();
        };
        dialog.onclose = () => {
            resize.disconnect();
            dialog.remove();
            resolve(true);
        };
        $("cancel").onclick = () => {
            if (!pending) dialog.close();
        };
        $("finish").onclick = async () => {
            if (pending) return;
            pending = true;
            host.inert = true;
            try {
                await submit(history.part);
                dialog.close();
            } catch (error) {
                $("error").textContent = error.message;
            } finally {
                pending = false;
                host.inert = false;
            }
        };
        dialog.showModal();
        refresh();
    });
}
