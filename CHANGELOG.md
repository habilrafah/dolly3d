# Changelog

All notable changes to **dolly3d** will be documented in this file.

## [0.3.2] - 2026-12-09

### Added

- **Build-Time GeoJSON & DEM Sync CLI (`scripts/fetch-map.mjs`):** Added zero-dependency Node.js CLI to fetch real-world boundaries via OpenStreetMap Nominatim (or normalize local GeoJSON), simplify coastlines via Ramer-Douglas-Peucker, and optionally sample NxN DEM elevation grids via Open-Meteo into a local offline `map-data.json`.
- **Deterministic 3D Geo Map Primitives (`assets/primitives/geomap.js`):** Added `loadMapData()`, `createGeoProjection()` (`cos(lat)`-corrected planar projection), `createGeoMapMesh()` (extruded beveled landmasses, nautical grid ocean board, DEM relief peaks), `createGeoRoute()` (progressive `setDrawRange` curved route + traveler beacon), and `createGeoPin()`.
- **Real-World Map Guide & Showcase (`references/core/real-world-maps.md`, `examples/archipelago-route/`):** Documented build-time map workflows and added a zero-warning 16:9 trans-Java historical route showcase built from real Nominatim + DEM data.

### Changed

- **Workflow & Scripts (`SKILL.md`, `package.json`):** Added `npm run fetch-map` shortcut and wired build-time map sync guidelines into Stage C and Core References.

## [0.3.1] - 2026-12-08

### Added

- **Contoured Terrain & River Primitives (`assets/primitives/terrain.js`):** Added `createMeanderingRiverFn()`, `createDefaultHillsFn()`, `createDioramaTerrain()` (vertex-blended hills, flat building pads, earthen skirt & plinth, `getSurfaceY()`), and `createRiverWater()` with organic flowing streamlines.
- **Sky, Clouds & Weather Primitives (`assets/primitives/atmosphere.js`):** Added `createSkyBackdrop()` (isometric-tuned gradient sky dome), `createCloudLayer()`, `createWeatherSystem()` (`rain`, `snow`, `fireflies`, `petals`), and `createWaterRipples()`.
- **Living Actors & Micro-Vegetation (`assets/primitives/life.js`):** Added `createBirdFlock()`, `createVillagerWalker()`, and `createVegetationCluster()`.
- **Living World Guide & Showcase (`references/core/living-world.md`, `examples/living-valley/`):** Documented outdoor/vertical atmospheric staging and added a zero-warning modular `9:16` valley showcase with dusk transition.

### Changed

- **Workflow & QA (`SKILL.md`, `scripts/snap.mjs`):** Wired Living World guidelines into Stage C and added HTTP 4xx/5xx resource failure logging in `snap.mjs`.

## [0.3.0] - 2026-12-07

### Added

- **Episodic World-State Primitives (`assets/primitives/world-state.js`):** Added `createDefaultWorldState()`, `loadWorldState()`, `resolveEpisodicEntry()`, and `isZoneOccupied()` for persistent multi-episode world continuity and non-overlapping footprint checks.
- **Modular Episodic Architecture Guide (`references/core/modular-episodic-worlds.md`):** Standardized splitting complex or episodic scenes into lean `< 250`-line `index.html` shells plus `world.js`, `camera.js`, and `additions.js` modules so `hyperframes lint` passes with 0 errors and 0 warnings.
- **2-Episode Modular Reference Series (`examples/episodic-village/`):** Added `ep01` and `ep02` sharing one persistent `world.js` and handing off camera coordinates seamlessly via `world-state.json`.

### Changed

- **Workflow (`SKILL.md`):** Added modular split guidelines and root-relative local module import rules inside Stage C and Core References.

## [0.2.2] - 2026-12-07

### Fixed

- **Orphan-Word Subtitle Balancing (`assets/primitives/subtitles.js`):** Added `balanceOrphanChunks()` post-pass for `karaoke` and `plain` modes so trailing 1-word chunks automatically rebalance (e.g., `4 + 1` → `3 + 2`) while preserving 100% verbatim fidelity and clause/sentence boundaries.

### Changed

- **External Workspace Contract (`SKILL.md`, `references/core/subtitles-typography.md`):** Documented copying `assets/primitives/` to the workspace root in fresh/external projects so root-relative `/assets/primitives/index.js` imports work consistently across preview, `snap.mjs`, and HyperFrames renders.

## [0.2.1] - 2026-12-07

### Added

