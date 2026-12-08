import * as THREE from "three";
import { clamp, seededRandom } from "./deterministic.js";

/**
 * Creates a smooth meandering river centerline function x = centerX(z).
 */
export function createMeanderingRiverFn({
  offsetX = 0,
  amplitude = 1.8,
  frequency = 0.24,
  phase = 0.4,
  width = 2.4,
  depth = 0.65,
} = {}) {
  function centerX(z) {
    return (
      offsetX +
      Math.sin(z * frequency + phase) * amplitude +
      Math.cos(z * frequency * 0.55 - phase) * (amplitude * 0.28)
    );
  }

  function distanceToCenter(x, z) {
    return Math.abs(x - centerX(z));
  }

  /**
   * Returns 1 at river center, 0 outside the bank transition zone.
   */
  function riverMask(x, z) {
    const halfW = width * 0.5;
    const dist = distanceToCenter(x, z);
    const bankOuter = halfW + 1.15;
    if (dist >= bankOuter) return 0;
    if (dist <= halfW * 0.65) return 1;
    const u = 1 - (dist - halfW * 0.65) / (bankOuter - halfW * 0.65);
    return u * u * (3 - 2 * u);
  }

  return { centerX, distanceToCenter, riverMask, width, depth };
}

/**
 * Default smooth low-frequency hills suitable for toy/stylized dioramas.
 */
export function createDefaultHillsFn({
  amplitude = 0.72,
  frequency = 0.22,
  seed = 42,
} = {}) {
  const rng = seededRandom(seed);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;

  return (x, z) => {
    const h1 =
      Math.sin(x * frequency + p1) * Math.cos(z * frequency * 0.9 + p2);
    const h2 = Math.sin((x + z) * frequency * 0.65 + p3) * 0.45;
    return (h1 * 0.68 + h2 * 0.32) * amplitude;
  };
}

