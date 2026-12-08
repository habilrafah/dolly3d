import * as THREE from "three";
import { clamp, lerp, springPop } from "./deterministic.js";
import { enableShadows } from "./grounding.js";

/**
 * Loads a pre-baked local map-data.json asset (zero external API calls at render time).
 */
export async function loadMapData(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load map data (${res.status}): ${url}`);
  }
  return res.json();
}

/**
 * Creates a cos(lat)-corrected local planar projection mapping [lon, lat]
 * into Three.js XZ diorama coordinates (+X = East, -Z = North).
 */
export function createGeoProjection({
  bounds,
  width = 16,
  depth = 16,
  padding = 1.4,
} = {}) {
  const centerLon = (bounds.minLon + bounds.maxLon) * 0.5;
  const centerLat = (bounds.minLat + bounds.maxLat) * 0.5;
  const cosLat = Math.max(0.2, Math.cos((centerLat * Math.PI) / 180));

  const spanLon = Math.max(0.0001, (bounds.maxLon - bounds.minLon) * cosLat);
  const spanLat = Math.max(0.0001, bounds.maxLat - bounds.minLat);

  const usableW = Math.max(2, width - padding * 2);
  const usableD = Math.max(2, depth - padding * 2);
  const scale = Math.min(usableW / spanLon, usableD / spanLat);

  function project(lon, lat) {
    const x = (lon - centerLon) * cosLat * scale;
    const z = -(lat - centerLat) * scale;
    return [x, z];
  }

  return { project, centerLon, centerLat, cosLat, scale, bounds };
}

/**
 * Bilinearly samples elevation (meters) from an optional build-time DEM grid.
 */
function sampleDemMeters(dem, bounds, lon, lat) {
  if (!dem || !Array.isArray(dem.values) || dem.cols < 2 || dem.rows < 2) {
    return 0;
  }
  const u = clamp(
    (lon - bounds.minLon) / Math.max(0.0001, bounds.maxLon - bounds.minLon),
    0,
    1,
  );
  const v = clamp(
    (bounds.maxLat - lat) / Math.max(0.0001, bounds.maxLat - bounds.minLat),
    0,
    1,
  );

  const fx = u * (dem.cols - 1);
  const fy = v * (dem.rows - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(dem.cols - 1, x0 + 1);
  const y1 = Math.min(dem.rows - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const v00 = dem.values[y0 * dem.cols + x0] ?? 0;
  const v10 = dem.values[y0 * dem.cols + x1] ?? 0;
  const v01 = dem.values[y1 * dem.cols + x0] ?? 0;
  const v11 = dem.values[y1 * dem.cols + x1] ?? 0;

  const top = lerp(v00, v10, tx);
  const bottom = lerp(v01, v11, tx);
  return lerp(top, bottom, ty);
}

/**
 * Builds a stylized 3D diorama map from local map-data.json:
 * ocean slab, wooden plinth, extruded GeoJSON landmasses, and optional DEM relief cones.
 */
export function createGeoMapMesh(
  mapData,
  {
    width = 18,
    depth = 16,
    padding = 1.6,
    landHeight = 0.42,
    bevelSize = 0.06,
    bevelThickness = 0.06,
    oceanColor = 0x5296c4,
    plinthColor = 0x765438,
    landPalette = [0x82a86b, 0x729c5e, 0x91b374, 0x678f56],
    demReliefScale = 0.65,
    showDemPeaks = true,
  } = {},
) {
  const projection = createGeoProjection({
    bounds: mapData.bounds,
    width,
    depth,
    padding,
  });

  const group = new THREE.Group();

  // Ocean basin (top surface at y = 0)
  const ocean = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.72, depth),
    new THREE.MeshStandardMaterial({
      color: oceanColor,
      roughness: 0.34,
      metalness: 0.06,
    }),
  );
  ocean.position.y = -0.36;
  ocean.receiveShadow = true;
  group.add(ocean);

  // Subtle nautical coordinate grid lines etched onto the ocean
  const gridGroup = new THREE.Group();
  const gridMat = new THREE.MeshBasicMaterial({
    color: 0xd9eef9,
    transparent: true,
    opacity: 0.16,
  });
  const gridStepsX = 6;
  const gridStepsZ = 6;
  for (let i = 1; i < gridStepsX; i++) {
    const gx = -width * 0.5 + (i / gridStepsX) * width;
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.008, depth - 0.3),
      gridMat,
    );
    line.position.set(gx, 0.005, 0);
    gridGroup.add(line);
  }
  for (let i = 1; i < gridStepsZ; i++) {
    const gz = -depth * 0.5 + (i / gridStepsZ) * depth;
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.3, 0.008, 0.025),
      gridMat,
    );
    line.position.set(0, 0.005, gz);
    gridGroup.add(line);
  }
  group.add(gridGroup);

  // Wooden diorama plinth underneath ocean
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.45, 0.6, depth + 0.45),
    new THREE.MeshStandardMaterial({ color: plinthColor, roughness: 0.9 }),
  );
  plinth.position.y = -1.02;
  group.add(plinth);

  // Extruded GeoJSON landmasses
  const landGroup = new THREE.Group();
  const regionMeshes = {};

  (mapData.regions || []).forEach((region, idx) => {
    const regionGroup = new THREE.Group();
    const fillHex = region.color || landPalette[idx % landPalette.length];
    const landMat = new THREE.MeshStandardMaterial({
      color: fillHex,
      roughness: 0.86,
      metalness: 0.0,
    });

    for (const poly of region.polygons || []) {
      if (!poly.outer || poly.outer.length < 3) continue;

      const shape = new THREE.Shape();
      poly.outer.forEach(([lon, lat], pIdx) => {
        const [x, z] = projection.project(lon, lat);
        // After rotateX(-PI/2): (sx, sy, sz) -> (sx, sz, -sy), so sy = -z preserves North (-Z)
        if (pIdx === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      });
      shape.closePath();

      for (const hole of poly.holes || []) {
        if (hole.length < 3) continue;
        const holePath = new THREE.Path();
        hole.forEach(([lon, lat], pIdx) => {
          const [x, z] = projection.project(lon, lat);
          if (pIdx === 0) holePath.moveTo(x, -z);
          else holePath.lineTo(x, -z);
        });
        holePath.closePath();
        shape.holes.push(holePath);
      }

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: landHeight,
        bevelEnabled: bevelSize > 0,
        bevelSegments: 2,
        steps: 1,
        bevelSize,
        bevelThickness,
      });
      geo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(geo, landMat);
      mesh.position.y = 0.01;
      regionGroup.add(mesh);
    }

    enableShadows(regionGroup);
    landGroup.add(regionGroup);
    regionMeshes[region.id] = regionGroup;
  });

  group.add(landGroup);

  const landTopY = landHeight + bevelThickness + 0.01;

  // Optional stylized highland peaks derived from build-time DEM elevation grid
  if (showDemPeaks && mapData.dem && mapData.dem.maxElev > 200) {
    const { cols, rows, maxElev, values } = mapData.dem;
    const peakGroup = new THREE.Group();
    const peakMat = new THREE.MeshStandardMaterial({
      color: 0x62834e,
      roughness: 0.9,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x9aa48c,
      roughness: 0.88,
    });

    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1);
      const lat =
        mapData.bounds.maxLat -
        v * (mapData.bounds.maxLat - mapData.bounds.minLat);
      for (let c = 0; c < cols; c++) {
        const elev = values[r * cols + c] ?? 0;
        if (elev < 280) continue;
        const u = c / (cols - 1);
        const lon =
          mapData.bounds.minLon +
          u * (mapData.bounds.maxLon - mapData.bounds.minLon);
        const [x, z] = projection.project(lon, lat);

        const norm = clamp(elev / Math.max(800, maxElev), 0.15, 1);
        const h = norm * demReliefScale;
        const rad = 0.24 + norm * 0.26;
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(rad, h, 6),
          norm > 0.72 ? capMat : peakMat,
        );
        cone.position.set(x, landTopY + h * 0.45, z);
        peakGroup.add(cone);
      }
    }
    enableShadows(peakGroup);
    group.add(peakGroup);
  }

  function getSurfaceY(lon, lat, onLand = true) {
    if (!onLand) return 0.04;
    let y = landTopY;
    if (mapData.dem && mapData.dem.maxElev > 200) {
      const elev = sampleDemMeters(mapData.dem, mapData.bounds, lon, lat);
      if (elev > 200) {
        y +=
          clamp(elev / Math.max(800, mapData.dem.maxElev), 0, 1) *
          demReliefScale *
          0.35;
      }
    }
    return y;
  }

  return {
    group,
    landGroup,
    regionMeshes,
    projection,
    landTopY,
    project: projection.project,
    getSurfaceY,
  };
}

/**
 * Deterministic 3D geographic route ribbon drawn progressively via drawRange,
 * paired with an animated traveler beacon along the curve.
 */
export function createGeoRoute(
  map,
  waypoints = [],
  {
    color = 0xe07a47,
    headColor = 0xfff5d6,
    radius = 0.065,
    arcHeight = 0.55,
    baseY = null,
    tubularSegments = 96,
    radialSegments = 8,
  } = {},
) {
  const group = new THREE.Group();
  const yFloor = baseY ?? map.landTopY + 0.08;

  const pts3D = waypoints.map((wp, idx) => {
    const lon = Array.isArray(wp) ? wp[0] : wp.lon;
    const lat = Array.isArray(wp) ? wp[1] : wp.lat;
    const [x, z] = map.project(lon, lat);
    const u = waypoints.length > 1 ? idx / (waypoints.length - 1) : 0;
    const arch = Math.sin(u * Math.PI) * arcHeight;
    return new THREE.Vector3(x, yFloor + arch, z);
  });

  const curve = new THREE.CatmullRomCurve3(pts3D, false, "catmullrom", 0.45);
  const tubeGeo = new THREE.TubeGeometry(
    curve,
    tubularSegments,
    radius,
    radialSegments,
    false,
  );
  const tubeMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
  tubeMesh.castShadow = true;
  group.add(tubeMesh);

  // Moving traveler marker (stylized glowing compass bead / vessel indicator)
  const head = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 2.3, radius * 5.2, 8),
    new THREE.MeshStandardMaterial({
      color: headColor,
      emissive: color,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    }),
  );
  body.rotation.x = Math.PI / 2;
  head.add(body);
  enableShadows(head);
  group.add(head);

  const ptNow = new THREE.Vector3();
  const ptNext = new THREE.Vector3();

  function update(t, progress = 1) {
    const u = clamp(progress, 0, 1);
    const activeSegs = Math.floor(u * tubularSegments);
    tubeGeo.setDrawRange(0, activeSegs * radialSegments * 6);
    tubeMesh.visible = activeSegs > 0;

    head.visible = u > 0.005;
    if (head.visible) {
      curve.getPointAt(u, ptNow);
      curve.getPointAt(Math.min(1, u + 0.012), ptNext);
      head.position.copy(ptNow);
      head.position.y += Math.sin(t * 4.2) * 0.04;
      if (ptNow.distanceToSquared(ptNext) > 1e-6) {
        head.lookAt(ptNext);
      }
    }
  }

  return { group, curve, tubeMesh, head, update };
}

/**
 * Stylized 3D diorama map pin anchored to real [lon, lat] coordinates.
 */
export function createGeoPin(
  map,
  {
    lon,
    lat,
    onLand = true,
    color = 0xd95338,
    accentColor = 0xfff8ee,
    scale = 1,
  } = {},
) {
  const [x, z] = map.project(lon, lat);
  const y = map.getSurfaceY(lon, lat, onLand);

  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);

  const pin = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.02, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 }),
  );
  stem.position.y = 0.275;
  pin.add(stem);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.45 }),
  );
  head.position.y = 0.62;
  pin.add(head);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    }),
  );
  core.position.set(0, 0.62, 0.16);
  pin.add(core);

  pin.scale.setScalar(scale);
  enableShadows(pin);
  pivot.add(pin);

  // Subtle pulsing ground ring
  const ringGeo = new THREE.RingGeometry(0.26, 0.34, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.02;
  pivot.add(ring);

  function update(t, revealU = 1) {
    const u = clamp(revealU, 0, 1);
    const s = Math.max(0.0001, springPop(u));
    pivot.visible = u > 0;
    pin.scale.setScalar(scale * s);

    const pulse = (t * 0.75) % 1;
    ring.scale.setScalar((0.7 + pulse * 1.45) * scale * Math.min(1, u * 2));
    ringMat.opacity = Math.sin(pulse * Math.PI) * 0.65 * Math.min(1, u * 2);
  }

  return { group: pivot, position: [x, y, z], update };
}
