import * as THREE from "three";

/**
 * Shifts an Object3D vertically so its lowest bounding-box point rests
 * flush on `ySurface`.
 */
export function groundObject(object, ySurface = 0) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) return object;

  object.position.y += ySurface - box.min.y;
  object.updateMatrixWorld(true);
  return object;
}

/**
 * Places `object` cleanly on top of `targetObject` with an optional vertical gap.
 */
export function stackOnTop(object, targetObject, gap = 0) {
  targetObject.updateMatrixWorld(true);
  const targetBox = new THREE.Box3().setFromObject(targetObject);
  if (targetBox.isEmpty()) return object;

  return groundObject(object, targetBox.max.y + gap);
}

/**
 * Snaps an Object3D's X and Z coordinates to a uniform grid (useful for voxel-craft).
 */
export function snapToGrid(object, gridSize = 1) {
  object.position.x = Math.round(object.position.x / gridSize) * gridSize;
  object.position.z = Math.round(object.position.z / gridSize) * gridSize;
  object.updateMatrixWorld(true);
  return object;
}

/**
 * Enables castShadow and receiveShadow across all meshes in a group.
 */
export function enableShadows(object, { cast = true, receive = true } = {}) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return object;
}