function buildSkirtGeometry(width, depth, segX, segZ, getSurfaceY, bottomY) {
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const stepX = width / segX;
  const stepZ = depth / segZ;

  // Counter-clockwise perimeter viewed from +Y so outward face normals are exact
  const ring = [];
  for (let i = 0; i < segX; i++) ring.push([-halfW + i * stepX, halfD]);
  for (let i = 0; i < segZ; i++) ring.push([halfW, halfD - i * stepZ]);
  for (let i = 0; i < segX; i++) ring.push([halfW - i * stepX, -halfD]);
  for (let i = 0; i < segZ; i++) ring.push([-halfW, -halfD + i * stepZ]);

  const positions = [];
  const total = ring.length;

  for (let i = 0; i < total; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % total];
    const y0 = getSurfaceY(x0, z0);
    const y1 = getSurfaceY(x1, z1);

    // Triangle 1: TL, BL, BR
    positions.push(x0, y0, z0, x0, bottomY, z0, x1, bottomY, z1);
    // Triangle 2: TL, BR, TR
    positions.push(x0, y0, z0, x1, bottomY, z1, x1, y1, z1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a contoured 3D diorama terrain with carved riverbed, vertex-shaded
 * biome blending, and a seamless earthen side skirt + plinth.
 */
export function createDioramaTerrain({
  width = 18,
  depth = 18,
  segX = 48,
  segZ = 48,
  heightFn = null,
  river = null,
  flatZones = [],
  grassColor = 0x82a86b,
  hillColor = 0x6f9759,
  bankColor = 0xc9b489,
  bedColor = 0x6b604e,
  skirtColor = 0x9b7652,
  plinthColor = 0x6d5036,
  skirtDepth = 1.6,
  seed = 101,
} = {}) {
  const baseHills = heightFn || createDefaultHillsFn({ seed });

  function getSurfaceY(x, z) {
    let y = baseHills(x, z);

    // Gently flatten footprints where buildings sit so foundations stay crisp
    for (const fz of flatZones) {
      const dist = Math.hypot(x - fz.x, z - fz.z);
      const inner = fz.radius || 1.5;
      const outer = inner + (fz.blend || 1.6);
      if (dist < outer) {
        const targetY = fz.y ?? 0.08;
        const u = dist <= inner ? 1 : 1 - (dist - inner) / (outer - inner);
        const smooth = u * u * (3 - 2 * u);
        y = y * (1 - smooth) + targetY * smooth;
      }
    }

    if (river) {
      const mask = river.riverMask(x, z);
      if (mask > 0) {
        const bedTarget = -(river.depth ?? 0.65);
        y = y * (1 - mask) + bedTarget * mask;
      }
    }

    return y;
  }

  const group = new THREE.Group();

  // Contoured top surface with vertex colors
  const topGeo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  topGeo.rotateX(-Math.PI / 2);

  const pos = topGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color(grassColor);
  const cHill = new THREE.Color(hillColor);
  const cBank = new THREE.Color(bankColor);
  const cBed = new THREE.Color(bedColor);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getSurfaceY(x, z);
    pos.setY(i, y);

    const elevT = clamp((y + 0.2) / 1.1, 0, 1);
    tmpColor.copy(cGrass).lerp(cHill, elevT);

    if (river) {
      const m = river.riverMask(x, z);
      if (m > 0.05) {
        if (m < 0.55) {
          tmpColor.lerp(cBank, clamp((m - 0.05) / 0.5, 0, 1));
        } else {
          tmpColor.copy(cBank).lerp(cBed, clamp((m - 0.55) / 0.45, 0, 1));
        }
      }
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  topGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  topGeo.computeVertexNormals();

  const topMesh = new THREE.Mesh(
    topGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // Seamless earthen side skirt
  const bottomY = -Math.abs(skirtDepth);
  const skirtGeo = buildSkirtGeometry(
    width,
    depth,
    segX,
    segZ,
    getSurfaceY,
    bottomY,
  );
  const skirtMesh = new THREE.Mesh(
    skirtGeo,
    new THREE.MeshStandardMaterial({ color: skirtColor, roughness: 0.93 }),
  );
  skirtMesh.receiveShadow = true;
  group.add(skirtMesh);

  // Crisp dark wood base plinth underneath the soil skirt
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.35, 0.55, depth + 0.35),
    new THREE.MeshStandardMaterial({ color: plinthColor, roughness: 0.9 }),
  );
  plinth.position.y = bottomY - 0.275;
  group.add(plinth);

  return {
    group,
    topMesh,
    getSurfaceY,
    isInRiver(x, z, margin = 0.25) {
      if (!river) return false;
      return river.distanceToCenter(x, z) < river.width * 0.5 + margin;
    },
  };
}

/**
 * Creates a meandering water plane + organic deterministic flowing current
 * ribbons (curved streamlines rather than straight road-like dashes).
 */
export function createRiverWater({
  river,
  depth = 18,
  waterLevel = -0.24,
  waterColor = 0x5aa6cf,
  foamColor = 0xe8f6fc,
  streakCount = 16,
  flowSpeed = 1.6,
  seed = 77,
} = {}) {
  const group = new THREE.Group();
  const halfD = depth * 0.5;
  const segZ = 44;
  const halfW = (river?.width ?? 2.4) * 0.5 + 0.55;

  // Build water ribbon following river centerline
  const positions = [];
  const indices = [];
  for (let i = 0; i <= segZ; i++) {
    const z = -halfD + (i / segZ) * depth;
    const cx = river ? river.centerX(z) : 0;
    positions.push(cx - halfW, waterLevel, z);
    positions.push(cx + halfW, waterLevel, z);
    if (i < segZ) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  waterGeo.setIndex(indices);
  waterGeo.computeVertexNormals();

  const waterMat = new THREE.MeshStandardMaterial({
    color: waterColor,
    roughness: 0.28,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Organic curved water shimmer beads flowing along streamlines
  const rng = seededRandom(seed);
  const streakGeo = new THREE.CapsuleGeometry(0.035, 0.34, 4, 8);
  streakGeo.rotateX(Math.PI / 2);

  const streakMat = new THREE.MeshBasicMaterial({
    color: foamColor,
    transparent: true,
    opacity: 0.52,
  });

  const streaks = [];
  for (let i = 0; i < streakCount; i++) {
    const mesh = new THREE.Mesh(streakGeo, streakMat);
    group.add(mesh);
    streaks.push({
      mesh,
      z0: rng() * depth,
      laneOffset: (rng() - 0.5) * (river?.width ?? 2.4) * 0.62,
      speedMult: 0.82 + rng() * 0.38,
      scaleZ: 0.65 + rng() * 0.85,
      wobblePhase: rng() * Math.PI * 2,
    });
  }

  function update(t) {
    for (const s of streaks) {
      const zWrapped = ((s.z0 + t * flowSpeed * s.speedMult) % depth) - halfD;
      const cx = river ? river.centerX(zWrapped) : 0;
      const cxAhead = river ? river.centerX(zWrapped + 0.35) : 0;
      const heading = Math.atan2(cxAhead - cx, 0.35);

      const sway = Math.sin(t * 2.1 + s.wobblePhase) * 0.06;
      s.mesh.position.set(
        cx + s.laneOffset + sway,
        waterLevel + 0.02,
        zWrapped,
      );
      s.mesh.rotation.y = heading;

      // Smooth fade near front/back diorama edges so streaks never pop abruptly
      const edgeFade = clamp((halfD - Math.abs(zWrapped)) / 1.4, 0, 1);
      s.mesh.scale.set(edgeFade, edgeFade, edgeFade * s.scaleZ);
    }
  }

  return { group, waterMesh, update };
}
