# dolly3d — Product Roadmap

> **Strategic Principle:** Deepen the three launch styles (`diorama-toy`, `voxel-craft`, `toon-explainer`) and perfect the end-to-end episodic production pipeline before expanding to new visual styles.

## Release Overview

| Version  | Status   | Focus                                     | Primary Outcome                                                                                                                                                 |
| -------- | -------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `v0.1.0` | Released | Foundation & 3 Core Styles                | Deterministic primitives, 3 isolated style packs, `world-state.json` continuity, Playwright self-QA.                                                            |
| `v0.1.1` | Released | Preview UX & `9:16` Safe-Zone             | Frictionless debug controls, TikTok/Reels safe-zone guides, tighter vertical framing.                                                                           |
| `v0.2.0` | Released | Voice-Over, Audio & Export CLI            | Word-level VO transcript contract, HyperFrames audio/SFX sync, one-command MP4 export.                                                                          |
| `v0.2.1` | Released | Verbatim Subtitles & Opt-In Text Overlays | 3 deterministic subtitle modes (100% VO verbatim), layout/size rules, strict user-approval gate.                                                                |
| `v0.3.0` | Released | Modular 1-World Scaling (10+ Episodes)    | Split persistent zones into reusable ES modules with LOD and time-of-day transitions.                                                                           |
| `v0.3.1` | Released | Living Backgrounds, Terrain & Weather     | Rich ambient environments (roads, realistic stylized buildings, tree species, terrain contours, 5 weather/seasons, clouds, rainbow, ambient humans & wildlife). |
| `v0.3.2` | Released | Real-World Map Sync (GeoJSON + DEM)       | Build-time real geography importer (OSM/Natural Earth + elevation) for authentic map-based explainers (e.g., Panama Canal).                                     |
| `v0.4.0` | Planned  | Deepening the 3 Launch Styles             | Procedural texture/FX kits, modular character rigs, isometric voxel ortho mode, SVG leader lines.                                                               |
| `v0.5.0` | Planned  | Hybrid `.glb` Adapter (Optional)          | Import external 3D mascots/assets with automatic grounding, scale normalization, and style matching.                                                            |
| `v1.0.0` | Planned  | Stability & Wave-2 Styles                 | Production-proven core, contributor style contract, and second wave of style packs.                                                                             |

---

## Detailed Milestones

### `v0.1.1` — Preview UX & `9:16` Safe-Zone Polish

Quick calibration fixes based on initial `v0.1.0` stress tests:

- **Redirect-Proof Debug Mode (`assets/starter.html`):** Support `?debug=1`, `#debug`, and keyboard toggle `D` so debug controls always work even when `npx serve` strips `.html` query strings.
- **Platform Safe-Zone Guides (`?debug=1`):** Add toggleable translucent guide outlines showing TikTok/Reels UI overlays (top status bar, right-side action buttons, bottom caption zone) so framing issues are caught before rendering.
- **Vertical Orbit Margin (`references/core/camera-choreography.md`):** Increase default camera pull-back padding by +10% during `9:16` orbits so wide roofs and structures never touch screen edges.
- **Repo Presentation:** Equalize image heights in the `README.md` Style Gallery table and publish a 1280×640 GitHub Social Preview banner.

---

### `v0.2.0` — Voice-Over Sync, Audio & Export CLI

Bridge silent visual animation into full voice-driven video production:

- **Word-Level Transcript Contract (`vo-transcript.json`):** Define a standard schema storing every spoken word with exact start/end timestamps (`{ word, start, end, emphasis? }`) plus scene beat markers.
- **Beat-Driven Timeline Synchronization:** Update `SKILL.md` and `references/core/hyperframes-bridge.md` so camera transitions, `springPop` builds, and reveals lock directly to VO speech timing instead of guessed seconds.
- **HyperFrames Audio & SFX Recipe:** Document clean attachment of Voice-Over tracks, background music, and lightweight procedural/file SFX cues into the deterministic render graph.
- **Unified Export Wrapper (`scripts/render.mjs`):** Provide a single command (`npm run export -- --file <scene.html> --ratio <16:9|9:16>`) that handles viewport resolution, audio track binding, and HyperFrames GPU rendering automatically.

---

### `v0.2.1` — Verbatim Subtitles & Opt-In Text Overlay System

Build directly on `v0.2.0`'s `vo-transcript.json` to deliver studio-grade subtitles and controlled editorial typography.

#### 1. 100% Verbatim VO Rule (Zero Omissions)

