import * as THREE from "three";
import { seededRandom } from "./deterministic.js";
import { groundObject, enableShadows } from "./grounding.js";

/**
 * Minimalist stylized flapping birds soaring deterministically across the sky.
 */
export function createBirdFlock({
  count = 4,
  center = [0, 6.4, -2],
  radiusX = 7.5,
  radiusZ = 5.2,
  speed = 0.24,
  color = 0xfff8ee,
  seed = 19,
} = {}) {
  const rng = seededRandom(seed);
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });

  const birds = [];
  for (let i = 0; i < count; i++) {
    const bird = new THREE.Group();

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), mat);
    body.rotation.x = Math.PI / 2;
    bird.add(body);

    const wingGeo = new THREE.BoxGeometry(0.32, 0.03, 0.14);
    const leftPivot = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, mat);
    leftWing.position.x = -0.16;
    leftPivot.add(leftWing);
    bird.add(leftPivot);

    const rightPivot = new THREE.Group();
    const rightWing = new THREE.Mesh(wingGeo, mat);
    rightWing.position.x = 0.16;
    rightPivot.add(rightWing);
    bird.add(rightPivot);

    const scale = 0.8 + rng() * 0.45;
    bird.scale.setScalar(scale);
    group.add(bird);

    birds.push({
      root: bird,
      leftPivot,
      rightPivot,
      angleOffset: (i / count) * Math.PI * 2 + rng() * 0.4,
      rScale: 0.78 + rng() * 0.35,
      yOffset: (rng() - 0.5) * 1.4,
      flapFreq: 6.5 + rng() * 2.5,
      flapPhase: rng() * Math.PI * 2,
    });
  }

  const posNow = new THREE.Vector3();
  const posNext = new THREE.Vector3();

  function sampleOrbit(b, theta, out) {
    const rx = radiusX * b.rScale;
    const rz = radiusZ * b.rScale;
    out.set(
      center[0] + Math.cos(theta) * rx,
      center[1] + b.yOffset + Math.sin(theta * 2 + b.flapPhase) * 0.38,
      center[2] + Math.sin(theta) * rz,
    );
  }

  function update(t) {
    for (const b of birds) {
      const theta = t * speed + b.angleOffset;
      sampleOrbit(b, theta, posNow);
      sampleOrbit(b, theta + 0.04, posNext);

      b.root.position.copy(posNow);
      b.root.lookAt(posNext);

      const flap = Math.sin(t * b.flapFreq + b.flapPhase) * 0.55;
      b.leftPivot.rotation.z = flap;
      b.rightPivot.rotation.z = -flap;
    }
  }

  return { group, birds, update };
}

/**
 * Cute stylized villager figure walking deterministically along a 3D path
 * grounded on terrain height `getSurfaceY(x, z)`.
 */
export function createVillagerWalker({
  waypoints = [
    [-3, 2],
    [-1.5, 3.4],
    [-3.8, 4.2],
  ],
  closed = true,
  speed = 0.085,
  phaseOffset = 0,
  getSurfaceY = () => 0,
  shirtColor = 0xe07a47,
  pantsColor = 0x3b4d61,
  skinColor = 0xf2c9a0,
  hatColor = 0xd4a359,
  scale = 1,
} = {}) {
  const curve = new THREE.CatmullRomCurve3(
    waypoints.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    closed,
    "catmullrom",
    0.5,
  );

  const root = new THREE.Group();
  const figure = new THREE.Group();
  root.add(figure);

  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.85,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.88,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.82,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: hatColor,
    roughness: 0.86,
  });

  const legGeo = new THREE.CapsuleGeometry(0.065, 0.16, 4, 8);
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.08, 0.3, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.y = -0.14;
  leftLegPivot.add(leftLeg);
  figure.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.08, 0.3, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.y = -0.14;
  rightLegPivot.add(rightLeg);
  figure.add(rightLegPivot);

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.15, 0.2, 6, 10),
    shirtMat,
  );
  torso.position.y = 0.5;
  figure.add(torso);

  const armGeo = new THREE.CapsuleGeometry(0.048, 0.16, 4, 8);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.2, 0.6, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.y = -0.11;
  leftArmPivot.add(leftArm);
  figure.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.2, 0.6, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.y = -0.11;
  rightArmPivot.add(rightArm);
  figure.add(rightArmPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skinMat);
  head.position.y = 0.82;
  figure.add(head);

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.14, 10), hatMat);
  hat.position.y = 0.96;
  figure.add(hat);

  figure.scale.setScalar(scale);
  enableShadows(figure);

  const pt = new THREE.Vector3();
  const ptAhead = new THREE.Vector3();

  function update(t) {
    const rawU = (t * speed + phaseOffset) % 1;
    const u = closed ? rawU : rawU < 0.5 ? rawU * 2 : (1 - rawU) * 2;
    const uAhead = closed ? (u + 0.015) % 1 : Math.min(1, u + 0.015);

    curve.getPointAt(u, pt);
    curve.getPointAt(uAhead, ptAhead);

    const groundY = getSurfaceY(pt.x, pt.z);
    const stride = t * 6.8 + phaseOffset * 10;
    const bob = Math.abs(Math.sin(stride)) * 0.045 * scale;

    root.position.set(pt.x, groundY + bob, pt.z);

    const dx = ptAhead.x - pt.x;
    const dz = ptAhead.z - pt.z;
    if (dx * dx + dz * dz > 1e-6) {
      root.rotation.y = Math.atan2(dx, dz);
    }

    const swing = Math.sin(stride) * 0.52;
    leftLegPivot.rotation.x = swing;
    rightLegPivot.rotation.x = -swing;
    leftArmPivot.rotation.x = -swing * 0.7;
    rightArmPivot.rotation.x = swing * 0.7;
  }

  return { group: root, update };
}

