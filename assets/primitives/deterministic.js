/**
 * Mulberry32 seeded PRNG — returns a deterministic function yielding [0, 1).
 */
export function seededRandom(seed = 1337) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min = 0, max = 1) {
  return Math.min(Math.max(value, min), max);
}

export function lerp(a, b, u) {
  return a + (b - a) * u;
}

/**
 * Maps global timeline time `t` (seconds) into a normalized [0, 1] progress
 * for a specific animation window.
 */
export function segmentProgress(t, start, duration) {
  if (duration <= 0) return t >= start ? 1 : 0;
  return clamp((t - start) / duration, 0, 1);
}

export function easeInOutCubic(u) {
  const x = clamp(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(u) {
  const x = clamp(u);
  return 1 - Math.pow(1 - x, 3);
}

export function easeOutBack(u, overshoot = 1.70158) {
  const x = clamp(u);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

/**
 * Damped spring curve with ~9% overshoot. Exact at endpoints: 0 -> 0, 1 -> 1.
 */
export function springPop(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return 1 - Math.exp(-6 * u) * Math.cos(u * Math.PI * 2.5);
}