- **Single Source of Truth:** Subtitles must render directly from `vo-transcript.json` word tokens. Agents are strictly forbidden from manually rewriting, summarizing, or shortening spoken lines into hardcoded caption arrays.
- **Deterministic Subtitle Engine (`assets/primitives/subtitles.js`):** Expose `createSubtitleRenderer({ mode, transcript, styleTokens, placement })` driven purely by time `t` inside `renderAt(t)`, handling deterministic line/word chunking so zero spoken words are dropped or altered.
- **Automated Verbatim QA (`scripts/snap.mjs`):** Add an automated check comparing concatenated rendered subtitle words against the source VO transcript; fail QA if even a single word is missing or mismatched.

#### 2. Three Supported Subtitle Modes

All modes inherit typography (Plus Jakarta Sans with `tabular-nums`) and accent color tokens from the single active Style Pack:

- **`karaoke`:** Displays a clean phrase (3–5 words). The actively spoken word at timestamp `t` highlights with the style accent color or solid highlight block while surrounding words remain legible.
- **`plain`:** Standard clean 1–2 line subtitle bar (~38 chars/line max in `9:16`, ~60 chars/line max in `16:9`) on a crisp solid backing strip.
- **`punch-1-2`:** Rapid 1–2 word chunks synced tightly to speech cadence. Words flagged with `emphasis: true` receive accent color, subtle scale bump (`1.12x`), or high-contrast backing block—without altering or dropping any original VO word.

#### 3. Placement, Sizing & Optional Text Hierarchy

- **Safe-Zone Placement:**
  - `9:16`: Bottom safe zone at `bottom: 20%–24%` (or `bottom: 28%` for `punch-1-2`), minimum `14%` right margin (clears platform action buttons) and `8%` left margin.
  - `16:9`: Centered lower third at `bottom: 7%–10%`, max width `72%`.
- **Reference Type Scale (`1080p` baseline, responsive via `clamp()`):**
  - `plain`: `28–34px` (`16:9`) / `34–40px` (`9:16`), weight `600`, line-height `1.35`.
  - `karaoke`: `36–44px` (`16:9`) / `42–50px` (`9:16`), weight `700–800`.
  - `punch-1-2`: `48–60px`, weight `800`.
- **Optional Text Elements (Strictly User-Requested):**
  - **Titles / Episode Badges:** Top-left safe zone (below `top: 10%` in `9:16`) or brief 1.5–2.5s opening title card.
  - **Object Callout Explanations:** 3D-to-2D projected labels anchored to scene coordinates, capped at 2–3 simultaneous active callouts, never overlapping the focal subject or subtitle safe zone.
  - **Counters / Stage Metrics:** Tabular numerals required to prevent horizontal jitter.

#### 4. Mandatory Opt-In Approval Gate (Zero Auto-Insertion)

- **Clean Default:** Never auto-insert titles, episode badges, or object callouts unless explicitly requested or approved by the user.
- **Stage B (`Style Brief`) Gate:** Before writing code, the agent must present a **Subtitle & Text Overlay Plan** listing proposed subtitle mode, `emphasis: true` highlights, and any optional titles/badges/callouts with exact copy, placement, and timestamps. Code generation proceeds strictly with what the user explicitly approves.

#### Deliverables for `v0.2.1`

- `references/core/subtitles-typography.md`
- `assets/primitives/subtitles.js`
- Updates to `SKILL.md` and `scripts/snap.mjs`

---

### `v0.3.0` — Modular 1-World Scaling (10+ Episodes)

Prevent single-file HTML bloat as episodic series grow past Episode 3:

- **Zone-per-Module Layout (`world/zones/`):** Extract each episode's construction into an importable ES module (`ep01-pond.js`, `ep02-hydroponic.js`, etc.) assembled by a shared world loader.
- **Distance Chunking & LOD:** Simplify or cull distant props outside the active camera frustum so frame rendering stays fast on large worlds.
- **Deterministic Atmosphere & Time-of-Day Transitions:** Support smooth, time-driven lighting interpolation (daylight -> golden hour -> warm twilight) persisted inside `world-state.json`.

---

### `v0.3.1` — Living Backgrounds, Terrain Contours & Weather/Seasons

Make surrounding worlds feel genuinely alive and grounded while keeping the hero subject in clear visual priority:

