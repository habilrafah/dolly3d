/**
 * Default baseline structure for persistent 1-world episodic state.
 */
export function createDefaultWorldState({
  worldId = "default-world",
  style = "diorama-toy",
  episode = 1,
} = {}) {
  return {
    worldId,
    style,
    episode,
    zones: [],
    actors: [],
    cameraEnd: null,
    history: [],
  };
}

/**
 * Safely loads world-state.json via fetch. Falls back cleanly if the file
 * does not exist yet (e.g., first run of Episode 1).
 */
export async function loadWorldState(url, fallbackOptions = {}) {
  if (!url) return createDefaultWorldState(fallbackOptions);
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return createDefaultWorldState(fallbackOptions);
    }
    const data = await res.json();
    return {
      ...createDefaultWorldState(fallbackOptions),
      ...data,
      zones: Array.isArray(data?.zones) ? data.zones : [],
      actors: Array.isArray(data?.actors) ? data.actors : [],
      history: Array.isArray(data?.history) ? data.history : [],
    };
  } catch {
    return createDefaultWorldState(fallbackOptions);
  }
}

/**
 * Resolves the opening camera position & target for an episode.
 * When `worldState.cameraEnd` exists (Episode 2+), returns those exact
 * coordinates so the camera spline continues without a jump cut.
 */
export function resolveEpisodicEntry(
  worldState,
  fallbackPosition = [12, 9, 13],
  fallbackTarget = [0, 1.2, 0],
) {
  const endPos = worldState?.cameraEnd?.position;
  const endTarget = worldState?.cameraEnd?.target;

  const hasValidEnd =
    Array.isArray(endPos) &&
    endPos.length === 3 &&
    Array.isArray(endTarget) &&
    endTarget.length === 3;

  if (hasValidEnd) {
    return {
      position: endPos.map(Number),
      target: endTarget.map(Number),
      isContinuation: true,
    };
  }

  return {
    position: fallbackPosition.map(Number),
    target: fallbackTarget.map(Number),
    isContinuation: false,
  };
}

/**
 * Checks whether a circular footprint at (x, z) overlaps any registered
 * zone in worldState.zones.
 */
export function isZoneOccupied(worldState, x, z, radius = 1, padding = 0.4) {
  const zones = Array.isArray(worldState?.zones) ? worldState.zones : [];
  for (const zone of zones) {
    const zx = Number(zone.x) || 0;
    const zz = Number(zone.z) || 0;
    const zr = Number(zone.radius) || 1;
    const dist = Math.hypot(x - zx, z - zz);
    if (dist < radius + zr + padding) {
      return true;
    }
  }
  return false;
}
