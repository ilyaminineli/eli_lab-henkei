import { createId } from "../../shared/id/create-id.js";
import { rationalFromDecimal } from "./rational-time-conversion.js";

function rational(value, label, allowZero = false) {
  if (
    !value ||
    !Number.isSafeInteger(value.numerator) ||
    !Number.isSafeInteger(value.denominator) ||
    value.denominator <= 0 ||
    (allowZero ? value.numerator < 0 : value.numerator <= 0)
  )
    throw new TypeError(label + " must be a valid rational value.");
  return { numerator: value.numerator, denominator: value.denominator };
}
function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}
function normalize(n, d) {
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const divisor = gcd(n, d);
  n /= divisor;
  d /= divisor;
  if (
    n > BigInt(Number.MAX_SAFE_INTEGER) ||
    n < BigInt(Number.MIN_SAFE_INTEGER) ||
    d > BigInt(Number.MAX_SAFE_INTEGER)
  )
    throw new RangeError("Media clip rational position exceeds safe bounds.");
  return { numerator: Number(n), denominator: Number(d) };
}
function add(a, b) {
  return normalize(
    BigInt(a.numerator) * BigInt(b.denominator) +
      BigInt(b.numerator) * BigInt(a.denominator),
    BigInt(a.denominator) * BigInt(b.denominator),
  );
}
function subtract(a, b) {
  return normalize(
    BigInt(a.numerator) * BigInt(b.denominator) -
      BigInt(b.numerator) * BigInt(a.denominator),
    BigInt(a.denominator) * BigInt(b.denominator),
  );
}
function multiply(...values) {
  return normalize(
    values.reduce((n, value) => n * BigInt(value.numerator), 1n),
    values.reduce((d, value) => d * BigInt(value.denominator), 1n),
  );
}
function compare(a, b) {
  const left = BigInt(a.numerator) * BigInt(b.denominator);
  const right = BigInt(b.numerator) * BigInt(a.denominator);
  return left < right ? -1 : left > right ? 1 : 0;
}
function projectRate(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0)
      throw new TypeError("Project FPS must be positive.");
    return rationalFromDecimal(value, "Project FPS");
  }
  return rational(value, "Project frame rate");
}

export function createMediaTrack({
  id = createId("track"),
  name = "Media Track",
  kind = "video",
} = {}) {
  if (!["video", "audio"].includes(kind))
    throw new TypeError("Media track kind must be video or audio.");
  if (typeof name !== "string" || !name.trim())
    throw new TypeError("Media track name is required.");
  return {
    id,
    type: "media-track",
    version: 1,
    kind,
    name: name.trim(),
    muted: false,
    hidden: false,
    locked: false,
    clips: [],
  };
}

/** Derive the clip's source unit and units-per-second from its source contract. */
export function getAssetSourceTimebase(asset) {
  if (
    !asset ||
    typeof asset.id !== "string" ||
    !asset.id.trim() ||
    !asset.source ||
    typeof asset.source.id !== "string" ||
    !asset.source.id.trim()
  )
    throw new TypeError(
      "Media clip requires an asset with a stable source identity.",
    );
  if (asset.kind === "image-sequence") {
    const sequence = asset.source.imageSequence;
    if (!sequence) throw new TypeError("Image sequence asset has no manifest.");
    return {
      unit: "frames",
      unitsPerSecond: rational(sequence.frameRate, "Image sequence cadence"),
      sourceIn: { numerator: sequence.firstFrameNumber, denominator: 1 },
      sourceOut: { numerator: sequence.lastFrameNumber + 1, denominator: 1 },
    };
  }
  if (asset.kind === "video" || asset.kind === "audio") {
    const metadata = asset.mediaMetadata ?? {};
    if (!metadata.duration)
      throw new TypeError(
        "Media source duration is unknown; provide an explicit sourceRange.",
      );
    if (asset.kind === "audio" && metadata.sampleRate) {
      const sampleRate = rational(
        { numerator: metadata.sampleRate, denominator: 1 },
        "Audio sample rate",
      );
      return {
        unit: "samples",
        unitsPerSecond: sampleRate,
        sourceIn: { numerator: 0, denominator: 1 },
        sourceOut: multiply(metadata.duration, sampleRate),
      };
    }
    if (metadata.frameRate) {
      const frameRate = rational(metadata.frameRate, "Video frame rate");
      return {
        unit: "frames",
        unitsPerSecond: frameRate,
        sourceIn: { numerator: 0, denominator: 1 },
        sourceOut: multiply(metadata.duration, frameRate),
      };
    }
    return {
      unit: "seconds",
      unitsPerSecond: { numerator: 1, denominator: 1 },
      sourceIn: { numerator: 0, denominator: 1 },
      sourceOut: rational(metadata.duration, "Media duration", true),
    };
  }
  throw new TypeError(
    "Only video, audio and image-sequence assets can become media clips.",
  );
}

