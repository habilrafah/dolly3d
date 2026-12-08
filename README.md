# dolly3d

**An agent skill that turns your AI coding agent into a procedural 3D motion director.**

Build deterministic, frame-accurate 3D animated videos inside **one continuous world** with a moving dolly camera — powered purely by **Three.js + HyperFrames**, zero external 3D modeling software required.

[![Version](https://img.shields.io/badge/version-0.3.1-111827?style=flat-square)](./CHANGELOG.md)

[Why](#why) · [Style Gallery](#style-gallery) · [1-World Continuity](#1-world-continuity) · [Workflow](#workflow) · [Install](#install) · [Example Prompts](#example-prompts) · [FAQ](#faq)

---

## Why

Ask an AI coding agent for a "3D animation" without guardrails and you usually get **3D slop**: floating props, harsh primary colors, flat unshadowed lighting, cameras clipping through walls, and `requestAnimationFrame` loops that break during video export.

**dolly3d** solves this with three architectural layers:

1. **Tested Code Primitives (`assets/primitives/`):** Auto-grounding (`groundObject`), collision-free stacking (`stackOnTop`), auto-fitted soft shadows (`createRiggedLighting`), smooth `CatmullRomCurve3` camera rails (`createCameraPath`), and 100% deterministic `seededRandom` + easing curves driven purely by `t`.
2. **Strict Single-Style Isolation (`references/styles/`):** The agent loads **exactly one** style pack per project to prevent style bleeding across geometry, materials, palettes, and HUD typography.
3. **Visual Self-QA & Episode Continuity (`scripts/snap.mjs` + `world-state.json`):** Before handing off code, the agent captures 5 keyframes via Playwright to verify framing and grounding, and automatically syncs `cameraEnd` into `world-state.json` so Episode 2 picks up from the exact frame where Episode 1 ended.

---

## Style Gallery

Every frame below was generated **100% procedurally in code** (zero `.glb` files, zero external textures) using Three.js + `dolly3d`:

|                                           `diorama-toy` (9:16)                                            |                                      `voxel-craft` (16:9)                                      |                                   `toon-explainer` (16:9)                                    |
| :-------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------: |
|                 <img src="docs/gallery/diorama-toy.png" alt="Diorama Toy" height="240" />                 |           <img src="docs/gallery/voxel-craft.png" alt="Voxel Craft" height="240" />            |       <img src="docs/gallery/toon-explainer.png" alt="Toon Explainer" height="240" />        |
| Tactile matte tabletop miniatures, rounded primitives, warm earthy palette, staggered `springPop` builds. | Grid-locked architectural cubes, strict 90° rotations, `InstancedMesh` batching, zero spheres. | Crisp 3-band cel shading, dark ink outlines, exploded cutaways, 3D-to-2D projected callouts. |

---

## 1-World Continuity

Built for multi-episode 3D series set inside one shared, evolving world. `world-state.json` locks the style, hands off the exact ending camera coordinates (`cameraEnd`), and preserves previous episode builds in the background:

|                   Episode 1 — Duck Coop Over Village Pond                    |                                            Episode 2 — Hydroponic Garden Added Next Door                                            |
| :--------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------: |
|   <img src="docs/gallery/diorama-toy.png" alt="Episode 1" height="320" />    |                             <img src="docs/gallery/continuity-ep02.png" alt="Episode 2" height="320" />                             |
| Builds the two-tier bamboo coop over the pond and writes `world-state.json`. | Opens on Ep 1's exact final frame, glides to the adjacent lawn, and constructs the hydroponic farm while Ep 1 stays live behind it. |

---

## Workflow

`dolly3d` enforces a disciplined **4-stage production loop** — the agent never writes code until you approve the visual plan:

```mermaid
flowchart LR
    A[Brief & world-state.json] --> B[Style Brief: 3 Concepts + Zone Map]
    B --> C{You Approve}
    C --> D[Build Deterministic HTML]
    D --> E[Visual Self-QA via snap.mjs]
    E --> F[Preview ?debug=1 & Export MP4]
```

1. **Brief Intake:** Give the topic, duration, aspect ratio (`16:9` or `9:16`), style, and optional `world-state.json` for episode continuity.
2. **Style Brief (Approval Gate):** The agent proposes 3 concept candidates + 1 recommendation, a non-overlapping `(x, z)` footprint map, shot progression beats, and curated palette assignments.
3. **Deterministic Build:** Generates a single self-contained HTML scene synced to `hf-seek` and `window.__dolly`, built on `assets/primitives/`.
4. **Visual Self-QA & Handoff:** Runs `scripts/snap.mjs` to capture 5 keyframes, checks for runtime errors or framing bugs, auto-updates `world-state.json`, and hands over preview + MP4 export commands.

> **Tip:** Start each new video or episode in a fresh chat session (attaching `world-state.json` when continuing a series) to keep context sharp.

---

## Install

### Option 1 — Universal Agent Skills CLI (Claude Code, Gemini CLI, Cursor, Codex, Antigravity)

```bash
npx skills add habilrafah/dolly3d
```

### Option 2 — Clone Directly for Local Workspace & QA Scripts

```bash
git clone [https://github.com/habilrafah/dolly3d.git](https://github.com/habilrafah/dolly3d.git)
cd dolly3d
npm install
npx playwright install chromium
```

### Preview & Render Commands

```bash
# 1. Interactive browser preview (append ?debug=1 for scrub bar & camera rail)
npx serve .

# 2. Automated 5-frame Visual Self-QA
node scripts/snap.mjs --file examples/diorama-toy.html --ratio 9:16

# 3. Frame-accurate MP4 export via HyperFrames (+ optional VO/BGM/SFX mix)
npm run export -- --file assets/starter.html --ratio 16:9 --gpu
# With Voice-Over transcript:
# npm run export -- --file episodes/ep01/index.html --ratio 9:16 --transcript episodes/ep01/vo-transcript.json --gpu
```

---

## Example Prompts

**Standalone `diorama-toy` (Vertical 9:16)**

> Use `@SKILL.md`. Create a 12-second `9:16` 3D animation in the `diorama-toy` style showing a two-tier bamboo duck coop being built step-by-step over a village fish pond, ending with three ducks gliding across the water with ripples. Save `world-state.json` for Episode 2.

**Continuing Episode 2 in the Same World**

> Use `@SKILL.md` and continue `@examples/world-state.json` into Episode 2 (`9:16`, 12 seconds). Match the opening camera to Episode 1's final frame, keep the duck coop fully built in the background, and glide to the adjacent lawn to build a 3-tier hydroponic garden.

**Architectural `voxel-craft` (16:9)**

> Use `@SKILL.md`. Build a 12-second `16:9` animation in the `voxel-craft` style showing a coastal lighthouse and wooden pier assembling layer-by-layer from falling voxels as a small voxel boat sails past.

**Technical `toon-explainer` (16:9)**

> Use `@SKILL.md`. Build a 12-second `16:9` animation in the `toon-explainer` style showing an exploded cutaway of a wind turbine (blades, rotor shaft, generator) with 3 anchored 3D-to-2D HTML callout labels.

---

## Repository Structure

```text
dolly3d/
├── SKILL.md                 # Strict style router & 4-stage workflow
├── references/
│   ├── core/                # Style-agnostic rules (camera, grounding, hf-seek, QA, world-state)
│   └── styles/              # Isolated style packs (diorama-toy, voxel-craft, toon-explainer)
├── assets/
│   ├── starter.html         # Deterministic runner + ?debug=1 scrub HUD
│   └── primitives/          # Reusable Three.js helpers (grounding, lighting, camera, easing)
├── scripts/
│   └── snap.mjs             # Playwright 5-frame QA capture & world-state cameraEnd sync
├── examples/                # Reference demos (all 3 styles + Ep 1 -> Ep 2 continuity)
├── docs/gallery/            # Rendered hero frames
└── .claude-plugin/          # Multi-agent plugin manifests
```

---

## FAQ

**Do I need Blender or external `.glb` models?**
No. All three launch styles are designed for pure procedural Three.js code so AI agents can generate, edit, and version entire 3D worlds deterministically. You can still load `.glb` assets into the same scene if needed.

**Why does `?debug=1` disappear when using `npx serve .`?**
`npx serve` redirects `.html` URLs to clean paths and strips query strings. Press **`D`** anytime to toggle the debug panel (and **`G`** to toggle TikTok/Reels & 16:9 safe-zone guides), or open the clean URL directly (`http://localhost:3000/assets/starter#debug`).

**How do I export a finished MP4?**
Because every `dolly3d` scene registers a deterministic timeline via `mountDollyRuntime()`, run the unified export CLI (`npm run export -- --file <scene.html> --ratio <16:9|9:16> --gpu`). Pass `--transcript <vo-transcript.json>` to automatically mix Voice-Over, BGM, and timed SFX via FFmpeg.

---

## License

[MIT](./LICENSE) — free to use, fork, and build commercial videos with. Maintained by [Habil Rafah](https://github.com/habilrafah).
