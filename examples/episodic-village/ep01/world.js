import * as THREE from "three";
import {
  groundObject,
  stackOnTop,
  enableShadows,
  springPop,
  segmentProgress,
} from "/assets/primitives/index.js";

function createGroundedPivot(child, x, z, ySurface = 0) {
  const pivot = new THREE.Group();
  groundObject(child, 0);
  pivot.add(child);
  pivot.position.set(x, ySurface, z);
  enableShadows(pivot);
  return pivot;
}

function createLighthouse() {
  const group = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x7c858e, roughness: 0.9 }),
  );
  groundObject(base, 0);
  group.add(base);

  const lowerTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.9, 2.0, 16),
    new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.85 }),
  );
  stackOnTop(lowerTower, base, -0.02);
  group.add(lowerTower);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.74, 0.85, 16),
    new THREE.MeshStandardMaterial({ color: 0xd96b43, roughness: 0.82 }),
  );
  stackOnTop(stripe, lowerTower, -0.02);
  group.add(stripe);

  const upperTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.66, 0.95, 16),
    new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.85 }),
  );
  stackOnTop(upperTower, stripe, -0.02);
  group.add(upperTower);

  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.72, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }),
  );
  stackOnTop(gallery, upperTower, -0.02);
  group.add(gallery);

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffdf80,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.62, 12),
    lampMat,
  );
  stackOnTop(lantern, gallery, 0);
  group.add(lantern);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.68, 0.75, 16),
    new THREE.MeshStandardMaterial({ color: 0xd96b43, roughness: 0.8 }),
  );
  stackOnTop(roof, lantern, -0.03);
  group.add(roof);

  return { group, lampMat };
}

function createCottage() {
  const group = new THREE.Group();

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.8, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xf4ede2, roughness: 0.86 }),
  );
  groundObject(walls, 0);
  group.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 1.45, 4),
    new THREE.MeshStandardMaterial({ color: 0xc85a38, roughness: 0.84 }),
  );
  roof.rotation.y = Math.PI / 4;
  stackOnTop(roof, walls, -0.06);
  group.add(roof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.95, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x7a5033, roughness: 0.9 }),
  );
  door.position.set(0, 0.48, 1.11);
  group.add(door);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe6a3,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  for (const wx of [-0.75, 0.75]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.08), winMat);
    win.position.set(wx, 1.05, 1.11);
    group.add(win);
  }

  return group;
}

function createPier() {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x9b6d46,
    roughness: 0.9,
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x6f4b2f,
    roughness: 0.92,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 3.6), woodMat);
  deck.position.set(0, 0.08, 0);
  group.add(deck);

  for (const px of [-0.68, 0.68]) {
    for (const pz of [-1.4, 0, 1.4]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 1.35, 10),
        postMat,
      );
      post.position.set(px, -0.35, pz);
      group.add(post);
    }
  }
  return group;
}

function createTree(height, foliageColor) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, height * 0.44, 10),
    new THREE.MeshStandardMaterial({ color: 0x855c3c, roughness: 0.9 }),
  );
  groundObject(trunk, 0);
  tree.add(trunk);

  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(height * 0.34, 14, 12),
    new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.86 }),
  );
  stackOnTop(canopy, trunk, -0.2);
  tree.add(canopy);
  return tree;
}

export function buildWorld(scene, lighting, { immediateReveal = false } = {}) {
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  // Water basin & wooden diorama plinth
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.9, 18),
    new THREE.MeshStandardMaterial({
      color: 0x5d9ec9,
      roughness: 0.38,
      metalness: 0.05,
    }),
  );
  water.position.set(0, -0.65, 0);
  water.receiveShadow = true;
  worldRoot.add(water);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(18.3, 0.7, 18.3),
    new THREE.MeshStandardMaterial({ color: 0x8f6b47, roughness: 0.92 }),
  );
  plinth.position.set(0, -1.45, 0);
  worldRoot.add(plinth);

  // Land island covering x: [-9, 4], z: [-9, 4] (top surface y = 0)
  const grass = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.26, 13),
    new THREE.MeshStandardMaterial({ color: 0x84a96e, roughness: 0.88 }),
  );
  grass.position.set(-2.5, -0.13, -2.5);
  grass.receiveShadow = true;
  worldRoot.add(grass);

  const cliff = new THREE.Mesh(
    new THREE.BoxGeometry(12.9, 0.65, 12.9),
    new THREE.MeshStandardMaterial({ color: 0xa4805a, roughness: 0.92 }),
  );
  cliff.position.set(-2.5, -0.58, -2.5);
  worldRoot.add(cliff);

  // Core Episode 1 landmarks
  const lighthouseObj = createLighthouse();
  const lighthousePivot = createGroundedPivot(
    lighthouseObj.group,
    -4.2,
    -3.6,
    0,
  );
  worldRoot.add(lighthousePivot);

  const cottagePivot = createGroundedPivot(createCottage(), -0.4, -2.8, 0);
  worldRoot.add(cottagePivot);

  const pierGroup = createPier();
  pierGroup.position.set(1.8, -0.08, 5.2);
  enableShadows(pierGroup);
  worldRoot.add(pierGroup);

  const trees = [
    { x: -6.8, z: -0.8, h: 2.6, c: 0x4f7d4b, delay: 1.4 },
    { x: -5.6, z: 1.8, h: 2.2, c: 0x618f56, delay: 1.7 },
    { x: -2.8, z: -6.4, h: 2.8, c: 0x456f42, delay: 2.0 },
    { x: 1.8, z: -5.6, h: 2.3, c: 0x6b9b5d, delay: 2.3 },
  ].map((spec) => {
    const pivot = createGroundedPivot(
      createTree(spec.h, spec.c),
      spec.x,
      spec.z,
      0,
    );
    worldRoot.add(pivot);
    return { pivot, delay: spec.delay };
  });

  lighting.fitShadowsToWorld(worldRoot, 3);

  function updateWorld(t) {
    if (immediateReveal) {
      lighthousePivot.scale.setScalar(1);
      cottagePivot.scale.setScalar(1);
      pierGroup.scale.setScalar(1);
      trees.forEach((tr) => tr.pivot.scale.setScalar(1));
    } else {
      const lhU = segmentProgress(t, 0.3, 1.0);
      lighthousePivot.scale.setScalar(Math.max(0.0001, springPop(lhU)));
      lighthousePivot.visible = lhU > 0;

      const cotU = segmentProgress(t, 1.0, 0.9);
      cottagePivot.scale.setScalar(Math.max(0.0001, springPop(cotU)));
      cottagePivot.visible = cotU > 0;

      const pierU = segmentProgress(t, 2.4, 0.9);
      pierGroup.scale.setScalar(Math.max(0.0001, springPop(pierU)));
      pierGroup.visible = pierU > 0;

      trees.forEach((tr) => {
        const u = segmentProgress(t, tr.delay, 0.75);
        tr.pivot.scale.setScalar(Math.max(0.0001, springPop(u)));
        tr.pivot.visible = u > 0;
      });
    }

    // Subtle deterministic ambient motion
    lighthouseObj.lampMat.emissiveIntensity = 0.75 + Math.sin(t * 3.2) * 0.45;
    trees.forEach((tr, i) => {
      tr.pivot.rotation.z = Math.sin(t * 1.5 + i * 1.4) * 0.024;
    });
  }

  return {
    worldRoot,
    actors: { lighthousePivot, cottagePivot, pierGroup, trees },
    updateWorld,
  };
}
