import * as THREE from "three";
import { clamp } from "./deterministic.js";

function toVec3(p) {
  return p instanceof THREE.Vector3
    ? p.clone()
    : new THREE.Vector3(p[0], p[1], p[2]);
}

/**
 * Builds a deterministic camera rail + lookAt rail for continuous 1-world movement.
 */
export function createCameraPath({ points, targets = [], closed = false }) {
  if (!points || points.length === 0) {
    throw new Error(
      "createCameraPath requires at least 1 camera position point.",
    );
  }

  const posVectors = points.map(toVec3);
  const posCurve =
    posVectors.length >= 2
      ? new THREE.CatmullRomCurve3(posVectors, closed, "catmullrom", 0.5)
      : null;

  const targetVectors = targets.map(toVec3);
  const targetCurve =
    targetVectors.length >= 2
      ? new THREE.CatmullRomCurve3(targetVectors, closed, "catmullrom", 0.5)
      : null;

  function getPoint(u) {
    const t = clamp(u);
    return posCurve ? posCurve.getPointAt(t) : posVectors[0].clone();
  }

  function getTarget(u) {
    const t = clamp(u);
    if (targetCurve) return targetCurve.getPointAt(t);
    if (targetVectors.length === 1) return targetVectors[0].clone();
    // Fallback: look slightly ahead along the camera path
    return getPoint(Math.min(t + 0.05, 1));
  }

  function apply(camera, u) {
    const pos = getPoint(u);
    const target = getTarget(u);
    camera.position.copy(pos);
    camera.lookAt(target);
    return { pos, target };
  }

  /**
   * Returns a visual rail helper (cyan = camera path, amber = lookAt path)
   * for `?debug=1` inspection.
   */
  function createDebugVisual(segments = 80) {
    const group = new THREE.Group();
    group.name = "dolly3d-camera-debug";

    if (posCurve) {
      const geo = new THREE.BufferGeometry().setFromPoints(
        posCurve.getPoints(segments),
      );
      const mat = new THREE.LineBasicMaterial({ color: 0x06b6d4 });
      group.add(new THREE.Line(geo, mat));
    }

    if (targetCurve) {
      const geo = new THREE.BufferGeometry().setFromPoints(
        targetCurve.getPoints(segments),
      );
      const mat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
      group.add(new THREE.Line(geo, mat));
    }

    return group;
  }

  return {
    apply,
    getPoint,
    getTarget,
    posCurve,
    targetCurve,
    createDebugVisual,
  };
}
