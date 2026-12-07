# Core: Modular 1-World Architecture & Episodic Continuity

To keep HTML entry files concise (zero `composition_file_too_large` lint warnings) and enable multi-episode series to share one persistent 3D world without copy-pasting geometry, `dolly3d` separates scene code into clean ES modules.

## 1. When to Use Modular Split vs Single HTML

- **Single-File Scene (`< 260` lines):** Acceptable for quick standalone tests or simple single-beat props.
- **Modular Scene (Mandatory for Episodic Series or Multi-Beat Worlds `> 260` lines):** Split the episode directory into focused ES modules:
  ```text
  episodes/
    world-state.json        # Shared persistent memory across all episodes
    ep01/
      index.html            # Lean composition shell (~150-220 lines): DOM, style tokens, mountDollyRuntime()
      world.js              # Persistent 1-world geometry, ground, landmarks & deterministic updateWorld(t)
      camera.js             # Episode camera spline & deterministic updateCamera(camera, t)
    ep02/
      index.html            # Lean composition shell importing ../ep01/world.js + local ep02 additions
      additions.js          # New structures/actors added in Episode 2 (checked against world-state zones)
      camera.js             # Continues seamlessly from world-state.json cameraEnd
  ```

## 2. Module Responsibilities & Contracts

index.html (Thin Composition Entry)

- Declares #stage with explicit HyperFrames attributes (data-composition-id, data-width, data-height, data-fps, data-duration).

- Keeps HTML + CSS + orchestration under 250 lines so hyperframes lint passes with 0 errors and 0 warnings.

- Loads vo-transcript.json (if present) and world-state.json (if episodic), initializes world.js and camera.js, wires createSubtitleRenderer(), and mounts mountDollyRuntime().

world.js (Reusable Persistent 1-World)

- Exports buildWorld(scene, lighting, options) returning { worldRoot, actors, updateWorld }.

- Uses groundObject(), stackOnTop(), snapToGrid(), and enableShadows() on every prop.

- Calls lighting.fitShadowsToWorld(worldRoot, 3) once after adding static and animated world bounds.

- Exports updateWorld(t, timeline) driven strictly by timestamp t (never internal clocks).

- Episode 2+ Reuse: Subsequent episodes import buildWorld from ../ep01/world.js with { immediateReveal: true } so established landmarks are already standing while new Episode 2 structures animate in.

camera.js (Spline & Episodic Handoff)

- Exports buildCamera(worldState) returning { cameraPath, updateCamera }.

- Uses resolveEpisodicEntry(worldState, defaultStartPos, defaultStartTarget) from /assets/primitives/index.js so Episode 2+ starts at the exact cameraEnd saved by Episode 1.

## 3. Persistent world-state.json Schema

Store world-state.json at the series root (e.g., episodes/world-state.json) and pass --update-state during Visual Self-QA:
{
"worldId": "harbor-village",
"style": "diorama-toy",
"episode": 1,
"zones": [
{ "id": "lighthouse", "x": -3.5, "z": -2.5, "radius": 1.8 },
{ "id": "harbor-pier", "x": 1.5, "z": 2.0, "radius": 2.6 }
],
"actors": ["lighthouse", "harbor-pier", "cargo-boat"],
"cameraEnd": {
"position": [-9.5, 6.8, -6.2],
"target": [0.5, 1.3, 0.2]
},
"history": [
{ "episode": 1, "summary": "Built lighthouse and harbor pier on island base" }
]
}

## 4. Episodic QA & Handoff Workflow

1. Run snap.mjs on Episode 1 with --update-state to write cameraEnd automatically:
   node scripts/snap.mjs --file episodes/ep01/index.html --ratio 16:9 --update-state episodes/world-state.json

2. Verify that episodes/world-state.json now holds Episode 1's exact final cameraEnd coordinates.

3. Build Episode 2 importing ../ep01/world.js, place new structures using non-overlapping coordinates verified with isZoneOccupied(), and run snap.mjs on Episode 2 with --update-state to advance cameraEnd for Episode 3.