export function getMaximumClipDurationFrames({
  sourceRange,
  unitsPerSecond,
  projectFrameRate,
  playbackRate,
  reverse = false,
}) {
  const range = subtract(sourceRange.out, sourceRange.in);
  if (compare(range, { numerator: 0, denominator: 1 }) <= 0)
    throw new RangeError(
      "Media clip source range must have positive duration.",
    );
  const rate = rational(playbackRate, "Playback rate");
  const project = projectRate(projectFrameRate);
  const unitsPerProjectFrame = multiply(
    { numerator: project.denominator, denominator: project.numerator },
    rate,
    rational(unitsPerSecond, "Source units per second"),
  );
  const numerator =
    BigInt(range.numerator) * BigInt(unitsPerProjectFrame.denominator);
  const denominator =
    BigInt(range.denominator) * BigInt(unitsPerProjectFrame.numerator);
  const frames = reverse
    ? numerator / denominator
    : (numerator + denominator - 1n) / denominator;
  if (frames < 1n)
    throw new RangeError(
      "Source range is shorter than one project-frame sample at this playback rate.",
    );
  if (frames > BigInt(Number.MAX_SAFE_INTEGER))
    throw new RangeError("Media clip duration exceeds safe integer bounds.");
  return Number(frames);
}

export function createMediaClip({
  asset,
  startFrame = 0,
  durationFrames,
  sourceRange,
  playbackRate = { numerator: 1, denominator: 1 },
  reverse = false,
  projectFrameRate = 30,
  id = createId("clip"),
} = {}) {
  if (!Number.isSafeInteger(startFrame) || startFrame < 0)
    throw new RangeError(
      "Media clip startFrame must be a non-negative safe integer.",
    );
  if (typeof reverse !== "boolean")
    throw new TypeError("Media clip reverse must be boolean.");
  const timebase = getAssetSourceTimebase(asset);
  const range = sourceRange ?? {
    in: timebase.sourceIn,
    out: timebase.sourceOut,
    unit: timebase.unit,
    unitsPerSecond: timebase.unitsPerSecond,
  };
  if (!range || !["frames", "samples", "seconds"].includes(range.unit))
    throw new TypeError("Media clip sourceRange requires a supported unit.");
  if (range.unit !== timebase.unit)
    throw new TypeError(
      "Media clip sourceRange unit must match its source timebase.",
    );
  const suppliedRate = rational(
    range.unitsPerSecond ?? timebase.unitsPerSecond,
    "Source units per second",
  );
  if (compare(suppliedRate, timebase.unitsPerSecond) !== 0)
    throw new TypeError(
      "Media clip source rate must match its asset source timebase.",
    );
  const normalizedRange = {
    in: rational(range.in, "Source in-point", true),
    out: rational(range.out, "Source out-point", true),
    unit: range.unit,
    unitsPerSecond: suppliedRate,
  };
  if (compare(normalizedRange.out, normalizedRange.in) <= 0)
    throw new RangeError(
      "Media clip source out-point must be after its in-point.",
    );
  if (
    compare(normalizedRange.in, timebase.sourceIn) < 0 ||
    compare(normalizedRange.out, timebase.sourceOut) > 0
  )
    throw new RangeError(
      "Media clip source range exceeds the known source duration.",
    );
  const speed = rational(playbackRate, "Playback rate");
  const maximum = getMaximumClipDurationFrames({
    sourceRange: normalizedRange,
    unitsPerSecond: normalizedRange.unitsPerSecond,
    projectFrameRate,
    playbackRate: speed,
    reverse,
  });
  const duration = durationFrames == null ? maximum : durationFrames;
  if (!Number.isSafeInteger(duration) || duration < 1)
    throw new RangeError(
      "Media clip durationFrames must be a positive safe integer.",
    );
  return {
    id,
    type: "media-clip",
    version: 1,
    assetId: asset.id,
    sourceId: asset.source.id,
    startFrame,
    durationFrames: Math.min(duration, maximum),
    sourceRange: normalizedRange,
    playbackRate: speed,
    reverse,
    durationPolicy: "clamp-to-source",
  };
}

/**
 * Map a project frame to an exact rational source position. The clip range is
 * half-open; reverse playback samples backwards from its exclusive out-point.
 */
