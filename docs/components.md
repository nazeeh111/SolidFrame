# SolidFrame component inventory

Reviewed against repository base 2ce3447 and the locked npm graph on 2026-12-19.

## Independent Part Studio

The standalone target copies the original browser modules, stylesheet, HTML, SolidFrame favicon and AGPL text. Its runtime uses browser APIs only. The model is a fixed-origin orthogonal rectangle with driving lengths and an ordered list of rectangular subtractions. It uses integer hundredths of a millimetre for boundary planes. Export triangulates exposed grid faces. The saved file stores the inputs, excluding session undo history. The standalone page links to corresponding source and the separate full workspace.

## Full workspace

The compatibility application includes modified [Chili3D](https://github.com/xiangechen/chili3d) sources under [AGPL v3](../LICENSE). Preserve existing source headers, copyright notices and access to corresponding source. Internal identifiers and .cd type names remain for compatibility. The [C++ bridge](../cpp/LICENSE-chili-wasm.txt) supplies OpenCascade through WebAssembly. See the [build reference](../UPSTREAM_README.md).

The inherited sketch workspace uses the binary garlic solver, copyright 陈仙阁. Its [general terms](../packages/parametric/lib/LICENSE) and [project-specific grant](../packages/parametric/lib/LICENSE-chili3d.txt) accompany it. The special grant covers integrated use and distribution in the named project and derivatives. Keep it there. Do not extract it for standalone distribution or describe it as AGPL software.

The [lockfile](../package-lock.json) lists 309 entries including workspace links, optional platforms and development tools. Rendering includes Three.js and three-mesh-bvh even though the workspace declares them as development dependencies. Other paths include JSZip for archives, elkjs (EPL-2.0) for visual programming and optional provider SDKs for AI. Recorded external license families include MIT, BSD, ISC, Apache, EPL, Zlib, Blue Oak, Unlicense and dual-license choices. Preserve package-specific notices with distributions. Lockfile metadata alone cannot establish provenance of individual assets or current vulnerability status.

The unused Founder font had copyright metadata without an accompanying font grant. It and promotional assets were removed. The full workspace still uses the inherited SVG sprite and point texture. Separate provenance for those assets has not been established. The standalone target omits both, all npm libraries, compatibility plugins and WASM binaries.
