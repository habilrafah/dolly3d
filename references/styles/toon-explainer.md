# Style Pack: Toon Explainer (`toon-explainer`)

> **Isolation rule:** Load this file ONLY when the active style is `toon-explainer`. Never mix rules from `diorama-toy` or `voxel-craft`.

## Visual Identity

Editorial technical illustration brought into 3D space. Flat stepped cel-shading, crisp dark ink outlines, exploded-view cutaways, and precision HTML callout labels anchored directly to 3D world coordinates.

---

## 1. Geometry Grammar

- **Allowed primitives:** Clean mechanical and architectural forms (`BoxGeometry`, `CylinderGeometry`, `TubeGeometry`, `ExtrudeGeometry`, `TorusGeometry`, `SphereGeometry` with clean radial segments `>= 20`).
- **Cutaway & exploded views:** Favor cross-sections, sliding panels, and layered mechanical separation along a single axis (Y or X) so internal mechanisms are immediately clear.
- **Ink outlines mandatory:** Every hero mesh must feature crisp dark outlines using either `THREE.EdgesGeometry` (`LineSegments` for mechanical/architectural edges) or inverted-hull `BackSide` shell meshes (for rounded silhouettes).
- **Forbidden:** Muddy noisy terrain, cluttered background props that compete with the focal mechanism, unoutlined low-contrast blobs.

## 2. Material & Surface Recipe

- Use `THREE.MeshToonMaterial` with a custom 3-tone or 4-tone `THREE.DataTexture` gradient map (`NearestFilter` mandatory so shading bands stay crisp, not blurry).
- **Outline color:** Deep ink `#18181B` (never pure muddy gray).
- **Ghost/cutaway shells:** When revealing interior components, render the outer casing with `transparent: true`, `opacity: 0.22`, `depthWrite: false`, plus crisp `EdgesGeometry` wireframe lines.

## 3. Lighting & Atmosphere Rig

- Default preset: `createRiggedLighting(scene, renderer, { preset: 'softStudio', fog: false })` — clean paper/studio backdrop (`#F4F1EA` or `#F8FAFC`) maximizes diagram legibility.
- Disable heavy distance fog so technical callouts and line work remain razor sharp across the entire frame.
- Use crisp directional shadow projection onto a clean studio floor plane (`ShadowMaterial({ opacity: 0.14 })`) rather than a busy landscape.

## 4. Curated Palette (Editorial Ink & Diagram)

High-contrast ink + paper base paired with purposeful semantic signal colors (use color to encode meaning: intake, output, heat, structure):

| Role               | Hex                   | Usage                                      |
| ------------------ | --------------------- | ------------------------------------------ |
| Studio Paper       | `#F4F1EA`             | Scene background                           |
| Ink Outline        | `#18181B`             | Edges, outlines, primary typography        |
| Structural Neutral | `#E5E0D5` / `#CBD5E1` | Housing, casing, inactive parts            |
| Primary Signal     | `#E05A33`             | Active mechanism, focal component          |
| Secondary Signal   | `#2563EB`             | Airflow, water flow, electrical paths      |
| Tertiary Signal    | `#16A34A`             | Safe state, energy output, growth          |
| Caution / Metric   | `#D97706`             | Warnings, thermal highlights, callout dots |

## 5. Signature Motion, 3D-to-2D Callouts & Anti-Slop Guardrails

- **Mechanical choreography:** Animate exploded views, rotating gears, flowing indicator beads along `TubeGeometry` paths, and clean slide-apart cutaways using `easeInOutCubic`.
- **Anchored 3D-to-2D Callouts:** Project key 3D anchor points (`worldPos.project(camera)`) into screen pixel coordinates inside `renderAt(t)` so HTML annotation pills stay locked to moving 3D parts.
- **HUD styling:** Paper-and-ink aesthetic (`#F4F1EA` card with `2px solid #18181B` border and hard `3px 3px 0 #18181B` offset shadow, Plus Jakarta Sans with tabular numerals). Zero blur, zero gradients.
- **Anti-slop bans:**
  - Never use `MeshToonMaterial` without a `NearestFilter` `DataTexture` gradient map (default Three.js toon shading looks blurry/plastic).
  - Never overcrowd the viewport with more than 3 active callout labels at the same timestamp `t`.
  - Never let callout boxes overlap the central focal mechanism.

## Quick Code Recipe: Crisp 3-Step Toon Material + Ink Edges

```js
function createToonGradientMap() {
  const data = new Uint8Array([90, 175, 255]); // 3 crisp cel bands
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function addInkEdges(mesh, thresholdAngle = 22, color = 0x18181b) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color }),
  );
  mesh.add(line);
  return line;
}

// 3D-to-2D screen projection helper for HTML callouts inside renderAt(t):
function projectToScreen(vec3, camera, width, height) {
  const v = vec3.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * width,
    y: (-v.y * 0.5 + 0.5) * height,
    visible: v.z < 1,
  };
}
```
