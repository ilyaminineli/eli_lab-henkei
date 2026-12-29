import {
  createMediaClip,
  mapClipProjectFrameToSourcePosition,
} from "./create-media-clip.js";
import { rationalFromDecimal } from "./rational-time-conversion.js";

function multiply(a, b) {
  const numerator = BigInt(a.numerator) * BigInt(b.numerator);
  const denominator = BigInt(a.denominator) * BigInt(b.denominator);
  const gcd = (x, y) => (y ? gcd(y, x % y) : x || 1n);
  const divisor = gcd(numerator, denominator);
  const n = numerator / divisor,
    d = denominator / divisor;
  if (
    n > BigInt(Number.MAX_SAFE_INTEGER) ||
    d > BigInt(Number.MAX_SAFE_INTEGER)
  )
    throw new RangeError("Timeline edit source position exceeds safe bounds.");
  return { numerator: Number(n), denominator: Number(d) };
}
function add(a, b) {
  const numerator =
    BigInt(a.numerator) * BigInt(b.denominator) +
    BigInt(b.numerator) * BigInt(a.denominator);
  const denominator = BigInt(a.denominator) * BigInt(b.denominator);
  const gcd = (x, y) => (y ? gcd(y, x % y) : x || 1n);
  const divisor = gcd(numerator, denominator);
  return {
    numerator: Number(numerator / divisor),
    denominator: Number(denominator / divisor),
  };
}
function projectRate(value) {
  return typeof value === "number"
    ? rationalFromDecimal(value, "Project frame rate")
    : value;
}

export function splitClipAtProjectFrame({
  clip,
  asset,
  projectFrame,
  projectFrameRate,
}) {
  if (
    !clip ||
    !asset ||
    !Number.isSafeInteger(projectFrame) ||
    projectFrame <= clip.startFrame ||
    projectFrame >= clip.startFrame + clip.durationFrames
  )
    return null;
  const mapped = mapClipProjectFrameToSourcePosition({
    clip,
    projectFrame,
    projectFrameRate,
  });
  if (!mapped?.inSourceRange)
    throw new RangeError("Cannot split a clip outside its source range.");
  const rate = projectRate(projectFrameRate);
  const sourceStep = multiply(
    { numerator: rate.denominator, denominator: rate.numerator },
    clip.playbackRate,
  );
  const step = multiply(sourceStep, clip.sourceRange.unitsPerSecond);
  const boundary = clip.reverse ? add(mapped.position, step) : mapped.position;
  const leftDuration = projectFrame - clip.startFrame;
  const rightDuration = clip.durationFrames - leftDuration;
  const leftRange = clip.reverse
    ? { ...clip.sourceRange, in: boundary, out: clip.sourceRange.out }
    : { ...clip.sourceRange, in: clip.sourceRange.in, out: boundary };
  const rightRange = clip.reverse
    ? { ...clip.sourceRange, in: clip.sourceRange.in, out: boundary }
    : { ...clip.sourceRange, in: boundary, out: clip.sourceRange.out };
  const left = createMediaClip({
    asset,
    id: clip.id,
    startFrame: clip.startFrame,
    durationFrames: leftDuration,
    sourceRange: leftRange,
    playbackRate: clip.playbackRate,
    reverse: clip.reverse,
    projectFrameRate,
  });
  const right = createMediaClip({
    asset,
    startFrame: projectFrame,
    durationFrames: rightDuration,
    sourceRange: rightRange,
    playbackRate: clip.playbackRate,
    reverse: clip.reverse,
    projectFrameRate,
  });
  return Object.freeze({ left, right });
}

export function duplicateMediaClip({
  clip,
  asset,
  startFrame,
  projectFrameRate,
}) {
  if (!clip || !asset)
    throw new TypeError("Clip duplication requires a clip and its asset.");
  return createMediaClip({
    asset,
    startFrame,
    durationFrames: clip.durationFrames,
    sourceRange: clip.sourceRange,
    playbackRate: clip.playbackRate,
    reverse: clip.reverse,
    projectFrameRate,
  });
}

export function snapProjectFrameToClipEdges({
  frame,
  tracks,
  threshold = 3,
  excludeClipId = null,
}) {
  if (
    !Number.isSafeInteger(frame) ||
    frame < 0 ||
    !Number.isSafeInteger(threshold) ||
    threshold < 0
  )
    throw new RangeError(
      "Snap frame and threshold must be non-negative safe integers.",
    );
  let nearest = frame;
  let nearestDistance = threshold + 1;
  for (const track of tracks ?? []) {
    for (const clip of track?.clips ?? []) {
      if (clip.id === excludeClipId) continue;
      for (const edge of [
        clip.startFrame,
        clip.startFrame + clip.durationFrames,
      ]) {
        const distance = Math.abs(frame - edge);
        if (
          distance < nearestDistance ||
          (distance === nearestDistance && edge < nearest)
        ) {
          nearest = edge;
          nearestDistance = distance;
        }
      }
    }
  }
  return nearestDistance <= threshold ? nearest : frame;
}

