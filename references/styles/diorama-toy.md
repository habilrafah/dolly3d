# Style Pack: Diorama Toy (`diorama-toy`)

> **Isolation rule:** Load this file ONLY when the active style is `diorama-toy`. Never mix rules from `voxel-craft` or `toon-explainer`.

## Visual Identity

Tactile, miniature tabletop maquette feel. Characters, animals, and props look like painted wooden/clay figurines sitting on a thick sliced-earth diorama base. Warm, approachable, and clean.

---

## 1. Geometry Grammar

- **Allowed primitives:** `BoxGeometry` (with soft visual proportions), `CylinderGeometry`, `CapsuleGeometry`, `SphereGeometry`, `ConeGeometry`, `TorusGeometry`, `RingGeometry` (for water ripples), and `LatheGeometry`.
- **Base platform:** Always stage the world on a visible thick slab (top grass/floor surface strictly at `y = 0`, soil/stone rim underneath from `y = -0.6` to `y = -2.0`).
- **Character & animal construction:** Build from modular jointed `THREE.Group` pivots (body capsule/ellipsoid, sphere head, small dark bead eyes, flat paddle limbs/wings). Keep silhouettes readable at wide camera distances.
- **Forbidden:** Sharp razor-thin planes without thickness, high-poly organic sculpting attempts, raw wireframe helpers in final render.

## 2. Material & Surface Recipe

- Use `THREE.MeshStandardMaterial` exclusively for solid objects.
- **Matte toy finish:** Keep `roughness` between `0.78` and `0.92`, and `metalness` at `0.0` (only allow `metalness: 0.25` and `roughness: 0.4` for tiny metal accents like buckets, handles, or nails).
- **Water surfaces:** Slightly smoother (`roughness: 0.22`, `opacity: 0.86`, `transparent: true`) with expanding/fading `RingGeometry` ripples driven deterministically by time `t`.
- **Procedural details:** Generate wood planks, roof tiles, or signage via HTML5 `<canvas>` + `THREE.CanvasTexture` instead of external image files.

## 3. Lighting & Atmosphere Rig

- Default preset: `createRiggedLighting(scene, renderer, { preset: 'daylight' })` or `'goldenHour'` for warm storytelling.
- Always call `lighting.fitShadowsToWorld(worldRoot, 3)` after assembling static geometry.
- Soft grounded shadows (`PCFSoftShadowMap`, `shadowMapSize: 2048`) are mandatory—they sell the miniature scale.

## 4. Curated Palette (Desaturated Warm & Earthy)

Never invent raw primary colors (`#FF0000`, `#00FF00`, `#0000FF`). Select from these tokens:

| Role          | Hex                   | Usage                                                    |
| ------------- | --------------------- | -------------------------------------------------------- |
| Meadow Grass  | `#86A873` / `#6F925E` | Ground slab, hills                                       |
| Earth Rim     | `#9C7A54` / `#7C5E3E` | Diorama cross-section, soil                              |
| Warm Cream    | `#F4EDE2`             | Walls, ducks, paper labels                               |
| Terracotta    | `#D96B43`             | Roofs, accent caps, focal props                          |
| Bamboo / Wood | `#D4A359` / `#B58443` | Stilt cages, crates, fences                              |
| Pond Water    | `#63A4B8`             | Ponds, rivers (lerp to `#6E8C5A` for algae/murky states) |
| Deep Foliage  | `#4F7D4B` / `#467044` | Tree canopies, bushes                                    |
| Ink Charcoal  | `#1E242B`             | Eyes, HUD backgrounds, crisp UI text                     |
| Signal Amber  | `#F59E0B`             | HUD accent stripe, active indicator                      |

## 5. Signature Motion & Anti-Slop Guardrails

- **Build-up motion:** Introduce structures using staggered `springPop()` upward from a grounded pivot (`scale` from `0.0001` to `1`).
- **Idle life:** Subtle `Math.sin(t * speed + phase)` bobbing for floating items/ducks and gentle sway (`<= 0.03 rad`) for trees.
- **HUD styling:** Crisp solid `#1E242B` pills/bars with `#F4EDE2` text and `#F59E0B` accent border in Plus Jakarta Sans. Zero glassmorphism, zero gradients.
- **Anti-slop bans:**
  - Never leave a prop ungrounded (`groundObject` or `stackOnTop` required).
  - Never use glossy plastic (`roughness < 0.5`) on terrain, wood, or foliage.
  - Never animate characters with complex limb bending; stick to clean pivot rotations (waving, nodding, gliding).

## Quick Code Recipe: Grounded Staggered Build-Up

```js
function buildBambooPost(x, z, height = 2.4) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, height, 10),
    new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.86 }),
  );
  const pivot = new THREE.Group();
  groundObject(mesh, 0);
  pivot.add(mesh);
  pivot.position.set(x, 0, z);
  enableShadows(pivot);
  return pivot;
}
// Inside renderAt(t):
// const s = Math.max(0.0001, springPop(segmentProgress(t, startTime, 0.55)));
// pivot.scale.set(1, s, 1); // grows cleanly upward like construction
```
