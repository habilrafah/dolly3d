# Core: HyperFrames Bridge & Deterministic Clock

All `dolly3d` scenes must render identically whether scrubbed forward, backward, jumped randomly via `hf-seek`, or exported frame-by-frame to MP4.

## Mandatory Rules

1. **Single Pure Render Function:** Drive every transform, scale, opacity, shader uniform, camera position, and HTML overlay strictly inside `renderAt(t)`, where `t` is absolute timeline time in seconds (`0 <= t <= DURATION`).
2. **Never Accumulate State Across Frames:**
   - **Forbidden:** `mesh.rotation.y += 0.01`, `pos.x += speed * deltaTime`, physics engines stepped by `requestAnimationFrame`, or `Math.random()` inside `renderAt(t)`.
   - **Required:** Compute exact state from `t` (e.g., `mesh.rotation.y = t * 0.6`, `segmentProgress(t, start, dur)`, and `seededRandom(seed)` called once during scene setup).
3. **WebGL Capture Safety:** Initialize `THREE.WebGLRenderer` with `preserveDrawingBuffer: true` and `antialias: true` to prevent blank/black frames during headless capture.
4. **HyperFrames Event Contract:** Listen to `window.addEventListener('hf-seek', ...)` and immediately stop any browser preview `requestAnimationFrame` loop once `hf-seek` or `window.__dolly.seek()` is called.
5. **Preload Everything Before `t = 0`:** Procedural textures (`CanvasTexture`), gradient maps, geometries, and any external assets must be fully constructed before the initial `renderAt(0)` call. Never fetch assets lazily inside `renderAt(t)`.

## Required Global API (`window.__dolly`)

Every generated HTML scene must expose this interface for `scripts/snap.mjs` and episode continuity extraction:

```js
window.__dolly = {
  duration: DURATION,
  fps: FPS,
  seek(t) {
    stopPreviewLoop("snap/api");
    renderAt(t);
  },
  getCameraEnd() {
    const pos = cameraPath.getPoint(1);
    const target = cameraPath.getTarget(1);
    return {
      position: [
        Number(pos.x.toFixed(3)),
        Number(pos.y.toFixed(3)),
        Number(pos.z.toFixed(3)),
      ],
      target: [
        Number(target.x.toFixed(3)),
        Number(target.y.toFixed(3)),
        Number(target.z.toFixed(3)),
      ],
    };
  },
};
```
