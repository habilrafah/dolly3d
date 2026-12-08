---
name: dolly3d
description: Procedural 3D animation director for AI coding agents. Use when the user asks to create a 3D animated video, explainer, diorama, voxel world, toon breakdown, or multi-episode 1-world 3D series using Three.js and HyperFrames.
---

# dolly3d — Procedural 3D Motion Director

Turn your coding agent into a procedural 3D motion director. Every deliverable is a deterministic, frame-accurate Three.js + HyperFrames HTML scene inside **one continuous 3D world** with a moving dolly camera—never static slides.

---

## 1. Strict Style Router (Load Exactly ONE)

Determine the active style from the user's request (or from `world-state.json` when continuing an episode). Load **only the single matching style pack** to prevent style bleeding:

| Style ID         | File to Read                          | Best For                                                                                     |
| ---------------- | ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `diorama-toy`    | `references/styles/diorama-toy.md`    | Warm matte tabletop miniatures, villages, ecosystems, step-by-step builds, mascot explainers |
| `voxel-craft`    | `references/styles/voxel-craft.md`    | Crisp architectural/isometric block worlds, grid-locked cities, layered block-drop assembly  |
| `toon-explainer` | `references/styles/toon-explainer.md` | Cel-shaded technical diagrams, mechanical cutaways, exploded views, 3D-to-2D callout labels  |

If the user does not specify a style, recommend the best fit during the **Style Brief** step—do not guess silently and start coding.

---

## 2. Mandatory Reading Order

Before writing any scene code, read:

1. **Core rules (`references/core/`):**
   - `references/core/hyperframes-bridge.md` (deterministic `renderAt(t)` & `hf-seek`)
   - `references/core/camera-choreography.md` (one-take rail & shot progression)
   - `references/core/spatial-rules.md` (grounding, scale, non-overlapping footprints)
   - `references/core/visual-qa.md` (mandatory Playwright self-QA protocol)
   - `references/core/world-state.md` _(required whenever creating or continuing a multi-episode series)_
   - `references/core/audio-vo-sync.md` — Load whenever Voice-Over, `vo-transcript.json`, BGM/SFX, or MP4 export is requested.
   - `references/core/subtitles-typography.md` — Load whenever Voice-Over subtitles or optional text overlays (titles, badges, object callouts) are discussed or requested.
   - `references/core/modular-episodic-worlds.md` — Load for multi-episode series or complex scenes (`> 250` lines) to split `index.html`, `world.js`, and `camera.js` with zero lint warnings and automatic `cameraEnd` handoff.
   - `references/core/living-world.md` — Load for outdoor dioramas or vertical `9:16` scenes to add contoured terrain, meandering rivers, gradient skies, drifting clouds, weather particles, birds, villagers, and micro-vegetation.
   - `references/core/real-world-maps.md` — Load for geographic, historical route, or real-country/island scenes to sync GeoJSON & DEM elevation at build time (`scripts/fetch-map.mjs`) and render deterministically offline (`geomap.js`).
2. **Exactly ONE style pack** from `references/styles/`.
3. **Starter & primitives:** Inspect `assets/starter.html` and `assets/primitives/index.js` so all builds reuse the tested helpers.

---

## 3. Production Workflow (4 Mandatory Stages)

### Stage A — Brief Intake & World Continuity Check

- Check the workspace for an existing `world-state.json`.
  - If continuing Episode `N + 1`, **lock the `style`** from `world-state.json`, match the opening camera to `cameraEnd`, preserve all previously built `zones[]` at full scale (`scale = 1`), and place new constructions in an unoccupied `(x, z)` lot.
- Confirm the core parameters: **topic/story**, **style**, **duration (seconds)**, **aspect ratio (`16:9` or `9:16`)**, and whether this is a standalone video or Episode `N` of a persistent world.
- Check whether the user supplied a `vo-transcript.json` or narration audio track; if present, derive scene duration and choreography beats directly from it.

