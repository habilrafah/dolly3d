import * as THREE from "three";
import {
  clamp,
  segmentProgress,
  easeInOutCubic,
  createSkyBackdrop,
  createCloudLayer,
  createBirdFlock,
  createGeoMapMesh,
  createGeoRoute,
  createGeoPin,
} from "/assets/primitives/index.js";

export function buildArchipelagoWorld(scene, lighting, mapData) {
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  // 1. Sky & high background clouds (clear of camera sweep)
  const sky = createSkyBackdrop({
    topColor: 0x6eaee0,
    horizonColor: 0xf6e7d0,
    bottomColor: 0xd9c2a3,
    horizonOffset: -0.22,
    radius: 95,
  });
  scene.add(sky.mesh);

  const clouds = createCloudLayer({
    count: 6,
    spanX: 38,
    spanZ: 12,
    minY: 7.6,
    maxY: 10.4,
    speed: 0.38,
    style: "toy",
    seed: 51,
  });
  clouds.group.position.z = -9.5;
  scene.add(clouds.group);

  const birds = createBirdFlock({
    count: 4,
    center: [0, 5.4, -1.5],
    radiusX: 8.5,
    radiusZ: 3.8,
    speed: 0.24,
    seed: 33,
  });
  scene.add(birds.group);

  // 2. Extruded Java map board with build-time DEM highland peaks
  const map = createGeoMapMesh(mapData, {
    width: 22,
    depth: 11,
    padding: 1.4,
    landHeight: 0.44,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    oceanColor: 0x4f93c2,
    plinthColor: 0x735237,
    landPalette: [0x82a86b],
    demReliefScale: 0.72,
    showDemPeaks: true,
  });
  worldRoot.add(map.group);

  // 3. Historic trans-Java route (Anyer -> Jakarta -> Bandung -> Semarang -> Surabaya -> Panarukan)
  const routeWaypoints = [
    [105.92, -6.07], // Anyer
    [106.85, -6.21], // Jakarta
    [107.61, -6.91], // Bandung
    [109.13, -6.87], // Tegal
    [110.42, -6.97], // Semarang
    [111.52, -7.62], // Madiun
    [112.75, -7.26], // Surabaya
    [113.93, -7.7], // Panarukan
  ];

  const route = createGeoRoute(map, routeWaypoints, {
    color: 0xe07a47,
    headColor: 0xfff5d6,
    radius: 0.075,
    arcHeight: 0.35,
    tubularSegments: 120,
  });
  worldRoot.add(route.group);

  // 4. Key city diorama pins synced to route arrival times
  const pinSpecs = [
    { name: "Anyer", lon: 105.92, lat: -6.07, color: 0xd95338, start: 0.35 },
    { name: "Jakarta", lon: 106.85, lat: -6.21, color: 0xe07a47, start: 1.7 },
    { name: "Bandung", lon: 107.61, lat: -6.91, color: 0xe5a93c, start: 2.9 },
    { name: "Semarang", lon: 110.42, lat: -6.97, color: 0xe07a47, start: 4.8 },
    { name: "Surabaya", lon: 112.75, lat: -7.26, color: 0xd95338, start: 6.5 },
    { name: "Panarukan", lon: 113.93, lat: -7.7, color: 0xc84b31, start: 7.4 },
  ];

  const pins = pinSpecs.map((spec) => {
    const pin = createGeoPin(map, {
      lon: spec.lon,
      lat: spec.lat,
      onLand: true,
      color: spec.color,
      scale: 0.92,
    });
    worldRoot.add(pin.group);
    return { pin, start: spec.start };
  });

  lighting.fitShadowsToWorld(worldRoot, 3.5);

  function updateWorld(t) {
    clouds.update(t);
    birds.update(t);

    const routeU = easeInOutCubic(segmentProgress(t, 0.8, 6.8));
    route.update(t, routeU);

    for (const item of pins) {
      const revealU = clamp(segmentProgress(t, item.start, 0.65), 0, 1);
      item.pin.update(t, revealU);
    }
  }

  return { worldRoot, map, route, pins, updateWorld };
}
