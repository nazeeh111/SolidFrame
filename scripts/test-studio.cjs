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
        await page.goto("http://127.0.0.1:8184/" + (process.env.STUDIO_PATH || "studio.html"));
        const field = (name) => page.locator("input[name=" + name + "]");
        const click = (id) => page.click("#" + id);
        const expectSize = async (text) => assert.ok((await page.innerText("output")).includes(text));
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
        await page.setInputFiles("#file", {
            name: "saved.sfpart",
            mimeType: "application/json",
            buffer: Buffer.from(data),
        });
        await page.waitForFunction(() => document.querySelector("output").value.includes("39,360"));
        assert.equal(await save("save"), data);
        const mesh = await save("export");
        const { verify } = await import("./verify-studio.mjs");
        verify(mesh, [90, 40, 12], 39360, 0);
        assert.deepEqual(errors, []);
        console.log("Chrome round trip passed");
    } finally {
        await browser.close();
    }
}
run();
