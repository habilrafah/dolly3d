# Core: Mandatory Visual Self-QA Protocol

Never deliver a generated 3D scene without rendering and inspecting actual keyframes first.

## 1. Run Automated Keyframe Capture

After writing or updating the scene HTML file, execute `scripts/snap.mjs` matching the requested aspect ratio:

# Landscape 16:9 (default)

node scripts/snap.mjs --file path/to/scene.html --ratio 16:9

# Vertical 9:16 (Reels / TikTok)

node scripts/snap.mjs --file path/to/scene.html --ratio 9:16

This outputs 5 timestamped PNGs (0%, 25%, 50%, 75%, 100%) plus report.json into .qa-snaps/.

## 2. Inspect Every Captured Frame & report.json

Open and inspect all 5 generated PNGs and .qa-snaps/report.json against this pass/fail checklist:

[ ] Zero Runtime Errors: report.json has "errors": [] (no missing imports, WebGL errors, or syntax issues).

[ ] No Blank / Black Frames: Every PNG shows lit 3D geometry and background sky/studio clearly.

[ ] Groundedness Check: All buildings, trees, props, and characters sit flush on y = 0 or stacked surfaces—zero floating gaps or unintended ground sinking.

[ ] Framing & Collision Check: The camera never clips inside a wall, tree canopy, or ground slab; focal subjects remain clearly framed without awkward edge cropping.

[ ] HUD & Caption Legibility: Badges, callouts, and subtitles are sharp, legible, properly aligned, and never obscure the primary 3D focal point.

[ ] Style Isolation Compliance: Geometry, materials, lighting, and colors strictly obey the single active Style Pack (e.g., zero spheres in voxel-craft, crisp toon bands + outlines in toon-explainer, matte figurines in diorama-toy).

[ ] Progression & Motion Check: Compare snap-00 through snap-04 to confirm visible camera travel and progressive scene animation—not a frozen static shot.

## 3. Fix-and-Resnap Rule

If any checklist item fails, fix the scene code and re-run scripts/snap.mjs until all 5 frames pass cleanly. Only hand off the scene (and update world-state.json if episodic) after a clean QA pass.
