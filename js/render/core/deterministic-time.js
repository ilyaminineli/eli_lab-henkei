const clamp01 = (value) => Math.max(0, Math.min(1, value));

export function loopPhase(timeSeconds, loopSeconds, offsetSeconds = 0) {
  if (!Number.isFinite(timeSeconds) || !Number.isFinite(offsetSeconds)) {
    throw new RangeError("Loop time and offset must be finite");
  }
  if (!Number.isFinite(loopSeconds) || loopSeconds <= 0) {
    throw new RangeError("Loop duration must be positive and finite");
  }
  const local = timeSeconds + offsetSeconds;
  return (((local % loopSeconds) + loopSeconds) % loopSeconds) / loopSeconds;
}

export function loopTimeSeconds(timeSeconds, loopSeconds, offsetSeconds = 0) {
  return loopPhase(timeSeconds, loopSeconds, offsetSeconds) * loopSeconds;
}

export const easing = Object.freeze({
  linear: (value) => clamp01(value),
  smoothstep: (value) => {
    const t = clamp01(value);
    return t * t * (3 - 2 * t);
  },
  easeIn: (value) => Math.pow(clamp01(value), 3),
  easeOut: (value) => 1 - Math.pow(1 - clamp01(value), 3),
  easeInOut: (value) => {
    const t = clamp01(value);
    return t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },
  backOut: (value) => {
    const t = clamp01(value) - 1;
    const overshoot = 1.35;
    return 1 + (overshoot + 1) * Math.pow(t, 3) + overshoot * Math.pow(t, 2);
  },
});

export function evaluateEasing(name, progress) {
  const fn = easing[name];
  if (!fn) throw new RangeError("Unknown easing function: " + name);
  if (!Number.isFinite(progress)) {
    throw new RangeError("Easing progress must be finite");
  }
  return fn(progress);
}