### Stage B — Style Brief (STOP & Wait for Approval)

**Never write HTML/JS code before the user approves the Style Brief** (unless the user explicitly says _"skip brief"_ or _"build directly"_). Present a concise brief containing:

1. **Three Concept Candidates + 1 Recommended Pick:** Briefly contrast 3 visual/staging angles (e.g., camera route, build-up sequence, and focal reveal).
2. **1-World Zone & Footprint Map:** Non-overlapping `(x, z)` coordinates and footprint sizes for each major structure so zero geometry collides.
3. **Shot Progression & Timeline Beats:** Key timestamps (Establishing -> Approach -> Hero Detail -> Resolution/Handoff) matching captions or voice-over beats.
4. **Curated Palette Assignment:** Exact hex tokens taken from the active style pack and what each color represents.
5. **Subtitle & Text Overlay Plan (Mandatory Opt-In Gate):**
   - Propose the subtitle mode (`karaoke`, `plain`, `punch-1-2`, or `none`) whenever Voice-Over is used, plus the exact list of `emphasis: true` keywords if `punch-1-2` is chosen.
   - **Zero Auto-Insertion:** Never add titles, episode badges, or object explanation callouts automatically. If proposing optional extra text, list the exact copy, element type (`title`, `badge`, `object-callout`, `counter`), placement, and visible timestamp range here. Anything declined or omitted must not appear in the generated scene.

Wait for the user's approval or edits before proceeding to Stage C.

### Stage C — Build Deterministic Scene

- **Starter & Root-Relative Primitives Contract (Repo & External Folders):** Base the deliverable on `assets/starter.html` and always import helpers from `/assets/primitives/index.js` (`groundObject`, `stackOnTop`, `snapToGrid`, `enableShadows`, `createRiggedLighting`, `createCameraPath`, `seededRandom`, `segmentProgress`, `easeInOutCubic`, `springPop`, `createTimeline`, `loadTranscript`, `createSubtitleRenderer`, `mountDollyRuntime`). Never use relative imports (`./primitives/...`, `../assets/...`) or hidden dot-folder paths (`/.agents/...`) so `npx serve .`, `scripts/snap.mjs`, and `hyperframes render -c <file>` resolve modules without 404s. When working inside a fresh/external project folder where `./assets/primitives/` does not yet exist at the workspace root, copy the skill's `assets/primitives/` folder into `./assets/primitives/` first before building the scene.
- **HyperFrames Composition Attributes:** Declare explicit root attributes on `#stage` (`data-composition-id`, `data-width`, `data-height`, `data-fps`, `data-duration`) matching the target ratio (`1920x1080`, `1080x1920`, or `1080x1080`).
- **Deterministic Runtime Wiring (Zero-Lint):** Always wire the scene through `mountDollyRuntime()` (which handles `window.__dolly`, `hf-seek`, preview controls, and `D`/`G` debug overlays) and register `window.__timelines[COMPOSITION_ID] = runtime.timelineController;`. Compute every animated property, camera transform, and HTML overlay purely from `t` inside `renderFrame(t)`—never write inline `requestAnimationFrame` or `performance.now()` loops inside the HTML file.
- **Beat-Driven VO Timeline:** When `vo-transcript.json` is provided, load it with `loadTranscript()` and use `createTimeline()` to drive all major reveals and camera beats instead of hardcoded seconds.
- **100% Verbatim Subtitles:** Render spoken subtitles exclusively via `createSubtitleRenderer()` consuming `vo-transcript.json` word tokens directly, and pass the `subtitles` instance into `mountDollyRuntime()`. Never rewrite, shorten, or omit a single spoken word into manual caption arrays.
- **Clean Deliverable & Episodic State:** Save the output as a clean HTML file (e.g., `episodes/ep01/index.html` or `index.html`). If episodic, write or update `world-state.json` immediately alongside the HTML file using the final point and target of `cameraPath` as `cameraEnd`.
- **Modular Split & Root-Relative Local Modules:** For episodic series or multi-beat scenes exceeding ~250 lines, split the episode into a lean `index.html` shell (`< 250` lines so `hyperframes lint` passes with 0 errors and 0 warnings) plus `world.js`, `camera.js`, and (for Episode 2+) `additions.js`. Always import local scene modules and `world-state.json` via root-relative paths (e.g., `/episodes/ep01/world.js`) so `npx serve .`, `snap.mjs`, and `hyperframes render -c` resolve identically without 404s.
- **Living World & Atmosphere (Outdoor / `9:16` Scenes):** Prefer `createDioramaTerrain()` + `createRiverWater()` over flat slabs for outdoor worlds, fill the upper sky with `createSkyBackdrop()` + `createCloudLayer()` (keep `camera.far >= 220`), and layer subtle deterministic life (`createBirdFlock`, `createVillagerWalker`, `createWeatherSystem`, `createVegetationCluster`) grounded on `terrain.getSurfaceY(x, z)`.
- **Real-World Geography (Build-Time Sync Only):** For scenes featuring real countries, islands, or travel corridors, run `scripts/fetch-map.mjs` once at build time to save a local `map-data.json` (GeoJSON + optional DEM grid), then render offline with `loadMapData()`, `createGeoMapMesh()`, `createGeoRoute()`, and `createGeoPin()`. Never fetch external map APIs inside `renderFrame(t)`.

