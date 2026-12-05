# Core: Persistent 1-World Continuity (`world-state.json`)

`dolly3d` is designed for multi-episode 3D series set inside one shared, evolving world. Continuity between Episode `N` and Episode `N + 1` is governed by a `world-state.json` file stored alongside the episode HTML files.

## 1. Standard Schema (`world-state.json`)

```json
{
  "worldId": "desa-eksperimen",
  "style": "diorama-toy",
  "episode": 1,
  "timeOfDay": "daylight",
  "cameraEnd": {
    "position": [-11.0, 8.5, -7.0],
    "target": [0.0, 1.2, 0.0]
  },
  "zones": [
    {
      "id": "zone-pond-coop",
      "name": "Kolam Bebek 2 Lantai",
      "center": [0, 0, 0],
      "footprint": [10, 10],
      "builtInEpisode": 1,
      "status": "active",
      "notes": "Two-tier bamboo coop over fish pond with wooden walkway."
    }
  ],
  "actors": [
    {
      "id": "mascot-host",
      "type": "chibi-host",
      "position": [3.5, 0, 3.2],
      "notes": "Red cap figurine standing by the pond fence."
    }
  ],
  "history": ["Ep 1: Built two-tier duck coop over the main village pond."]
}
```

## 2. Starting Episode N + 1 From Previous State

When a user asks to continue an existing series and provides (or has in the workspace) world-state.json:

1. Lock the Style: Inherit style strictly—never switch style packs mid-series unless explicitly commanded.

2. Match Camera Entry: Set Episode N + 1's first camera control point and first target to match cameraEnd.position and cameraEnd.target from Episode N (or smoothly orbit out from it) for seamless continuity.

3. Preserve Existing Zones: Every zone in zones[] with builtInEpisode < currentEpisode must already exist at full scale (scale = 1, no pop-in replay) in the background or adjacent lot—never erase prior episode builds.

4. Allocate Non-Overlapping New Zone: Place Episode N + 1's new construction in an unoccupied (x, z) coordinate region adjacent to existing zones, verifying zero overlap against previous center + footprint.

## 3. Updating world-state.json After Episode Completion

After Visual QA passes:

1. Read cameraEnd from .qa-snaps/report.json (exported automatically from window.\_\_dolly.getCameraEnd()).

2. Increment episode, update cameraEnd, append the newly constructed zone to zones[], update any moved actors[], and append a 1-line summary to history[].

3. Write the updated world-state.json so the next chat session can pick up seamlessly.
