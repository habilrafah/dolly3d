import * as THREE from "three";
import {
  clamp,
  groundObject,
  stackOnTop,
  enableShadows,
  springPop,
  segmentProgress,
  easeInOutCubic,
  createMeanderingRiverFn,
  createDioramaTerrain,
  createRiverWater,
  createSkyBackdrop,
  createCloudLayer,
  createWeatherSystem,
  createWaterRipples,
  createBirdFlock,
  createVillagerWalker,
  createVegetationCluster,
} from "/assets/primitives/index.js";

function createGroundedPivot(child, x, z, getSurfaceY, sink = 0.04) {
  const pivot = new THREE.Group();
  groundObject(child, 0);
  pivot.add(child);
  pivot.position.set(x, getSurfaceY(x, z) - sink, z);
  enableShadows(pivot);
  return pivot;
}

function createWatermill(windowMat) {
  const group = new THREE.Group();

  const stoneBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.55, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x878d94, roughness: 0.92 }),
  );
  groundObject(stoneBase, 0);
  group.add(stoneBase);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 1.75, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xf4ede2, roughness: 0.85 }),
  );
  stackOnTop(body, stoneBase, -0.02);
  group.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.05, 1.35, 4),
    new THREE.MeshStandardMaterial({ color: 0xc95f3c, roughness: 0.84 }),
  );
  roof.rotation.y = Math.PI / 4;
  stackOnTop(roof, body, -0.08);
  group.add(roof);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.85, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x7e6d61, roughness: 0.9 }),
  );
  chimney.position.set(-0.55, 2.9, -0.45);
  group.add(chimney);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.88, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x7a4f32, roughness: 0.9 }),
  );
  door.position.set(0, 0.98, 1.06);
  group.add(door);

  const frontWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.44, 0.08),
    windowMat,
  );
  frontWin.position.set(-0.62, 1.55, 1.06);
  group.add(frontWin);

  const sideWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.44, 0.46),
    windowMat,
  );
  sideWin.position.set(-1.18, 1.55, 0.15);
  group.add(sideWin);

  // Rotating wooden waterwheel on the +X (river-facing) wall
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.38, 0.52, 0.05);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a34,
    roughness: 0.88,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.92,
  });

  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.65, 10),
    darkWoodMat,
  );
  axle.rotation.z = Math.PI / 2;
  wheelPivot.add(axle);

  for (const rimX of [-0.18, 0.18]) {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.065, 8, 20),
      woodMat,
    );
    rim.rotation.y = Math.PI / 2;
    rim.position.x = rimX;
    wheelPivot.add(rim);
  }

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.72, 0.09),
      darkWoodMat,
    );
    spoke.rotation.x = angle;
    wheelPivot.add(spoke);

    const paddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.08, 0.26),
      woodMat,
    );
    paddle.position.set(0, Math.cos(angle) * 0.88, Math.sin(angle) * 0.88);
    paddle.rotation.x = angle;
    wheelPivot.add(paddle);
  }

  group.add(wheelPivot);
  return { group, wheelPivot };
}

function createHillCottage(windowMat) {
  const group = new THREE.Group();

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.5, 1.9),
    new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.86 }),
  );
  groundObject(walls, 0);
  group.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.78, 1.25, 4),
    new THREE.MeshStandardMaterial({ color: 0xd97a43, roughness: 0.84 }),
  );
  roof.rotation.y = Math.PI / 4;
  stackOnTop(roof, walls, -0.06);
  group.add(roof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.78, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x7a4f32, roughness: 0.9 }),
  );
  door.position.set(0, 0.4, 0.96);
  group.add(door);

  for (const wx of [-0.56, 0.56]) {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.38, 0.08),
      windowMat,
    );
    win.position.set(wx, 0.92, 0.96);
    group.add(win);
  }

  return group;
}

function createWoodenBridge(span = 3.6) {
  const group = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({
    color: 0x9c6e46,
    roughness: 0.9,
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x6f4a2d,
    roughness: 0.92,
  });

  const plankCount = 9;
  for (let i = 0; i < plankCount; i++) {
    const u = i / (plankCount - 1) - 0.5;
    const x = u * span;
    const archY = Math.cos(u * Math.PI) * 0.42;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(span / plankCount - 0.04, 0.1, 1.25),
      plankMat,
    );
    plank.position.set(x, archY, 0);
    plank.rotation.z = -Math.sin(u * Math.PI) * 0.24;
    group.add(plank);
  }

  for (const rz of [-0.56, 0.56]) {
    for (const px of [-span * 0.44, 0, span * 0.44]) {
      const u = px / span;
      const archY = Math.cos(u * Math.PI) * 0.42;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, 0.72, 8),
        postMat,
      );
      post.position.set(px, archY + 0.34, rz);
      group.add(post);
    }
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(span * 0.92, 0.07, 0.07),
      postMat,
    );
    rail.position.set(0, 0.88, rz);
    group.add(rail);
  }

  enableShadows(group);
  return group;
}

