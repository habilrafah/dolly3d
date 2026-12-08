import * as THREE from "three";
import { clamp, seededRandom } from "./deterministic.js";

/**
 * Procedural gradient sky dome (zero external textures, 100% deterministic).
 * Eliminates flat blank background voids in the top third of 9:16 frames.
 */
export function createSkyBackdrop({
  topColor = 0x7cb9e8,
  horizonColor = 0xf5e8d3,
  bottomColor = 0xd9c5a7,
  horizonOffset = -0.22,
  radius = 95,
} = {}) {
  const geo = new THREE.SphereGeometry(radius, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(topColor) },
      uHorizonColor: { value: new THREE.Color(horizonColor) },
      uBottomColor: { value: new THREE.Color(bottomColor) },
      uHorizonOffset: { value: horizonOffset },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform float uHorizonOffset;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y - uHorizonOffset;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h * 1.45, 0.0, 1.0), 0.72))
          : mix(uHorizonColor, uBottomColor, pow(clamp(-h * 1.6, 0.0, 1.0), 0.75));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;

  function setColors({ top, horizon, bottom }) {
    if (top !== undefined) mat.uniforms.uTopColor.value.set(top);
    if (horizon !== undefined) mat.uniforms.uHorizonColor.value.set(horizon);
    if (bottom !== undefined) mat.uniforms.uBottomColor.value.set(bottom);
  }

  return { mesh, material: mat, setColors };
}

/**
 * Drifting stylized cloud clusters driven purely by timestamp `t`.
 */
export function createCloudLayer({
  count = 6,
  spanX = 34,
  spanZ = 22,
  minY = 6.2,
  maxY = 9.5,
  speed = 0.45,
  color = 0xfffaf2,
  style = "toy",
  seed = 31,
} = {}) {
  const rng = seededRandom(seed);
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.34,
    roughness: 0.95,
    metalness: 0.0,
  });

  const clouds = [];
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Group();
    const puffCount = 3 + Math.floor(rng() * 3);

    for (let p = 0; p < puffCount; p++) {
      const r = 0.55 + rng() * 0.55;
      const geo =
        style === "voxel"
          ? new THREE.BoxGeometry(r * 2.1, r * 1.1, r * 1.5)
          : new THREE.IcosahedronGeometry(r, 1);
      const puff = new THREE.Mesh(geo, mat);
      puff.position.set(
        (p - (puffCount - 1) * 0.5) * 0.78,
        (rng() - 0.35) * 0.35,
        (rng() - 0.5) * 0.45,
      );
      puff.scale.set(1.25, 0.78, 0.95);
      cloud.add(puff);
    }

    const baseScale = 0.75 + rng() * 0.65;
    cloud.scale.setScalar(baseScale);
    group.add(cloud);

    clouds.push({
      mesh: cloud,
      x0: rng() * spanX,
      y0: minY + rng() * (maxY - minY),
      z0: (rng() - 0.5) * spanZ,
      speedMult: 0.75 + rng() * 0.5,
      bobPhase: rng() * Math.PI * 2,
    });
  }

  function update(t) {
    const halfX = spanX * 0.5;
    for (const c of clouds) {
      const x = ((c.x0 + t * speed * c.speedMult) % spanX) - halfX;
      const y = c.y0 + Math.sin(t * 0.8 + c.bobPhase) * 0.16;
      c.mesh.position.set(x, y, c.z0);
    }
  }

  return { group, clouds, update };
}

/**
 * Single-draw-call deterministic weather particle system (rain, snow, fireflies, petals).
 */
