import { createMediaClip, mapClipProjectFrameToSourcePosition } from "./create-media-clip.js";

function multiply(a, b) {
  const numerator = BigInt(a.numerator) * BigInt(b.numerator);
  const denominator = BigInt(a.denominator) * BigInt(b.denominator);
  const gcd = (x, y) => y ? gcd(y, x % y) : x || 1n;
  const divisor = gcd(numerator, denominator);
  const n = numerator / divisor, d = denominator / divisor;
  if (n > BigInt(Number.MAX_SAFE_INTEGER) || d > BigInt(Number.MAX_SAFE_INTEGER))
    throw new RangeError("Timeline edit source position exceeds safe bounds.");
  return { numerator: Number(n), denominator: Number(d) };
}
function add(a, b) {
  const numerator = BigInt(a.numerator) * BigInt(b.denominator) +
    BigInt(b.numerator) * BigInt(a.denominator);
  const denominator = BigInt(a.denominator) * BigInt(b.denominator);
  const gcd = (x, y) => y ? gcd(y, x % y) : x || 1n;
  const divisor = gcd(numerator, denominator);
  return { numerator: Number(numerator / divisor), denominator: Number(denominator / divisor) };
}
function projectRate(value) {
  return typeof value === "number"
    ? { numerator: Math.round(value * 1000), denominator: 1000 }
    : value;
}

export function splitClipAtProjectFrame({ clip, asset, projectFrame, projectFrameRate }) {
  if (!clip || !asset || !Number.isSafeInteger(projectFrame) ||
      projectFrame <= clip.startFrame ||
      projectFrame >= clip.startFrame + clip.durationFrames)
    return null;
  const mapped = mapClipProjectFrameToSourcePosition({
    clip, projectFrame, projectFrameRate,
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
    asset, id: clip.id, startFrame: clip.startFrame,
    durationFrames: leftDuration, sourceRange: leftRange,
    playbackRate: clip.playbackRate, reverse: clip.reverse, projectFrameRate,
  });
  const right = createMediaClip({
    asset, startFrame: projectFrame, durationFrames: rightDuration,
    sourceRange: rightRange, playbackRate: clip.playbackRate,
    reverse: clip.reverse, projectFrameRate,
  });
  return Object.freeze({ left, right });
}

export function duplicateMediaClip({ clip, asset, startFrame, projectFrameRate }) {
  if (!clip || !asset) throw new TypeError("Clip duplication requires a clip and its asset.");
  return createMediaClip({
    asset, startFrame, durationFrames: clip.durationFrames,
    sourceRange: clip.sourceRange, playbackRate: clip.playbackRate,
    reverse: clip.reverse, projectFrameRate,
  });
}

export function snapProjectFrameToClipEdges({
  frame, tracks, threshold = 3, excludeClipId = null,
}) {
  if (!Number.isSafeInteger(frame) || frame < 0 ||
      !Number.isSafeInteger(threshold) || threshold < 0)
    throw new RangeError("Snap frame and threshold must be non-negative safe integers.");
  let nearest = frame;
  let nearestDistance = threshold + 1;
  for (const track of tracks ?? []) {
    for (const clip of track?.clips ?? []) {
      if (clip.id === excludeClipId) continue;
      for (const edge of [clip.startFrame, clip.startFrame + clip.durationFrames]) {
        const distance = Math.abs(frame - edge);
        if (distance < nearestDistance ||
            (distance === nearestDistance && edge < nearest)) {
          nearest = edge;
          nearestDistance = distance;
        }
      }
    }
  }
  return nearestDistance <= threshold ? nearest : frame;
}

export function reorderMediaTrack(project, trackId, direction) {
  if (!Number.isInteger(direction) || ![-1, 1].includes(direction))
    throw new RangeError("Track direction must be -1 or 1.");
  const tracks = [...(project.timeline?.tracks ?? [])];
  const index = tracks.findIndex((track) => track.id === trackId && track.type === "media-track");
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
    if (typeof next.name !== "string" || !next.name.trim() ||
        typeof next.muted !== "boolean" || typeof next.hidden !== "boolean" ||
        typeof next.locked !== "boolean")
      throw new TypeError("Media track update is invalid.");
    next.name = next.name.trim();
    return next;
  });
  if (!tracks.some((track) => track.id === trackId && track.type === "media-track"))
    throw new Error("Media track does not exist.");
  return { ...project, timeline: { ...project.timeline, tracks } };
}
