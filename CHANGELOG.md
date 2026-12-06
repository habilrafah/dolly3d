# Changelog

All notable changes to **dolly3d** will be documented in this file.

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
