// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

const assert = require("node:assert/strict");
const { mkdirSync } = require("node:fs");
const axe = require("axe-core");
const { chromium } = require("playwright-core");

const output = "build/spacing";
const root = "dialog[data-fabrication-dialog]";

async function test() {
    mkdirSync(output, { recursive: true });
    const browser = await chromium.launch({ channel: "chrome" });
    const page = await browser.newPage({ locale: "en-US", reducedMotion: "reduce" });
    const opener = page.locator("chili-home").getByRole("button", { name: "Create mechanical part" });
    const dialog = page.locator(root);
    const field = (name) => dialog.locator(`input[name="${name}"]`);
    const suggest = dialog.getByRole("button", { name: "Use suggested spacing" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
        await page.goto("http://127.0.0.1:8184/");
        await opener.waitFor({ timeout: 120_000 });
        await opener.press("Enter");
        await dialog.locator("select").selectOption("bracket");
        await field("horizontal.columns").fill("3");
        await field("vertical.rows").fill("3");
        await field("width").fill("9");
        assert.equal(await suggest.count(), 0);
        assert.match(await dialog.getByRole("alert").innerText(), /26 mm/);
        await field("vertical.columns").fill("4");
        await field("vertical.pitchX").fill("20");
        await field("vertical.columns").fill("");
        await field("vertical.pitchX").fill("");
        await field("vertical.enabled").press("Space");
        assert.equal(await field("vertical.columns").inputValue(), "4");
        assert.equal(await field("vertical.pitchX").inputValue(), "20");
        assert.match(await dialog.getByRole("status").innerText(), /last valid values/);
        await field("vertical.enabled").press("Space");
        assert(await field("vertical.pitchX").isEnabled());
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "detached" });
        assert(await opener.evaluate((el) => el === document.activeElement));
        await opener.press("Enter");
        assert.equal(await field("width").inputValue(), "100");
        await dialog.locator("select").selectOption("bracket");
        await field("horizontal.columns").fill("3");
        await field("vertical.rows").fill("3");
        assert.equal(await field("horizontal.pitchX").inputValue(), "60");
        assert.equal(await field("vertical.pitchY").inputValue(), "30");
        assert.equal(await dialog.locator("aside circle").count(), 12);
        await page.evaluate(axe.source);
        for (const width of [320, 390, 768, 1440]) {
            await page.setViewportSize({ width, height: width >= 768 ? 960 : 790 });
            await dialog.locator("aside h3").evaluate((el) => el.scrollIntoView({ block: "start" }));
            await suggest.focus();
            await page.screenshot({ path: `${output}/proposal-${width}.png` });
            const overflow = await dialog.evaluate((el) =>
                [el, el.querySelector("form"), el.querySelector("aside").parentElement].some(
                    (node) => node.scrollWidth > node.clientWidth + 1,
                ),
            );
            assert.equal(overflow, false, `horizontal overflow at ${width}px`);
            const violations = await page.evaluate(async (selector) => {
                const result = await window.axe.run(document.querySelector(selector), {
                    runOnly: {
                        type: "tag",
                        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
                    },
                });
                return result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]);
            }, root);
            assert.deepEqual(violations, []);
        }
        await page.keyboard.press("Enter");
        assert.equal(await field("horizontal.pitchX").inputValue(), "45.5");
        assert.equal(await field("vertical.pitchY").inputValue(), "22.5");
        assert(await field("horizontal.pitchX").evaluate((el) => el === document.activeElement));
        assert.equal(await suggest.count(), 0);
        await dialog.getByRole("button", { name: "Create part" }).press("Enter");
        await dialog.waitFor({ state: "detached", timeout: 60_000 });
        const part = await page.evaluate(() => {
            const [node] = window.activeDocument.selection.getSelectedNodes();
            const shape = node.shape.value;
            return { valid: shape.checkShape(), volume: shape.volume(), saved: node.parameters };
        });
        assert.equal(part.valid, true);
        assert.equal(part.saved.horizontal.pitchX, 45.5);
        assert.equal(part.saved.vertical.pitchY, 22.5);
        assert(Math.abs(part.volume - (80400 - 12 * Math.PI * 16 * 6)) < 1e-5);
        await page.screenshot({ path: `${output}/solid.png` });
        assert.deepEqual(errors, []);
        console.log("Applied 12-hole bracket", part);
    } catch (error) {
        await page.screenshot({ path: `${output}/failure.png` });
        console.error(errors);
        throw error;
    } finally {
        await browser.close();
    }
}

test().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