export function createWeatherSystem({
  type = "fireflies",
  count = 45,
  bounds = { x: 16, y: 8, z: 16, minY: 0.4 },
  color = null,
  seed = 88,
} = {}) {
  const rng = seededRandom(seed);
  const bx = bounds.x ?? 16;
  const by = bounds.y ?? 8;
  const bz = bounds.z ?? 16;
  const minY = bounds.minY ?? 0.4;

  let geo;
  let mat;

  if (type === "rain") {
    geo = new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5);
    mat = new THREE.MeshBasicMaterial({
      color: color ?? 0xcbe8ff,
      transparent: true,
      opacity: 0.55,
    });
  } else if (type === "snow") {
    geo = new THREE.IcosahedronGeometry(0.06, 0);
    mat = new THREE.MeshBasicMaterial({
      color: color ?? 0xffffff,
      transparent: true,
      opacity: 0.88,
    });
  } else if (type === "petals") {
    geo = new THREE.BoxGeometry(0.11, 0.02, 0.07);
    mat = new THREE.MeshBasicMaterial({
      color: color ?? 0xf9b4c4,
      transparent: true,
      opacity: 0.9,
    });
  } else {
    // 'fireflies'
    geo = new THREE.SphereGeometry(0.055, 8, 6);
    mat = new THREE.MeshBasicMaterial({
      color: color ?? 0xffdf70,
      transparent: true,
      opacity: 0.95,
    });
  }

  const instanced = new THREE.InstancedMesh(geo, mat, count);
  const particles = [];

  for (let i = 0; i < count; i++) {
    particles.push({
      x0: (rng() - 0.5) * bx,
      y0: rng() * by,
      z0: (rng() - 0.5) * bz,
      speed: 0.65 + rng() * 0.75,
      phase: rng() * Math.PI * 2,
      drift: 0.4 + rng() * 0.9,
      size: 0.65 + rng() * 0.65,
    });
  }

  const dummy = new THREE.Object3D();

  function update(t, intensity = 1) {
    const activeIntensity = clamp(intensity, 0, 1);
    instanced.visible = activeIntensity > 0.01;
    if (!instanced.visible) return;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      let x = p.x0;
      let y = minY + p.y0;
      let z = p.z0;
      let s = p.size * activeIntensity;

      if (type === "rain") {
        const fall = (by - ((p.y0 + t * 9.5 * p.speed) % by) + by) % by;
        y = minY + fall;
        x = p.x0 - fall * 0.08;
        dummy.rotation.set(0, 0, -0.08);
      } else if (type === "snow" || type === "petals") {
        const rate = type === "snow" ? 1.2 : 1.05;
        const fall = (by - ((p.y0 + t * rate * p.speed) % by) + by) % by;
        y = minY + fall;
        x = p.x0 + Math.sin(t * p.drift + p.phase) * 0.65;
        z = p.z0 + Math.cos(t * p.drift * 0.8 + p.phase) * 0.55;
        dummy.rotation.set(t * p.speed, t * 0.7 + p.phase, t * 0.5);
      } else {
        // Fireflies gently bobbing and pulsing
        x = p.x0 + Math.sin(t * 0.9 * p.drift + p.phase) * 0.55;
        y =
          minY +
          (p.y0 % Math.min(by, 3.2)) +
          Math.sin(t * 1.4 + p.phase) * 0.28;
        z = p.z0 + Math.cos(t * 0.75 * p.drift + p.phase) * 0.55;
        const pulse =
          0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.8 * p.speed + p.phase));
        s *= pulse;
        dummy.rotation.set(0, 0, 0);
      }

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(0.0001, s));
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }

    instanced.instanceMatrix.needsUpdate = true;
  }

  return { mesh: instanced, update };
}

/**
 * Deterministic expanding concentric water rings (for waterwheels, boats, piers).
 */
export function createWaterRipples({
  x = 0,
  y = -0.21,
  z = 0,
  count = 3,
  minRadius = 0.25,
  maxRadius = 1.45,
  speed = 0.6,
  color = 0xeaf7ff,
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const rings = [];
  for (let i = 0; i < count; i++) {
    const geo = new THREE.RingGeometry(0.86, 1.0, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    rings.push({ mesh, mat, phase: i / count });
  }

  function update(t) {
    for (const r of rings) {
      const u = (t * speed + r.phase) % 1;
      const radius = minRadius + u * (maxRadius - minRadius);
      r.mesh.scale.setScalar(radius);
      r.mat.opacity = Math.sin(u * Math.PI) * 0.65;
    }
  }

  return { group, update };
}
