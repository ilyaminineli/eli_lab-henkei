export const ANIMATABLE_LAYER_PROPERTIES = Object.freeze([
  "x",
  "y",
  "width",
  "height",
  "rotation",
  "opacity",
]);
export const KEYFRAME_INTERPOLATIONS = Object.freeze([
  "linear",
  "hold",
  "ease-in",
  "ease-out",
  "ease-in-out",
]);

function easeProgress(t, mode) {
  const value = Math.max(0, Math.min(1, t));
  if (mode === "hold") return 0;
  if (mode === "ease-in") return value * value;
  if (mode === "ease-out") return 1 - (1 - value) * (1 - value);
  if (mode === "ease-in-out")
    return value < 0.5
      ? 2 * value * value
      : 1 - Math.pow(-2 * value + 2, 2) / 2;
  return value;
}

function evaluateTrack(track, frame) {
  const keys = track.keyframes;
  if (!keys.length) return null;
  if (frame <= keys[0].frame) return keys[0].value;
  for (let index = 0; index < keys.length - 1; index += 1) {
    const a = keys[index],
      b = keys[index + 1];
    if (frame > b.frame) continue;
    if (frame === b.frame) return b.value;
    const t = (frame - a.frame) / (b.frame - a.frame);
    return a.value + (b.value - a.value) * easeProgress(t, a.interpolation);
  }
  return keys[keys.length - 1].value;
}

/** Evaluate serializable object-property tracks at one explicit integer frame. */
export function evaluateAnimationTracks(tracks = [], { sceneId, frame } = {}) {
  if (!Array.isArray(tracks))
    throw new TypeError("Animation tracks must be an array.");
  if (typeof sceneId !== "string" || !sceneId.trim())
    throw new TypeError("Animation evaluation requires a scene ID.");
  if (!Number.isSafeInteger(frame) || frame < 0)
    throw new RangeError(
      "Animation evaluation requires a non-negative integer frame.",
    );
  const patches = new Map();
  for (const track of tracks) {
    if (track?.sceneId !== sceneId) continue;
    const value = evaluateTrack(track, frame);
    if (!Number.isFinite(value)) continue;
    const properties = patches.get(track.layerId) ?? {};
    properties[track.property] = value;
    patches.set(track.layerId, properties);
  }
  return Object.freeze(
    [...patches].map(([layerId, properties]) =>
      Object.freeze({ layerId, properties: Object.freeze({ ...properties }) }),
    ),
  );
}
