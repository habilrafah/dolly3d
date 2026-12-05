# Core: Spatial Rules & Anti-Slop Grounding

AI agents frequently miscalculate 3D coordinates. Enforce these spatial invariants in every scene.

## 1. Global Coordinate Convention

- Right-handed Three.js space: **`+Y` is up**, **`+Z` faces toward the initial establishing camera**, **`-Z` extends into the background**.
- **Ground datum:** The primary playable/buildable ground plane top surface sits strictly at **`y = 0`**. Sub-surface layers (soil slab, pond bed, foundation) sit at `y < 0`.
- **Scale baseline:** Treat `1.0` world unit as approximately `1 meter` (human/chibi character height `1.4–1.8`, single-story house `2.4–3.2`, tree height `2.5–4.5`). Keep all props proportionally coherent.

## 2. Mandatory Grounding & Stacking

- **Zero floating meshes:** Pass every ground-resting mesh or group through `groundObject(obj, 0)` (or wrap in a grounded pivot before scaling for pop-in animations).
- **Zero intersecting stacks:** Whenever placing an object on top of another (roof on walls, crate on deck, duck on water surface), use `stackOnTop(child, parent, gap)` instead of manually guessing `position.y`.
- **Shadows everywhere:** Call `enableShadows(obj)` on every physical actor/prop and run `lighting.fitShadowsToWorld(worldRoot, 3)` after all static geometry is added.

## 3. Footprint Clearance (Prevent Overlapping Geometry)

Before writing scene code, mentally (and in the Style Brief) assign non-overlapping `(x, z)` footprint rectangles or radii for each major structure:

- Leave at least `0.6–1.2` units of breathing room between independent buildings, trees, and props unless they are intentionally connected.
- Never place tall trees directly along the camera-to-subject line of sight.

## 4. Performance & Clean Geometry

- Reuse shared geometries and materials whenever spawning repeated items (fences, bamboo posts, background houses, particles).
- Use `THREE.InstancedMesh` whenever placing `> 20` identical static props or `> 40` voxels.
- Keep HTML HUD overlays strictly geometric (solid fills, crisp borders, Plus Jakarta Sans with `tabular-nums`); ban unrequested gradients, drop-shadow blur soup, and glassmorphism.