function createStylizedTree(height, foliageColor) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.2, height * 0.44, 10),
    new THREE.MeshStandardMaterial({ color: 0x825a3a, roughness: 0.9 }),
  );
  groundObject(trunk, 0);
  tree.add(trunk);

  const canopy = new THREE.Mesh(
    new THREE.IcosahedronGeometry(height * 0.33, 1),
    new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.86 }),
  );
  stackOnTop(canopy, trunk, -0.22);
  tree.add(canopy);
  return tree;
}

export function buildLivingValley(scene, lighting) {
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  // 1. Sky backdrop & drifting clouds (fills top third of 9:16 frames)
  const sky = createSkyBackdrop({
    topColor: 0x6eaee0,
    horizonColor: 0xf6e6ce,
    bottomColor: 0xd9c2a3,
    radius: 95,
  });
  scene.add(sky.mesh);

  const clouds = createCloudLayer({
    count: 6,
    spanX: 34,
    spanZ: 14,
    minY: 8.6,
    maxY: 11.4,
    speed: 0.42,
    style: "toy",
    seed: 24,
  });
  clouds.group.position.z = -9.5;
  scene.add(clouds.group);

  // 2. Meandering river + contoured diorama terrain
  const river = createMeanderingRiverFn({
    offsetX: 0.2,
    amplitude: 1.45,
    frequency: 0.24,
    phase: 0.35,
    width: 2.55,
    depth: 0.72,
  });

  const millZ = -1.6;
  const millX = river.centerX(millZ) - 2.35;

  const cottageZ = 1.5;
  const cottageX = river.centerX(cottageZ) + 3.45;

  const bridgeZ = 2.9;
  const bridgeX = river.centerX(bridgeZ);

  const terrain = createDioramaTerrain({
    width: 17,
    depth: 17,
    segX: 48,
    segZ: 48,
    river,
    flatZones: [
      { x: millX, z: millZ, radius: 1.6, blend: 1.5, y: 0.16 },
      { x: cottageX, z: cottageZ, radius: 1.5, blend: 1.5, y: 0.34 },
    ],
    seed: 108,
  });
  worldRoot.add(terrain.group);

  const water = createRiverWater({
    river,
    depth: 17,
    waterLevel: -0.24,
    streakCount: 18,
    flowSpeed: 1.75,
    seed: 77,
  });
  worldRoot.add(water.group);

  // 3. Hero structures anchored cleanly to riverbanks
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  const mill = createWatermill(windowMat);
  const millPivot = createGroundedPivot(
    mill.group,
    millX,
    millZ,
    terrain.getSurfaceY,
    0.08,
  );
  worldRoot.add(millPivot);

  const ripples = createWaterRipples({
    x: millX + 1.38,
    y: -0.21,
    z: millZ + 0.05,
    count: 3,
    minRadius: 0.3,
    maxRadius: 1.45,
    speed: 0.65,
  });
  worldRoot.add(ripples.group);

  const cottagePivot = createGroundedPivot(
    createHillCottage(windowMat),
    cottageX,
    cottageZ,
    terrain.getSurfaceY,
    0.08,
  );
  cottagePivot.rotation.y = -0.35;
  worldRoot.add(cottagePivot);

  const bridge = createWoodenBridge(3.7);
  bridge.position.set(bridgeX, -0.14, bridgeZ);
  worldRoot.add(bridge);

  // 4. Trees & micro-vegetation avoiding river & buildings
  const treeSpecs = [
    { x: -5.4, z: -4.8, h: 2.9, c: 0x4b7847, delay: 0.9 },
    { x: -5.9, z: 1.4, h: 2.4, c: 0x608f55, delay: 1.2 },
    { x: -4.2, z: 5.2, h: 2.6, c: 0x52804c, delay: 1.5 },
    { x: 5.2, z: -4.4, h: 3.1, c: 0x467042, delay: 1.8 },
    { x: 5.8, z: -1.4, h: 2.5, c: 0x6a9a5d, delay: 2.0 },
    { x: 5.0, z: 5.1, h: 2.3, c: 0x57864f, delay: 2.2 },
  ];

  const trees = treeSpecs.map((spec) => {
    const pivot = createGroundedPivot(
      createStylizedTree(spec.h, spec.c),
      spec.x,
      spec.z,
      terrain.getSurfaceY,
      0.06,
    );
    worldRoot.add(pivot);
    return { pivot, delay: spec.delay };
  });

  const vegetation = createVegetationCluster({
    count: 34,
    width: 14.8,
    depth: 14.8,
    getSurfaceY: terrain.getSurfaceY,
    excludeFn: (x, z) => {
      if (terrain.isInRiver(x, z, 0.55)) return true;
      if (Math.hypot(x - millX, z - millZ) < 2.2) return true;
      if (Math.hypot(x - cottageX, z - cottageZ) < 2.1) return true;
      if (Math.hypot(x - bridgeX, z - bridgeZ) < 2.2) return true;
      for (const tr of treeSpecs) {
        if (Math.hypot(x - tr.x, z - tr.z) < 1.15) return true;
      }
      return false;
    },
    seed: 311,
  });
  worldRoot.add(vegetation.group);

  // 5. Living actors: soaring birds, grounded villager walker, and dusk fireflies
  const birds = createBirdFlock({
    count: 5,
    center: [0, 5.6, -1.5],
    radiusX: 6.8,
    radiusZ: 4.8,
    speed: 0.28,
    seed: 19,
  });
  scene.add(birds.group);

  const villager = createVillagerWalker({
    waypoints: [
      [-4.6, 0.2],
      [-3.5, 2.2],
      [-2.8, 3.8],
      [-5.1, 3.4],
    ],
    closed: true,
    speed: 0.095,
    getSurfaceY: terrain.getSurfaceY,
    shirtColor: 0xe07a47,
    pantsColor: 0x3b4d61,
    scale: 1.05,
  });
  worldRoot.add(villager.group);

  const fireflies = createWeatherSystem({
    type: "fireflies",
    count: 42,
    bounds: { x: 14, y: 3.4, z: 14, minY: 0.35 },
    color: 0xffe066,
    seed: 88,
  });
  worldRoot.add(fireflies.mesh);

  lighting.fitShadowsToWorld(worldRoot, 3.5);

  const dayTop = new THREE.Color(0x6eaee0);
  const dayHorizon = new THREE.Color(0xf6e6ce);
  const duskTop = new THREE.Color(0x3a4f7a);
  const duskHorizon = new THREE.Color(0xf09c67);
  const tmpTop = new THREE.Color();
  const tmpHorizon = new THREE.Color();

  function updateWorld(t) {
    // Staggered diorama build-in
    const millU = segmentProgress(t, 0.25, 0.95);
    millPivot.scale.setScalar(Math.max(0.0001, springPop(millU)));
    millPivot.visible = millU > 0;

    const cotU = segmentProgress(t, 0.75, 0.9);
    cottagePivot.scale.setScalar(Math.max(0.0001, springPop(cotU)));
    cottagePivot.visible = cotU > 0;

    const bridgeU = segmentProgress(t, 1.35, 0.85);
    bridge.scale.setScalar(Math.max(0.0001, springPop(bridgeU)));
    bridge.visible = bridgeU > 0;

    for (const tr of trees) {
      const u = segmentProgress(t, tr.delay, 0.75);
      tr.pivot.scale.setScalar(Math.max(0.0001, springPop(u)));
      tr.pivot.visible = u > 0;
      tr.pivot.rotation.z = Math.sin(t * 1.5 + tr.delay * 2) * 0.022;
    }

    // Continuous living motion driven strictly by `t`
    mill.wheelPivot.rotation.x = t * 1.65;
    water.update(t);
    ripples.group.visible = millU > 0.35;
    if (ripples.group.visible) ripples.update(t);
    clouds.update(t);
    birds.update(t);
    villager.update(t);
    vegetation.update(t);

    // Gentle golden-dusk transition in the final 3.5s
    const duskU = easeInOutCubic(segmentProgress(t, 6.0, 3.5));
    tmpTop.copy(dayTop).lerp(duskTop, duskU);
    tmpHorizon.copy(dayHorizon).lerp(duskHorizon, duskU);
    sky.setColors({ top: tmpTop, horizon: tmpHorizon });

    windowMat.emissiveIntensity = 0.2 + duskU * 1.35;
    if (lighting.keyLight) {
      lighting.keyLight.intensity = 2.2 - duskU * 0.75;
    }
    fireflies.update(t, clamp(duskU * 1.15, 0, 1));
  }

  return { worldRoot, terrain, river, updateWorld };
}
