# Core: Living World & Atmospheric Craft

Static flat slabs and empty monochrome backgrounds make 3D dioramas feel sterile—especially in `9:16` vertical frames where the top 35% of the viewport is open sky. Use the deterministic Living World primitives from `/assets/primitives/index.js` to give every diorama organic topography, sky depth, and subtle life.

## 1. Contoured Terrain & Organic Rivers (`terrain.js`)

- **Replace Flat Slabs:** Use `createDioramaTerrain()` instead of plain `BoxGeometry` ground plates whenever staging outdoor valleys, villages, or islands. It carves gentle hills, blends grass/hill/sand-bank/riverbed vertex colors, and seals the diorama edge with an earthen skirt and wooden plinth.
- **Flatten Building Footprints:** Pass `flatZones: [{ x, z, radius, y }]` into `createDioramaTerrain()` for every major structure so foundations sit flush without corners poking out of slopes.
- **Ground Everything on `getSurfaceY(x, z)`:** Place trees, houses, fences, bushes, and walking figures using `terrain.getSurfaceY(x, z)`—never hardcode `y = 0` on contoured terrain.
- **Natural Meandering Rivers:** Pair `createMeanderingRiverFn()` with `createRiverWater()`. Avoid straight white dashed lines down the center of a river (which read like highway lane markings); use organic curved streamlines and place `createWaterRipples()` around waterwheels, piers, or boats.
- **Anchor Bankside Props Dynamically:** Compute riverside prop coordinates from `river.centerX(z)` so mills, bridges, and docks stay aligned with the meander curve.

## 2. Sky Depth, Clouds & Weather (`atmosphere.js`)

- **Fill Vertical `9:16` Sky Space:** Add `createSkyBackdrop()` (with `camera.far >= 220` so the `radius: 95` sky dome never clips) plus `createCloudLayer({ minY: 5.8, maxY: 9.2 })` so the upper third of portrait frames has atmospheric depth instead of a flat void.
- **Deterministic Weather & Mood:** Use `createWeatherSystem({ type: 'rain' | 'snow' | 'fireflies' | 'petals' })` inside `update(t, intensity)`. Because it runs on a single `InstancedMesh`, it adds strong atmosphere at minimal render cost.
- **Time-of-Day Transitions:** Smoothly lerp sky colors via `sky.setColors(...)` and ramp up `fireflies` intensity alongside glowing cottage windows during dusk beats.

## 3. Subtle Life & Micro-Vegetation (`life.js`)

- **Sky Motion:** Add `createBirdFlock()` orbiting gently above the diorama to bring natural life to the upper frame without distracting from the hero subject.
- **Grounded Locomotion:** Use `createVillagerWalker({ waypoints, getSurfaceY: terrain.getSurfaceY })` for small stylized characters walking along meadow paths. Always keep waypoints well clear of `terrain.isInRiver(x, z)` and building footprints.
- **Scatter Micro-Details Safely:** Populate empty meadow gaps with `createVegetationCluster()` passing an `excludeFn(x, z)` that rejects riverbeds, buildings, and walking paths.