/**
 * Deterministically scatters stylized bushes, wildflowers, and pebbles across
 * terrain while respecting riverbeds and building footprints.
 */
export function createVegetationCluster({
  count = 28,
  width = 16,
  depth = 16,
  getSurfaceY = () => 0,
  excludeFn = () => false,
  bushColors = [0x4f7d4b, 0x618f56, 0x73a162],
  flowerColors = [0xf5c84c, 0xf28482, 0xfaf5ee],
  rockColor = 0x8f9296,
  seed = 204,
} = {}) {
  const rng = seededRandom(seed);
  const group = new THREE.Group();
  const swayItems = [];

  const rockMat = new THREE.MeshStandardMaterial({
    color: rockColor,
    roughness: 0.92,
  });

  let placed = 0;
  let attempts = 0;
  const maxAttempts = count * 8;

  while (placed < count && attempts < maxAttempts) {
    attempts++;
    const x = (rng() - 0.5) * width;
    const z = (rng() - 0.5) * depth;
    if (excludeFn(x, z)) continue;

    const y = getSurfaceY(x, z);
    const roll = rng();
    const item = new THREE.Group();

    if (roll < 0.45) {
      // Soft bush cluster
      const c = bushColors[Math.floor(rng() * bushColors.length)];
      const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 });
      const r = 0.24 + rng() * 0.22;
      const main = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      main.scale.set(1.15, 0.82, 1.05);
      groundObject(main, 0);
      item.add(main);

      const side = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r * 0.68, 1),
        mat,
      );
      side.position.set(r * 0.65, r * 0.35, r * 0.25);
      item.add(side);
      swayItems.push({ obj: item, phase: rng() * Math.PI * 2, amp: 0.03 });
    } else if (roll < 0.78) {
      // Wildflower tuft
      const fc = flowerColors[Math.floor(rng() * flowerColors.length)];
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.025, 0.22, 6),
        new THREE.MeshStandardMaterial({ color: 0x4c7c48, roughness: 0.9 }),
      );
      groundObject(stem, 0);
      item.add(stem);

      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.085, 0),
        new THREE.MeshStandardMaterial({ color: fc, roughness: 0.75 }),
      );
      bloom.position.y = 0.24;
      item.add(bloom);
      swayItems.push({ obj: item, phase: rng() * Math.PI * 2, amp: 0.065 });
    } else {
      // Smooth diorama pebble
      const r = 0.14 + rng() * 0.18;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 0),
        rockMat,
      );
      rock.scale.set(1.3, 0.65, 1.05);
      rock.rotation.y = rng() * Math.PI;
      groundObject(rock, -0.02);
      item.add(rock);
    }

    item.position.set(x, y, z);
    enableShadows(item);
    group.add(item);
    placed++;
  }

  function update(t) {
    for (const s of swayItems) {
      s.obj.rotation.z = Math.sin(t * 2.0 + s.phase) * s.amp;
    }
  }

  return { group, placed, update };
}