- **Deterministic Verbatim Subtitle Engine (`assets/primitives/subtitles.js`):** Added `createSubtitleRenderer()` consuming `vo-transcript.json` word tokens directly with zero omissions across 3 modes (`karaoke`, `plain`, `punch-1-2`) plus `none`, safe-zone placement for `9:16` and `16:9`, and style-pack color tokens.
- **Subtitles & Opt-In Text Rules (`references/core/subtitles-typography.md`):** Documented 100% verbatim VO fidelity, type scales, safe-zone clearances, clean default (zero auto-inserted badges/titles), and mandatory Stage B approval gates.
- **Automated Verbatim QA (`scripts/snap.mjs`):** Added `window.__dolly.getSubtitleAudit()`, `--query`, `--verify-transcript` disk cross-checks, audio MIME types, and async module readiness wait (`window.__dolly`).

### Changed

- **Runtime & Starter (`assets/primitives/runtime.js`, `assets/starter.html`):** Wired deterministic subtitle rendering into `mountDollyRuntime()`, removed auto-inserted episode badge by default (opt-in via `?badge=1`), and added URL preview testing for all subtitle modes.
- **Workflow (`SKILL.md`):** Added mandatory Subtitle & Text Overlay Plan inside Stage B approval gate and verbatim PASS check inside Stage D.

## [0.2.0] - 2026-12-07

### Added

- **Beat-Driven Timeline (`assets/primitives/timeline.js`):** `createTimeline` and `loadTranscript` helpers driven strictly by `t`, reading `vo-transcript.json` beats and word-level timestamps.
- **Zero-Lint Runtime Bridge (`assets/primitives/runtime.js`):** Extracted `mountDollyRuntime()` to handle `window.__timelines` registration for HyperFrames, `hf-seek`, `window.__dolly`, browser VO preview, and `D`/`G` debug overlays cleanly outside inline HTML.
- **Unified Export CLI (`scripts/render.mjs` + `npm run export`):** One-command MP4 export wrapping `hyperframes render` with automatic FFmpeg multi-track mixing (VO + BGM + timed SFX) and `--dry-run` inspection.
- **Audio & VO Sync Guide (`references/core/audio-vo-sync.md` + `assets/sample-vo-transcript.json`):** Standard transcript schema, beat-driven choreography rules, and HyperFrames root attribute contract.

### Changed

- **Starter Template (`assets/starter.html`):** Migrated to `/assets/primitives/index.js`, explicit HyperFrames composition attributes, `mountDollyRuntime()`, and `JetBrains Mono` debug typography — passing `hyperframes lint` with 0 errors.
- **Workflow (`SKILL.md`):** Added `vo-transcript.json` intake, zero-lint runtime rules, and unified `npm run export` handoff command.

## [0.1.1] - 2026-12-06

### Added

- **Redirect-Proof Debug Controls (`assets/starter.html`):** Support `#debug` hash and `D` keyboard shortcut to toggle the scrub bar, XYZ axes, and camera rail regardless of local server query stripping.
- **Adaptive Safe-Zone Guides (`G` key / `Guides` button):** Toggleable debug overlay displaying TikTok/Reels UI danger zones in `9:16` portrait and title-safe margins in `16:9` landscape.

### Changed

- **Vertical Framing Discipline (`references/core/camera-choreography.md`):** Added +10% pull-back margin during `9:16` orbits and explicit platform safe-zone clearances.
- **Documentation (`README.md`):** Equalized image heights in Style Gallery and 1-World Continuity tables for balanced desktop presentation.

## [0.1.0] - 2026-12-06

### Added

- **Core Router (`SKILL.md`):** 4-stage workflow (Brief Intake -> Style Brief approval -> Deterministic Build -> Visual Self-QA) with strict single-style isolation.
- **Deterministic Primitives (`assets/primitives/`):** `groundObject`, `stackOnTop`, `snapToGrid`, `enableShadows`, `createRiggedLighting` (auto-fitted shadow frustum), `createCameraPath` (`CatmullRomCurve3`), and `seededRandom` + pure easing curves.
- **Zero-Bundler Starter (`assets/starter.html`):** Single-file Three.js + HyperFrames `hf-seek` runner with `?debug=1` scrub bar, live camera telemetry, XYZ axes, and visual camera rail.
- **3 Launch Style Packs (`references/styles/`):**
  - `diorama-toy` — Tactile matte tabletop miniatures and staggered spring pop-in builds.
  - `voxel-craft` — Grid-locked architectural cube worlds with `InstancedMesh` batching.
  - `toon-explainer` — 3-band cel shading, ink outlines, cutaway views, and 3D-to-2D projected HTML callouts.
- **Persistent 1-World Continuity (`references/core/world-state.md`):** Seamless episode-to-episode camera handoff and persistent zone registry via `world-state.json`.
- **Automated Visual Self-QA (`scripts/snap.mjs`):** Playwright keyframe capture (5 timestamps, `16:9` / `9:16` / `1:1`), isolated per-scene output folders, runtime error checks, and `--update-state` auto-patching for `cameraEnd`.
- **Multi-Agent Packaging:** `.claude-plugin/` manifests and 4 working reference scenes in `examples/` (including Episode 1 -> Episode 2 continuity demo).
