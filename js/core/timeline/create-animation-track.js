import {
  ANIMATABLE_LAYER_PROPERTIES,
  KEYFRAME_INTERPOLATIONS,
} from "./evaluate-animation-tracks.js";

function validate(property, value, frame, interpolation) {
  if (!ANIMATABLE_LAYER_PROPERTIES.includes(property))
    throw new RangeError("Animation property is unsupported: " + property);
  if (!Number.isFinite(value))
    throw new TypeError("Animated property values must be finite.");
  if ((property === "width" || property === "height") && value <= 0)
    throw new RangeError(property + " keyframe values must be positive.");
  if (property === "opacity" && (value < 0 || value > 1))
    throw new RangeError("Opacity keyframe values must be between 0 and 1.");
  if (!Number.isSafeInteger(frame) || frame < 0)
    throw new RangeError("Keyframe frame must be a non-negative safe integer.");
  if (!KEYFRAME_INTERPOLATIONS.includes(interpolation))
    throw new RangeError("Keyframe interpolation is unsupported.");
}

export function setAnimationKeyframe(
  timeline,
  {
    trackId,
    keyframeId,
    sceneId,
    layerId,
    property,
    frame,
    value,
    interpolation = "linear",
  },
) {
  if (!timeline || typeof timeline !== "object")
    throw new TypeError("A project timeline is required.");
  if (
    ![sceneId, layerId, trackId, keyframeId].every(
      (item) => typeof item === "string" && item.trim(),
    )
  )
    throw new TypeError(
      "Animation keyframes require stable scene, layer, track and keyframe IDs.",
    );
  validate(property, value, frame, interpolation);
  const current = timeline.animationTracks ?? [];
  if (!Array.isArray(current))
    throw new TypeError("timeline.animationTracks must be an array.");
  const index = current.findIndex(
    (track) =>
      track.sceneId === sceneId &&
      track.layerId === layerId &&
      track.property === property,
  );
  const tracks = [...current];
  const track =
    index >= 0
      ? tracks[index]
      : {
          id: trackId,
          version: 1,
          sceneId,
          layerId,
          property,
          keyframes: [],
        };
  const keyframes = [...track.keyframes];
  const existing = keyframes.findIndex((item) => item.frame === frame);
  const next = {
    id: existing >= 0 ? keyframes[existing].id : keyframeId,
    frame,
    value,
    interpolation,
  };
  if (existing >= 0) keyframes[existing] = next;
  else keyframes.push(next);
  keyframes.sort((a, b) => a.frame - b.frame);
  const updated = { ...track, keyframes };
  if (index >= 0) tracks[index] = updated;
  else tracks.push(updated);
  return { ...timeline, animationTracks: tracks };
}

export function updateAnimationKeyframe(timeline, trackId, keyframeId, patch) {
  const tracks = timeline?.animationTracks ?? [];
  const index = tracks.findIndex((track) => track.id === trackId);
  if (index < 0) throw new Error("Animation track was not found.");
  const track = tracks[index];
  const keyIndex = track.keyframes.findIndex((item) => item.id === keyframeId);
  if (keyIndex < 0) throw new Error("Animation keyframe was not found.");
  const current = track.keyframes[keyIndex];
  const value = patch.value ?? current.value;
  const interpolation = patch.interpolation ?? current.interpolation;
  validate(track.property, value, current.frame, interpolation);
  const keyframes = [...track.keyframes];
  keyframes[keyIndex] = { ...current, value, interpolation };
  const nextTracks = [...tracks];
  nextTracks[index] = { ...track, keyframes };
  return { ...timeline, animationTracks: nextTracks };
}

export function removeAnimationKeyframe(timeline, trackId, keyframeId) {
  const tracks = timeline?.animationTracks ?? [];
  const index = tracks.findIndex((track) => track.id === trackId);
  if (index < 0) return timeline;
  const track = tracks[index];
  const keyframes = track.keyframes.filter((item) => item.id !== keyframeId);
  if (keyframes.length === track.keyframes.length) return timeline;
  const nextTracks = [...tracks];
  if (keyframes.length) nextTracks[index] = { ...track, keyframes };
  else nextTracks.splice(index, 1);
  return { ...timeline, animationTracks: nextTracks };
}