export function moveMediaClips({
  project,
  trackId,
  clipIds,
  deltaFrames,
  snapThreshold = 3,
}) {
  if (!Number.isSafeInteger(deltaFrames))
    throw new TypeError("Clip movement requires an integer frame delta.");
  if (!Number.isSafeInteger(snapThreshold) || snapThreshold < 0)
    throw new RangeError("Clip snap threshold must be a non-negative integer.");

  const tracks = project?.timeline?.tracks;
  const durationFrames = project?.timeline?.durationFrames;
  if (
    !Array.isArray(tracks) ||
    !Number.isSafeInteger(durationFrames) ||
    durationFrames < 1
  )
    throw new TypeError("Clip movement requires a valid project timeline.");

  const track = tracks.find(
    (item) => item.id === trackId && item.type === "media-track",
  );
  if (!track) throw new Error("Media track does not exist.");
  if (track.locked) throw new Error("Cannot move clips on a locked track.");

  const movingIds = new Set(clipIds ?? []);
  if (!movingIds.size) throw new Error("Select at least one clip to move.");
  const moving = track.clips.filter((clip) => movingIds.has(clip.id));
  if (moving.length !== movingIds.size)
    throw new Error("Every selected clip must belong to the active track.");

  for (const clip of moving) {
    if (
      !Number.isSafeInteger(clip.startFrame) ||
      !Number.isSafeInteger(clip.durationFrames) ||
      clip.startFrame < 0 ||
      clip.durationFrames < 1 ||
      clip.startFrame + clip.durationFrames > durationFrames
    )
      throw new RangeError("Selected clip has an invalid project-frame range.");
  }

  let resolvedDelta = deltaFrames;
  if (snapThreshold > 0 && deltaFrames !== 0) {
    let bestCorrection = 0;
    let bestDistance = snapThreshold + 1;
    for (const clip of moving) {
      for (const edge of [
        clip.startFrame,
        clip.startFrame + clip.durationFrames,
      ]) {
        const proposedEdge = edge + deltaFrames;
        for (const peerTrack of tracks) {
          for (const peer of peerTrack?.clips ?? []) {
            if (movingIds.has(peer.id)) continue;
            for (const peerEdge of [
              peer.startFrame,
              peer.startFrame + peer.durationFrames,
            ]) {
              const correction = peerEdge - proposedEdge;
              const distance = Math.abs(correction);
              if (
                distance <= snapThreshold &&
                (distance < bestDistance ||
                  (distance === bestDistance && correction < bestCorrection))
              ) {
                bestCorrection = correction;
                bestDistance = distance;
              }
            }
          }
        }
      }
    }
    if (bestDistance <= snapThreshold) resolvedDelta += bestCorrection;
  }

  const minimumDelta = Math.max(...moving.map((clip) => -clip.startFrame));
  const maximumDelta = Math.min(
    ...moving.map(
      (clip) => durationFrames - clip.startFrame - clip.durationFrames,
    ),
  );
  const appliedDelta = Math.max(
    minimumDelta,
    Math.min(maximumDelta, resolvedDelta),
  );
  if (appliedDelta === 0) return Object.freeze({ project, appliedDelta });

  const nextTracks = tracks.map((item) =>
    item.id !== trackId
      ? item
      : {
          ...item,
          clips: item.clips.map((clip) =>
            movingIds.has(clip.id)
              ? { ...clip, startFrame: clip.startFrame + appliedDelta }
              : clip,
          ),
        },
  );
  return Object.freeze({
    project: {
      ...project,
      timeline: { ...project.timeline, tracks: nextTracks },
    },
    appliedDelta,
  });
}

export function reorderMediaTrack(project, trackId, direction) {
  if (!Number.isInteger(direction) || ![-1, 1].includes(direction))
    throw new RangeError("Track direction must be -1 or 1.");
  const tracks = [...(project.timeline?.tracks ?? [])];
  const index = tracks.findIndex(
    (track) => track.id === trackId && track.type === "media-track",
  );
  if (index < 0) throw new Error("Media track does not exist.");
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= tracks.length) return project;
  [tracks[index], tracks[nextIndex]] = [tracks[nextIndex], tracks[index]];
  return { ...project, timeline: { ...project.timeline, tracks } };
}

export function updateMediaTrack(project, trackId, patch) {
  const allowed = new Set(["name", "muted", "hidden", "locked"]);
  if (!patch || Object.keys(patch).some((key) => !allowed.has(key)))
    throw new TypeError("Media track update contains unsupported fields.");
  const tracks = (project.timeline?.tracks ?? []).map((track) => {
    if (track.id !== trackId || track.type !== "media-track") return track;
    const next = { ...track, ...patch };
    if (
      typeof next.name !== "string" ||
      !next.name.trim() ||
      typeof next.muted !== "boolean" ||
      typeof next.hidden !== "boolean" ||
      typeof next.locked !== "boolean"
    )
      throw new TypeError("Media track update is invalid.");
    next.name = next.name.trim();
    return next;
  });
  if (
    !tracks.some(
      (track) => track.id === trackId && track.type === "media-track",
    )
  )
    throw new Error("Media track does not exist.");
  return { ...project, timeline: { ...project.timeline, tracks } };
}
