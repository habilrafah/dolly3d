# Core: Camera Choreography & Framing

A `dolly3d` video moves like a physical camera gliding on a smooth dolly track through one continuous world—never abrupt slideshow cuts unless explicitly requested.

## 1. One-Take Rail Architecture

- Always drive camera movement with `createCameraPath({ points, targets })` from `assets/primitives/index.js`.
- Use at least **3 to 5 control points** for a 10–30 second scene so the path curves naturally around focal subjects rather than flying in a rigid straight line.
- Pair `cameraPath.apply(camera, easeInOutCubic(u))` with a smooth `targets` rail so `lookAt` transitions gently between zones without snapping.

## 2. Shot Size Progression (Avoid Static Wide Shots)

Structure every scene with deliberate visual rhythm across its timeline:

1. **Establishing Shot (0%–20%):** Elevated 3/4 view showing the diorama/world context and spatial layout.
2. **Approach / Medium Shot (20%–55%):** Dolly in closer as key structures build up (`springPop`) or mechanisms begin operating.
3. **Hero Detail / Close-Up (55%–80%):** Move directly toward the focal subject (e.g., cross-section, pond interior, character action, or metric zone) so details fill the frame.
4. **Resolution / Pull-Back (80%–100%):** Glide to a clean resting composition that doubles as the handoff position (`cameraEnd`) for the next episode.

## 3. Collision & Aspect Ratio Safety

- **Never clip through geometry:** Keep every camera control point at least `2.0` units away from tall buildings, trees, and ground (`y >= 1.5` unless intentionally doing a low-angle macro shot over clear ground).
- **FOV discipline:** Default to `40–45°` for natural miniature/architectural proportions. Avoid wide-angle distortion (`> 60°`) unless stylized intentionally.
- **Aspect-ratio framing & platform safe-zones:**
  - `16:9` (landscape): Position focal subjects near the center or rule-of-thirds; keep top `7%` and bottom `10%` clear for titles/captions.
  - `9:16` (vertical Reels/TikTok): Pull camera distance back by **35–45%** relative to `16:9`—and add an extra **+10% pull-back margin** during side-orbit keyframes so wide roofs, signs, and side structures never touch the left/right edges. Keep focal geometry and HUD elements inside the clear safe zone (`top >= 12%`, `right >= 15%`, `bottom >= 22%`, `left >= 5%`). Verify visually using the built-in `G` safe-zone guide during preview.