### Stage D — Visual Self-QA & Handoff

1. Run keyframe capture matching the scene's aspect ratio (pass --update-state <path-to-world-state.json> for episodic scenes so cameraEnd is synced automatically—do not try to read .qa-snaps/report.json manually):
   ```bash
   node scripts/snap.mjs --file <path-to-scene.html> --ratio <16:9|9:16> [--update-state <path-to-world-state.json>]
   ```
   External workspaces: If working outside the dolly3d repo (where no local scripts/ folder exists), invoke snap.mjs and render.mjs from the installed skill directory while keeping the current working directory (cwd) at the project root so relative scene and transcript paths resolve cleanly.
2. Check the terminal output for runtime error counts, synced cameraEnd, and (when subtitles are active) confirmation that snap.mjs reports 100% verbatim PASS with zero missing words. Visually inspect all 5 PNGs inside .qa-snaps/<scene-slug>/ against the checklist in references/core/visual-qa.md (avoid relying on reading hidden .gitignored JSON files if the IDE restricts them).
3. If any frame or check fails (runtime error, blank WebGL, floating mesh, camera clipping, cropped subject, overlapping HUD, style violation, or subtitle verbatim mismatch), fix the code and re-run snap.mjs before delivering.
4. Deliver the scene file along with the exact local preview (#debug or press D / G for safe-zone guides) and unified MP4 export command: (`npm run export -- --file <path-to-scene.html> --ratio <16:9|9:16> [--transcript <path-to-vo-transcript.json>] [--gpu]`) commands.

---

## 4. Global Non-Negotiables (Anti-Slop Guardrails)

- **Zero state accumulation:** Never use `+=` per frame, `deltaTime`, or `Math.random()` inside `renderAt(t)`.
- **Zero floating props:** Every grounded mesh must pass through `groundObject()` or `stackOnTop()`.
- **Zero style bleeding:** Never mix spheres into `voxel-craft`, glossy plastic into `diorama-toy`, or unoutlined blurry shading into `toon-explainer`.
- **Zero raw primary colors:** Ban pure `#FF0000`, `#00FF00`, `#0000FF`.
- **Crisp geometric HUD:** Use Plus Jakarta Sans with `tabular-nums`, solid fills, and crisp borders. Ban unrequested gradients and glassmorphism on 2D overlays.
- **Keep sessions clean:** Recommend starting each new episode in a fresh chat session with `world-state.json` attached.
