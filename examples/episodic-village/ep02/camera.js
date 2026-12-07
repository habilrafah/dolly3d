import {
  createCameraPath,
  resolveEpisodicEntry,
  easeInOutCubic,
} from "/assets/primitives/index.js";

export function buildCamera(worldState, duration) {
  const entry = resolveEpisodicEntry(
    worldState,
    [-9.5, 6.8, 5.5],
    [0.5, 1.2, 0.8],
  );

  const cameraPath = createCameraPath({
    points: [
      entry.position,
      [-5.2, 5.4, 11.4],
      [4.8, 5.2, 12.2],
      [11.4, 7.2, 5.2],
    ],
    targets: [entry.target, [-0.8, 1.0, 1.6], [2.8, 0.8, 4.4], [2.2, 0.9, 3.6]],
  });

  function updateCamera(camera, t) {
    return cameraPath.apply(camera, easeInOutCubic(t / duration));
  }

  return { cameraPath, updateCamera, isContinuation: entry.isContinuation };
}
