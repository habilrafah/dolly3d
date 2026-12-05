# dolly3d — Architecture & v0.1.0 Specification

## 1. Core Objective

Turn AI coding agents into procedural 3D motion directors capable of producing deterministic, frame-accurate MP4 videos in one persistent 3D world using Three.js + HyperFrames.

## 2. Deliverable Architecture

- **Output per episode:** Single self-contained `index.html` (plus optional `world-state.json` for episode continuity).
- **Zero-bundler runtime:** Loads Three.js via standard `<script type="importmap">` ESM modules.
- **Deterministic clock:** Driven strictly by HyperFrames `hf-seek` events (`event.detail.time`). Never uses `requestAnimationFrame` or `deltaTime` for animation state.
- **Debug mode:** Appending `?debug=1` exposes a time scrub bar, active camera coordinates (`x, y, z`), lookAt target, and XYZ world axes helper.

## 3. Core Primitives Contract (`assets/primitives/`)

All generated scenes must build on four tested helper modules:

1. `groundObject(object3D, ySurface = 0)` — Computes bounding box and shifts `position.y` so objects sit flush on the ground (zero floating meshes).
2. `createRiggedLighting(preset)` — Pairs `HemisphereLight` + shadow-casting `DirectionalLight` with auto-fitted shadow camera frustum (`PCFSoftShadowMap`).
3. `deterministic.js` — Provides `seededRandom(seed)` and pure easing functions (`easeInOutCubic`, `easeOutBack`, `springPop`) mapped strictly to time `t`.
4. `createCameraPath(points, targets)` — Wraps `THREE.CatmullRomCurve3` for smooth one-take camera glides and lookAt interpolation.

## 4. Style Pack Isolation (`references/styles/`)

An agent must load **exactly one** style pack per project to prevent style bleeding:

- **`diorama-toy`** — Rounded geometric primitives (`Capsule`, `Sphere`, `Cylinder`), matte surfaces (`roughness: 0.75–0.90`), desaturated warm palette, spring pop-in builds.
- **`voxel-craft`** — Strict cube grid snapping (0.5 or 1.0 unit), 90° static rotations only, `InstancedMesh` batching, zero spheres.
- **`toon-explainer`** — `MeshToonMaterial` with 3–4 tone gradient maps, consistent ink outlines, high-clarity structural breakdowns, and 3D-to-2D projected HTML callout labels.

## 5. Persistent 1-World Continuity (`world-state.json`)

Episodes share a global coordinate space. At the end of an episode, the scene exports/updates `world-state.json` containing:

- `episode`: current episode number
- `cameraEnd`: `{ position: [x,y,z], target: [x,y,z] }`
- `timeOfDay`: lighting preset state
- `zones`: registry of constructed zones and persistent structures with bounding footprints

## 6. Global Anti-Slop Guardrails

- **No floating geometry:** Every grounded prop must pass through `groundObject()`.
- **No raw primary colors:** Ban pure `#FF0000`, `#00FF00`, `#0000FF`. Use curated style palette tokens.
- **No unrequested gradients or glassmorphism** on 2D HUD/caption overlays; use crisp geometric typography (Plus Jakarta Sans with tabular numerals for metrics/counters).
- **Mandatory Visual QA:** Before handing off code, the agent must capture keyframes (0%, 25%, 50%, 75%, 100%) via `scripts/snap.mjs` and inspect for clipping, black WebGL frames, or occluded subjects.
