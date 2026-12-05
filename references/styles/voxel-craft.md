# Style Pack: Voxel Craft (`voxel-craft`)

> **Isolation rule:** Load this file ONLY when the active style is `voxel-craft`. Never mix rules from `diorama-toy` or `toon-explainer`.

## Visual Identity

Crisp isometric/architectural block world inspired by handcrafted voxel dioramas. Every tree, cloud, vehicle, character, and ripple is composed strictly of aligned cubes on a uniform spatial grid.

---

## 1. Geometry Grammar

- **Allowed primitive:** `THREE.BoxGeometry` ONLY (unit cube `1x1x1`, half-voxel `0.5x0.5x0.5`, or integer multiples thereof).
- **Strict grid lock:** Every static voxel center must align to the active grid (`VOXEL_SIZE = 0.5` or `1.0`). Use `snapToGrid()` for placement.
- **Strict rotation lock:** Static buildings, trees, terrain, and props may only rotate in `90°` increments (`0`, `Math.PI / 2`, `Math.PI`, `3 * Math.PI / 2`). Only moving actors (vehicles, characters, falling blocks) may tilt briefly during motion.
- **Batching mandatory:** For scenes exceeding 40 voxels of the same size, batch static voxels into `THREE.InstancedMesh` with per-instance color (`setColorAt`) for fast, crisp WebGL rendering.
- **Forbidden:** `SphereGeometry`, `CylinderGeometry`, `ConeGeometry`, `CapsuleGeometry`, `TorusGeometry`, or diagonal/beveled curves.

## 2. Material & Surface Recipe

- Use `THREE.MeshStandardMaterial` with `roughness: 0.85`, `metalness: 0.0`, and `flatShading: true`.
- Keep faces clean and matte so directional sunlight clearly separates top (brightest), side (mid), and shadowed (darkest) block faces.
- Add subtle tonal variation across neighboring terrain/foliage voxels by alternating 2–3 palette shades via `seededRandom(seed)`—never leave large 10x10 flat planes in a single uniform color.

## 3. Lighting & Atmosphere Rig

- Default preset: `createRiggedLighting(scene, renderer, { preset: 'daylight', sunPosition: [22, 32, 14] })` — strong angled key light creates readable stepped shadows across voxel terraces.
- Keep `fogNear` generous (`40+`) so crisp geometric silhouettes stay sharp.
- Always call `lighting.fitShadowsToWorld(worldRoot, 4)`.

## 4. Curated Palette (Crisp Architectural Voxel)

Never invent raw primary colors. Use alternating base + shade pairs to give block grids depth:

| Role         | Primary Hex | Alternate Shade    | Usage                           |
| ------------ | ----------- | ------------------ | ------------------------------- |
| Grass Voxel  | `#74A557`   | `#67944C`          | Terrain top layer               |
| Dirt / Soil  | `#8C6239`   | `#7A532F`          | Sub-surface layers              |
| Stone / Road | `#94A3B8`   | `#7E8DA2`          | Paths, bridges, foundations     |
| Brick / Roof | `#C85A32`   | `#B24C28`          | Roofs, industrial accents       |
| Timber       | `#B6895B`   | `#9E7349`          | Trunks, planks, fences          |
| Foliage      | `#4A7C44`   | `#3D6838`          | Stepped voxel tree crowns       |
| Water Voxel  | `#4EA8C4`   | `#3F93AF`          | Rivers, ponds (stepped layers)  |
| Cloud / Wall | `#F1F5F9`   | `#E2E8F0`          | Walls, blocky clouds            |
| HUD Dark     | `#0F172A`   | `#F59E0B` (accent) | Hard-edged 0px-radius UI blocks |

## 5. Signature Motion & Anti-Slop Guardrails

- **Block-drop assembly:** Animate structures appearing layer-by-layer (bottom Y to top Y) by dropping blocks vertically (`+2.5` units down to resting Y) with `easeOutCubic` or snapping scale cleanly on beat.
- **Stepped movement:** Moving voxel actors can hop slightly (`Math.abs(Math.sin(t * freq)) * 0.25`) to feel tactile and playful.
- **HUD styling:** Strict `border-radius: 0px`, crisp `2px` solid border, Plus Jakarta Sans bold with tabular numerals.
- **Anti-slop bans:**
  - Zero spheres, cylinders, or smooth cones anywhere in the scene.
  - Zero Z-fighting: never let two voxels occupy the same grid coordinate.
  - Never use `Math.random()` for color variation; always pass `seededRandom(seed)`.

## Quick Code Recipe: Instanced Voxel Builder

```js
function createVoxelLayer(voxels, size = 1) {
  const geo = new THREE.BoxGeometry(size, size, size);
  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.85,
    metalness: 0.0,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, voxels.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  voxels.forEach((v, i) => {
    dummy.position.set(v.x * size, v.y * size + size * 0.5, v.z * size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.setHex(v.color));
  });

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
```
