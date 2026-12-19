# SolidFrame component inventory

Reviewed against repository base 2ce3447 and the locked npm graph on 2026-12-19.

## Pocket plates

The main application includes an orthogonal sketch and pocket editor. Its preview and STL generator split the model at feature boundaries in hundredths of a millimetre. Apply constructs a native solid and checks its shell and volume against the independent grid calculation. Native documents store the driving dimensions and cuts. The editor also reads and writes the original .sfpart format.

## Full workspace

The application includes modified [Chili3D](https://github.com/xiangechen/chili3d) sources under [AGPL v3](../LICENSE). Preserve existing source headers, copyright notices and access to corresponding source. Internal identifiers and .cd type names remain for compatibility. The [C++ bridge](../cpp/LICENSE-chili-wasm.txt) supplies OpenCascade through WebAssembly. See the [build reference](../UPSTREAM_README.md).

The sketch engine now uses [SolidFrame equations](../packages/parametric/src/sketch/equations.ts) under AGPL v3. The numeric constraint keys are persisted document data. No proprietary sketch solver module, bindings or solver initialization are needed. Prior versions remain subject to their original notices.

The [lockfile](../package-lock.json) lists 309 entries including workspace links, optional platforms and development tools. Rendering includes Three.js and three-mesh-bvh even though the workspace declares them as development dependencies. Other paths include JSZip for archives, elkjs (EPL-2.0) for visual programming and optional provider SDKs for AI. Recorded external license families include MIT, BSD, ISC, Apache, EPL, Zlib, Blue Oak, Unlicense and dual-license choices. Preserve package-specific notices with distributions. Lockfile metadata alone cannot establish provenance of individual assets or current vulnerability status.

The unused Founder font had copyright metadata without an accompanying font grant. It and promotional assets were removed. The unused point texture was also removed. The [SVG command drawings](../packages/ui/src/workspaceIcons.mjs) are original SolidFrame paths under AGPL v3. The workspace and visual programming plugin share these symbols.
