# Core: Real-World Maps & GeoJSON/DEM Build-Time Sync

Whenever a scene depicts real countries, islands, historical routes, or geographic journeys, never draw crude guessed shapes by hand and never call live map APIs during Three.js / HyperFrames rendering. Sync real geographic geometry once at **build time** into a local `map-data.json`, then render deterministically offline.

## 1. Build-Time Data Sync (`scripts/fetch-map.mjs`)

Generate a lightweight, deterministic local JSON asset before writing scene code:

# Option A — Fetch boundary from OpenStreetMap Nominatim + optional NxN DEM elevation grid

node scripts/fetch-map.mjs --query "Java, Indonesia" --out episodes/ep01/map-data.json --simplify 0.04 --min-area 0.005 --dem-grid 8

# Option B — Normalize an existing local GeoJSON file

node scripts/fetch-map.mjs --input raw-border.geojson --out episodes/ep01/map-data.json --simplify 0.02 --min-area 0.002

- Keep Geometry Lightweight: Tune --simplify (0.01–0.05 degrees) and --min-area so total coastline vertices stay roughly 80–600 points—fast to extrude and crisp in diorama style.

- Zero-Network Render Guarantee: Commit or keep map-data.json alongside the scene and load it with loadMapData('/path/to/map-data.json') using a root-relative path.

## 2. Deterministic 3D Map Primitives (assets/primitives/geomap.js)

- createGeoMapMesh(mapData, options): Projects [lon, lat] using cos(lat) correction (+X = East, -Z = North), builds the ocean slab, subtle nautical grid, wooden plinth, extruded beveled landmasses, and optional stylized highland peaks from mapData.dem.

- Match Board Proportions to Geography: For wide east-west islands/regions (like Java or Indonesia), use a rectangular board (width: 22, depth: 11) rather than a square slab so there is minimal wasted ocean space.

- createGeoRoute(map, waypoints, options): Builds a curved 3D TubeGeometry route revealed progressively from 0..1 via setDrawRange (zero per-frame geometry allocation) plus an animated traveler beacon.

- createGeoPin(map, { lon, lat, ... }): Anchors stylized 3D diorama pins directly to real geographic coordinates with springPop() reveals and pulsing ground rings.

## 3. Staging & Framing Rules

- Pair createGeoMapMesh() with createSkyBackdrop() and high/distant createCloudLayer({ minY: 7.5, maxY: 10.5 }) (pushed behind the map at z = -8 or further) so clouds add depth without blocking camera sweeps.

- Sync pin reveal timings with the route traveler's progress u so each city marker pops up right as the animated route reaches it.