export function mapClipProjectFrameToSourcePosition({
  clip,
  projectFrame,
  projectFrameRate,
}) {
  if (!clip || clip.type !== "media-clip" || clip.version !== 1)
    throw new TypeError("Source mapping requires a version-1 media clip.");
  if (
    !Number.isSafeInteger(projectFrame) ||
    projectFrame < clip.startFrame ||
    projectFrame >= clip.startFrame + clip.durationFrames
  )
    return null;
  const project = projectRate(projectFrameRate);
  const speed = rational(clip.playbackRate, "Playback rate");
  const range = clip.sourceRange;
  const unitsPerSecond = rational(
    range.unitsPerSecond,
    "Source units per second",
  );
  const elapsedFrames = projectFrame - clip.startFrame;
  const projectSeconds = {
    numerator: elapsedFrames * project.denominator,
    denominator: project.numerator,
  };
  let offset = multiply(projectSeconds, speed, unitsPerSecond);
  if (clip.reverse) {
    const oneProjectFrame = multiply(
      { numerator: project.denominator, denominator: project.numerator },
      speed,
      unitsPerSecond,
    );
    offset = add(offset, oneProjectFrame);
    return Object.freeze({
      unit: range.unit,
      position: subtract(range.out, offset),
      inSourceRange: compare(subtract(range.out, offset), range.in) >= 0,
    });
  }
  const position = add(range.in, offset);
  return Object.freeze({
    unit: range.unit,
    position,
    inSourceRange: compare(position, range.out) < 0,
  });
}

export function validateMediaTrack(
  track,
  {
    assets,
    timelineDurationFrames,
    projectFrameRate,
    trackIds = new Set(),
    clipIds = new Set(),
  } = {},
) {
  if (
    !track ||
    track.type !== "media-track" ||
    track.version !== 1 ||
    !["video", "audio"].includes(track.kind) ||
    typeof track.id !== "string" ||
    !track.id.trim() ||
    typeof track.name !== "string" ||
    !track.name.trim() ||
    typeof track.muted !== "boolean" ||
    typeof track.hidden !== "boolean" ||
    typeof track.locked !== "boolean" ||
    !Array.isArray(track.clips)
  )
    throw new TypeError("Media track record is invalid.");
  if (trackIds.has(track.id))
    throw new TypeError("Media track IDs must be unique.");
  trackIds.add(track.id);
  for (const clip of track.clips) {
    if (
      !clip ||
      clip.type !== "media-clip" ||
      clip.version !== 1 ||
      typeof clip.id !== "string" ||
      !clip.id.trim() ||
      !Number.isSafeInteger(clip.startFrame) ||
      clip.startFrame < 0 ||
      !Number.isSafeInteger(clip.durationFrames) ||
      clip.durationFrames < 1 ||
      clip.startFrame + clip.durationFrames > timelineDurationFrames ||
      typeof clip.assetId !== "string" ||
      typeof clip.sourceId !== "string" ||
      typeof clip.reverse !== "boolean" ||
      clip.durationPolicy !== "clamp-to-source" ||
      !clip.sourceRange ||
      !["frames", "samples", "seconds"].includes(clip.sourceRange.unit)
    )
      throw new TypeError("Media clip record is invalid.");
    if (clipIds.has(clip.id))
      throw new TypeError("Media clip IDs must be unique.");
    clipIds.add(clip.id);
    const asset = assets.find((item) => item.id === clip.assetId);
    if (!asset || asset.source?.id !== clip.sourceId)
      throw new TypeError(
        "Media clip source identity does not match its asset.",
      );
    if (
      track.kind === "audio"
        ? asset.kind !== "audio"
        : !["video", "image-sequence"].includes(asset.kind)
    )
      throw new TypeError(
        "Media clip asset kind is incompatible with its track.",
      );
    const sourceTimebase = getAssetSourceTimebase(asset);
    if (clip.sourceRange.unit !== sourceTimebase.unit)
      throw new TypeError(
        "Media clip source unit does not match its asset source timebase.",
      );
    const sourceRange = {
      in: rational(clip.sourceRange.in, "Clip source in-point", true),
      out: rational(clip.sourceRange.out, "Clip source out-point", true),
    };
    if (compare(sourceRange.out, sourceRange.in) <= 0)
      throw new TypeError(
        "Media clip source range must have positive duration.",
      );
    if (
      compare(sourceRange.in, sourceTimebase.sourceIn) < 0 ||
      compare(sourceRange.out, sourceTimebase.sourceOut) > 0
    )
      throw new RangeError(
        "Media clip source range exceeds its asset duration.",
      );
    const rate = rational(
      clip.sourceRange.unitsPerSecond,
      "Clip source units per second",
    );
    if (compare(rate, sourceTimebase.unitsPerSecond) !== 0)
      throw new TypeError(
        "Media clip source rate does not match its asset source timebase.",
      );
    const speed = rational(clip.playbackRate, "Clip playback rate");
    const maximum = getMaximumClipDurationFrames({
      sourceRange,
      unitsPerSecond: rate,
      projectFrameRate,
      playbackRate: speed,
      reverse: clip.reverse,
    });
    if (clip.durationFrames > maximum)
      throw new RangeError("Media clip duration exceeds its source range.");
  }
  return true;
}
