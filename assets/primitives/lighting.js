import * as THREE from "three";

export const LIGHTING_PRESETS = {
  daylight: {
    background: 0xdbeafe,
    fogColor: 0xdbeafe,
    fogNear: 35,
    fogFar: 110,
    skyColor: 0xeff6ff,
    groundColor: 0x9ca3af,
    hemiIntensity: 0.9,
    sunColor: 0xfff7ed,
    sunIntensity: 1.65,
    sunPosition: [18, 28, 16],
    exposure: 1.05,
  },
  goldenHour: {
    background: 0xfde6c4,
    fogColor: 0xfde6c4,
    fogNear: 30,
    fogFar: 95,
    skyColor: 0xffedd5,
    groundColor: 0x78716c,
    hemiIntensity: 0.85,
    sunColor: 0xffb36b,
    sunIntensity: 1.9,
    sunPosition: [26, 14, 18],
    exposure: 1.05,
  },
  softStudio: {
    background: 0xf4f1ea,
    fogColor: 0xf4f1ea,
    fogNear: 40,
    fogFar: 120,
    skyColor: 0xffffff,
    groundColor: 0xd6d3d1,
    hemiIntensity: 1.0,
    sunColor: 0xfffaf0,
    sunIntensity: 1.35,
    sunPosition: [14, 24, 18],
    exposure: 1.0,
  },
  twilight: {
    background: 0x1e293b,
    fogColor: 0x1e293b,
    fogNear: 25,
    fogFar: 85,
    skyColor: 0x475569,
    groundColor: 0x0f172a,
    hemiIntensity: 0.7,
    sunColor: 0x93c5fd,
    sunIntensity: 1.15,
    sunPosition: [-16, 20, 14],
    exposure: 1.0,
  },
};

export function createRiggedLighting(scene, renderer, options = {}) {
  const presetName = options.preset || "daylight";
  const cfg = {
    ...(LIGHTING_PRESETS[presetName] || LIGHTING_PRESETS.daylight),
    ...options,
  };

  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = cfg.exposure;
  }

  scene.background = new THREE.Color(cfg.background);
  if (cfg.fog !== false) {
    scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);
  }

  const hemiLight = new THREE.HemisphereLight(
    cfg.skyColor,
    cfg.groundColor,
    cfg.hemiIntensity,
  );
  hemiLight.position.set(0, 40, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  sunLight.position.set(...cfg.sunPosition);
  sunLight.castShadow = true;

  const mapSize = cfg.shadowMapSize || 2048;
  sunLight.shadow.mapSize.set(mapSize, mapSize);
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;

  const extent = cfg.shadowExtent || 25;
  sunLight.shadow.camera.left = -extent;
  sunLight.shadow.camera.right = extent;
  sunLight.shadow.camera.top = extent;
  sunLight.shadow.camera.bottom = -extent;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = extent * 4;
  sunLight.shadow.camera.updateProjectionMatrix();

  scene.add(sunLight);
  scene.add(sunLight.target);

  /**
   * Auto-fits the directional light shadow frustum tightly around a world root group.
   */
  function fitShadowsToWorld(worldRoot, padding = 4) {
    worldRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(worldRoot);
    if (box.isEmpty()) return;

    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z) * 0.65 + padding;

    const offset = new THREE.Vector3(...cfg.sunPosition);
    sunLight.target.position.copy(center);
    sunLight.position.copy(center).add(offset);

    sunLight.shadow.camera.left = -radius;
    sunLight.shadow.camera.right = radius;
    sunLight.shadow.camera.top = radius;
    sunLight.shadow.camera.bottom = -radius;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = offset.length() + radius * 3;
    sunLight.shadow.camera.updateProjectionMatrix();
  }

  return { hemiLight, sunLight, fitShadowsToWorld };
}
