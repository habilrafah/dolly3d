import { createCameraPath, easeInOutCubic } from "/assets/primitives/index.js";

export function buildCamera(duration) {
  const cameraPath = createCameraPath({
    points: [
      [11.5, 8.2, 16.5],
      [4.5, 5.2, 14.8],
      [-7.8, 4.9, 13.6],
      [-11.0, 7.6, 8.2],
    ],
    targets: [
      [0.0, 1.35, 0.0],
      [-0.6, 1.15, -0.5],
      [-0.2, 1.25, 1.2],
      [0.3, 1.4, 0.2],
    ],
  });

  function updateCamera(camera, t) {
    return cameraPath.apply(camera, easeInOutCubic(t / duration));
  }

  return { cameraPath, updateCamera };
}
