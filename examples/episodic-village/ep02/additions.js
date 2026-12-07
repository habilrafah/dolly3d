import * as THREE from "three";
import {
  groundObject,
  stackOnTop,
  enableShadows,
  isZoneOccupied,
  springPop,
  segmentProgress,
  easeInOutCubic,
} from "/assets/primitives/index.js";

function createMarketStall(awningColor) {
  const group = new THREE.Group();
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.72, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.88 }),
  );
  groundObject(counter, 0);
  group.add(counter);

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x7a5033,
    roughness: 0.9,
  });
  for (const px of [-0.66, 0.66]) {
    for (const pz of [-0.36, 0.36]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.45, 8),
        poleMat,
      );
      pole.position.set(px, 0.72, pz);
      group.add(pole);
    }
  }

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.14, 1.15),
    new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.82 }),
  );
  awning.position.set(0, 1.48, 0);
  awning.rotation.x = 0.14;
  group.add(awning);

  return group;
}

function createCargoBoat() {
  const boat = new THREE.Group();

  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.48, 2.7),
    new THREE.MeshStandardMaterial({ color: 0x3b4d61, roughness: 0.8 }),
  );
  hull.position.y = 0.24;
  boat.add(hull);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.72, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xf4ede2, roughness: 0.84 }),
  );
  stackOnTop(cabin, hull, -0.02);
  cabin.position.z = -0.65;
  boat.add(cabin);

  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.55, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xe07a47, roughness: 0.82 }),
  );
  stackOnTop(cargo, hull, -0.02);
  cargo.position.z = 0.55;
  boat.add(cargo);

  enableShadows(boat);
  return boat;
}

export function buildEpisode2Additions(worldRoot, worldState) {
  const additions = new THREE.Group();
  worldRoot.add(additions);

  const stallSpecs = [
    {
      id: "stall-1",
      x: -2.2,
      z: 1.5,
      radius: 0.95,
      color: 0xd96b43,
      start: 0.9,
    },
    {
      id: "stall-2",
      x: 0.2,
      z: 1.5,
      radius: 0.95,
      color: 0xe5a93c,
      start: 1.6,
    },
  ];

  const stalls = [];
  for (const spec of stallSpecs) {
    if (isZoneOccupied(worldState, spec.x, spec.z, spec.radius)) {
      console.warn(`[dolly3d:ep02] Zone collision detected for ${spec.id}`);
    }
    const pivot = new THREE.Group();
    const mesh = createMarketStall(spec.color);
    groundObject(mesh, 0);
    pivot.add(mesh);
    pivot.position.set(spec.x, 0, spec.z);
    enableShadows(pivot);
    additions.add(pivot);
    stalls.push({ pivot, start: spec.start });
  }

  // Harbor cargo boat sailing toward the pier
  const boat = createCargoBoat();
  boat.position.set(6.8, -0.22, 6.2);
  boat.rotation.y = -Math.PI * 0.35;
  additions.add(boat);

  function updateAdditions(t) {
    for (const s of stalls) {
      const u = segmentProgress(t, s.start, 0.85);
      s.pivot.scale.setScalar(Math.max(0.0001, springPop(u)));
      s.pivot.visible = u > 0;
    }

    const sailU = easeInOutCubic(segmentProgress(t, 0.5, 6.8));
    boat.position.x = 7.2 - sailU * 2.4;
    boat.position.z = 6.6 - sailU * 1.2;
    boat.position.y = -0.22 + Math.sin(t * 2.4) * 0.05;
    boat.rotation.z = Math.sin(t * 1.9) * 0.035;
  }

  return { additions, updateAdditions };
}
