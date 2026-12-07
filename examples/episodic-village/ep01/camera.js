import { createCameraPath, easeInOutCubic } from "/assets/primitives/index.js";

export function buildCamera(duration) {
  const cameraPath = createCameraPath({
    points: [
      [13.0, 9.5, 13.0],
      [6.0, 6.2, 12.2],
      [-4.2, 5.4, 10.6],
      [-9.5, 6.8, 5.5],
    ],
    targets: [
      [-1.0, 1.2, -1.0],
      [-2.2, 1.8, -2.4],
      [0.2, 1.0, 1.4],
      [0.5, 1.2, 0.8],
    ],
  });

  function updateCamera(camera, t) {
    return cameraPath.apply(camera, easeInOutCubic(t / duration));
  }

  return { cameraPath, updateCamera };
}
