import { createCameraPath, easeInOutCubic } from "/assets/primitives/index.js";

export function buildCamera(duration) {
  const cameraPath = createCameraPath({
    points: [
      [-10.8, 6.4, 8.8],
      [-3.5, 5.4, 8.2],
      [6.2, 5.8, 8.6],
      [0.4, 10.6, 14.2],
    ],
    targets: [
      [-6.5, 0.55, -0.4],
      [-1.5, 0.55, 0.1],
      [5.5, 0.55, 0.6],
      [0.0, 0.4, 0.0],
    ],
  });

  function updateCamera(camera, t) {
    return cameraPath.apply(camera, easeInOutCubic(t / duration));
  }

  return { cameraPath, updateCamera };
}
