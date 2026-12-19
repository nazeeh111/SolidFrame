// SPDX-License-Identifier: AGPL-3.0-only
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");

async function run() {
    const browser = await chromium.launch({ channel: "chrome" });
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto("http://127.0.0.1:8184/");
        const launch = () =>
            page
                .locator("chili-home")
                .getByRole("button", { name: "Pocket plate", exact: true })
                .click({ timeout: 120000 });
        await launch();
        const icons = await page.evaluate(() => {
            const paths = [...document.querySelectorAll("#solidframe-icons symbol path")];
            return {
                count: new Set(paths.map((path) => path.parentElement.id)).size,
                empty: paths.filter((path) => !(path.getTotalLength() > 0)).length,
            };
        });
        assert.equal(icons.count, 212);
        assert.equal(icons.empty, 0);
        const dialog = page.locator("dialog[data-plate]");
        const field = (name) => dialog.locator("input[name=" + name + "]");
        const click = (id) => dialog.locator("#" + id).click();
        const expectSize = async (text) =>
            assert.ok((await dialog.locator("output").innerText()).includes(text));
        async function save(id) {
            const [file] = await Promise.all([page.waitForEvent("download"), click(id)]);
            return fs.readFileSync(await file.path(), "utf8");
        }
        await field("depth").fill("12");
        await page.click("#stock button");
        await click("apply");
        await expectSize("39,360");
        await field("width").fill("100");
        await page.click("#stock button");
        await expectSize("44,160");
        await field("width").fill("32");
        await page.click("#stock button");
        assert.match(await page.innerText("#error"), /material/);
        await expectSize("44,160");
        await click("undo");
        await expectSize("39,360");
        const data = await save("save");
        assert.deepEqual(JSON.parse(data), {
            format: "SolidFrame/1",
            width: 90,
            height: 40,
            depth: 12,
            cuts: [{ x: 12, y: 10, w: 20, h: 16, d: 0 }],
        });
        await page.reload();
        await launch();
        await page.setInputFiles("#file", {
            name: "saved.sfpart",
            mimeType: "application/json",
            buffer: Buffer.from(data),
        });
        await dialog.locator("output").filter({ hasText: "39,360" }).waitFor();
        assert.equal(await save("save"), data);
        const mesh = await save("export");
        const { verify } = await import("./verify-studio.mjs");
        verify(mesh, [90, 40, 12], 39360, 0);
        await click("finish");
        await dialog.waitFor({ state: "detached" });
        const result = await page.evaluate(() => {
            const [node] = window.activeDocument.selection.getSelectedNodes();
            return [node.shape.value.checkShape(), node.shape.value.volume(), JSON.parse(node.plateJson)];
        });
        assert.equal(result[0], true);
        assert(Math.abs(result[1] - 39360) < 1e-6);
        assert.deepEqual(result[2], JSON.parse(data));
        // Go through the normal URL importer with the exact saved native bytes.
        const native = await page.evaluate(async () => {
            const doc = window.activeDocument;
            await doc.save();
            return JSON.stringify(doc.serialize());
        });
        const reopened = await browser.newPage();
        reopened.on("pageerror", (e) => errors.push(e.message));
        const url = "http://127.0.0.1:8184/plate.cd";
        await reopened.route(url, (route) =>
            route.fulfill({ contentType: "application/json", body: native }),
        );
        // The global document getter is installed before application startup.
        // The importer requests the model only after the application is ready.
        const [response] = await Promise.all([
            reopened.waitForResponse(url, { timeout: 120000 }),
            reopened.goto("http://127.0.0.1:8184/?model=" + encodeURIComponent(url)),
        ]);
        assert.equal(response.status(), 200);
        assert.equal(await response.text(), native);
        await reopened.waitForFunction(
            () =>
                window.activeDocument?.modelManager.findNode((node) => typeof node.plateJson === "string") !==
                undefined,
            undefined,
            { timeout: 120000 },
        );
        const restored = await reopened.evaluate(() => {
            const doc = window.activeDocument;
            const node = doc.modelManager.findNode((n) => typeof n.plateJson === "string");
            const part = JSON.parse(node.plateJson);
            const original = node.shape.value.volume();
            node.plateJson = JSON.stringify({ ...part, width: 100 });
            const changed = node.shape.value.volume();
            doc.history.undo();
            return [part, original, changed, node.shape.value.volume(), node.shape.value.checkShape()];
        });
        assert.deepEqual(restored[0], JSON.parse(data));
        for (const [i, expected] of [
            [1, 39360],
            [2, 44160],
            [3, 39360],
        ]) {
            assert(Math.abs(restored[i] - expected) < 1e-6);
        }
        assert.equal(restored[4], true);
        assert.deepEqual(errors, []);
        console.log("Chrome round trip passed");
    } finally {
        await browser.close();
    }
}
run();