- **Visual Hierarchy Rule (Hero vs. Ambient Background):** Background streets, buildings, and crowds remain softer in contrast/detail than hero elements so they enrich spatial depth without stealing focus.
- **Terrain Contours & Slope Grounding (`assets/primitives/terrain.js`):** Introduce deterministic heightmap surfaces (`getElevation(x, z)`) for hills, riverbanks, and valleys, extending `groundObject()` to seat props accurately onto uneven terrain.
- **Realistic Stylized Urban & Rural Infrastructure:** Structural detail rules for roads (curbs, sidewalks, crosswalks, markings, lamp posts, fences) and buildings (recessed windows/frames, roof eaves, chimneys, stairs, balconies) strictly obeying the active Style Pack grammar.
- **Biome-Accurate Tree & Foliage Library:** Distinct procedural species recipes rather than generic spheres—tropical palms/bananas, conifers/pines, broad oaks/banyans, spring blossoms, and autumn maples.
- **5 Deterministic Weather & Season Presets (`assets/primitives/environment.js`):**
  - `sunny-hot` (warm directional sun, subtle atmospheric haze)
  - `rain` (deterministic modulo-`t` rain streaks, puddle ripples, overcast lighting)
  - `snow` (drifting snow particles, white-capped roofs/terrain, crisp cool shadows)
  - `spring` (fresh greens, blooming trees, drifting petals)
  - `autumn` (amber/ochre canopy palette, deterministic falling leaves)
- **Sky & Ambient Life System:** Drifting clouds, curated desaturated rainbow arcs (`TorusGeometry` half-rings), ambient wildlife (circling birds, fish, butterflies), and looping background humans/vehicles gliding deterministically along `CatmullRomCurve3` sidewalk/road rails.

#### Deliverables for `v0.3.1`

- `references/core/living-environment.md`
- `assets/primitives/terrain.js`
- `assets/primitives/environment.js`

---

### `v0.3.2` — Real-World Map Synchronization (`GeoJSON` + Elevation)

Enable geographically accurate 3D explainers (e.g., _"How the Panama Canal Works"_, historic trade routes, city infrastructure, or regional geography) without fragile runtime map tile fetches:

- **Build-Time Geo Importer (`scripts/fetch-map.mjs`):** Queries open geographic sources (OpenStreetMap Overpass API / Natural Earth GeoJSON + open DEM elevation grids) once during build time, projects `(lat, lon)` into local meter coordinates `(x, z)`, and writes a self-contained local `map-data.json`. Zero live network tile requests during `renderAt(t)` or Playwright/HyperFrames rendering.
- **Map-to-3D Extrusion Primitive (`assets/primitives/geo-map.js`):** Converts `map-data.json` polygons (coastlines, lakes, islands, building footprints), polylines (canals, rivers, highways), and elevation grids into grounded Three.js meshes (`ExtrudeGeometry`, carved channels, contoured terrain) automatically styled to the active Style Pack (`diorama-toy`, `voxel-craft`, or `toon-explainer`).
- **Cartographic Scale & Macro-to-Micro Rules (`references/core/real-world-maps.md`):**
  - Supports controlled `verticalExaggeration` and readable icon/structure scaling so massive real-world features (e.g., an 82 km canal vs. 33 m lock chambers) remain visually legible.
  - Standardizes **Macro-to-Micro transitions**: open on the geographically accurate regional 3D map, then smoothly dolly/transition into a zoomed hero mechanism cutaway.

#### Deliverables for `v0.3.2`

- `scripts/fetch-map.mjs`
- `assets/primitives/geo-map.js`
- `references/core/real-world-maps.md`

---

### `v0.4.0` — Deepening the 3 Launch Styles

Raise visual craft across the existing styles without leaving pure procedural code:

- **`diorama-toy`:** Reusable `CanvasTexture` procedural material kit (roof tiles, wood planks, water ripples), expressive modular figurine rigs (head turns, blinking eyes, wing flaps), and lightweight particle helpers (chimney smoke, fireflies, splashes).
- **`voxel-craft`:** Terraced terrain generator, blocky particle effects (voxel smoke & water cubes), and optional true isometric `OrthographicCamera` preset.
- **`toon-explainer`:** Crisp SVG leader lines connecting HTML callout cards directly to 3D anchor dots, animated flow arrows along `TubeGeometry`, and dynamic cross-section clipping planes.

---

### `v0.5.0` — Hybrid `.glb` Adapter (Optional)

- Add `loadStyledGLB(url, style)` primitive that normalizes scale, runs `groundObject()`, enables shadows, and adapts materials (`matte` for `diorama-toy`, `cel + ink outline` for `toon-explainer`) so custom mascots integrate seamlessly into procedural worlds.

---

### `v1.0.0` — Production Stability & Wave-2 Styles

- Harden all core contracts after real multi-episode MP4 production runs.
- Add `CONTRIBUTING.md` and a strict 5-block Style Pack template.
- Introduce Wave-2 style packs (candidates: `isometric-lowpoly`, `blueprint-wireframe`, `clay-minimal`).
