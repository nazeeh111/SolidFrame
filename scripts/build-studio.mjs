// SPDX-License-Identifier: AGPL-3.0-only
import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
const root = "build/studio";
await mkdir(root + "/studio", { recursive: true });
for (const file of [
    "studio/editor.mjs",
    "studio/model.mjs",
    "studio/style.css",
    "favicon.svg",
    "LICENSE.txt",
]) {
    await copyFile("public/" + file, root + "/" + file);
}
const html = await readFile("public/studio.html", "utf8");
await writeFile(
    root + "/index.html",
    html
        .replace('href="./"', 'href="https://nazeeh111.github.io/SolidFrame/"')
        .replace('href="about.html"', 'href="LICENSE.txt"'),
);
