import { createId } from "../../shared/id/create-id.js";
import { DEFAULT_OUTPUT_NAMING_TEMPLATE } from "../output-filename.js";

export const OUTPUT_PROFILE_FORMATS = Object.freeze([
  "svg-still",
  "png-sequence",
  "webm-video",
]);
const PROFILE_VERSION = 1;

function defaultEncoder(format, audio = false) {
  if (format === "svg-still") {
    return {
      id: "svg-serializer",
      version: "1",
      status: "available",
      container: "svg",
      mimeType: "image/svg+xml",
      videoCodec: null,
      audioCodec: null,
      videoBitrateBps: null,
      audioBitrateBps: null,
    };
  }
  if (format === "png-sequence") {
    return {
      id: "canvas-png",
      version: "1",
      status: "available",
      container: "png-sequence",
      mimeType: "image/png",
      videoCodec: null,
      audioCodec: null,
      videoBitrateBps: null,
      audioBitrateBps: null,
    };
  }
  if (format === "webm-video") {
    return {
      id: "media-recorder",
      version: "browser",
      status: "planned",
      container: "webm",
      mimeType: "video/webm;codecs=vp9",
      videoCodec: "vp9",
      audioCodec: audio ? "opus" : null,
      videoBitrateBps: 8000000,
      audioBitrateBps: audio ? 192000 : null,
    };
  }
  throw new RangeError("Unsupported output profile format: " + format);
}

function derive(profile) {
  const frameCount =
    profile.frameRange.endFrameExclusive - profile.frameRange.startFrame;
  return {
    ...profile,
    frameCount,
    durationSeconds: frameCount / profile.fps,
  };
}

export function validateOutputProfile(profile, project) {
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
    throw new TypeError("Output profile must be an object.");
  }
  if (profile.profileVersion !== PROFILE_VERSION)
    throw new Error("Unsupported output profile version.");
  if (typeof profile.id !== "string" || !profile.id.trim())
    throw new Error("Output profile id is required.");
  if (typeof profile.name !== "string" || !profile.name.trim())
    throw new Error("Output profile name is required.");
  if (!OUTPUT_PROFILE_FORMATS.includes(profile.format))
    throw new Error("Output profile format is unsupported.");
  if (
    !Number.isInteger(profile.width) ||
    profile.width < 1 ||
    !Number.isInteger(profile.height) ||
    profile.height < 1
  ) {
    throw new Error("Output profile dimensions must be positive integers.");
  }
  if (!Number.isFinite(profile.fps) || profile.fps <= 0 || profile.fps > 240) {
    throw new Error(
      "Output profile FPS must be positive and no greater than 240.",
    );
  }
  if (typeof profile.colorSpace !== "string" || !profile.colorSpace.trim()) {
    throw new Error("Output profile colorSpace is required.");
  }
  if (
    !profile.frameRange ||
    !Number.isInteger(profile.frameRange.startFrame) ||
    !Number.isInteger(profile.frameRange.endFrameExclusive) ||
    profile.frameRange.startFrame < 0 ||
    profile.frameRange.endFrameExclusive <= profile.frameRange.startFrame
  ) {
    throw new Error(
      "Output profile frame range must be a valid half-open frame interval.",
    );
  }
  const expectedCount =
    profile.frameRange.endFrameExclusive - profile.frameRange.startFrame;
  if (profile.frameCount !== expectedCount)
    throw new Error(
      "Output profile frameCount does not match its frame range.",
    );
  if (
    !Number.isFinite(profile.durationSeconds) ||
    Math.abs(profile.durationSeconds - expectedCount / profile.fps) > 1e-9
  ) {
    throw new Error(
      "Output profile durationSeconds does not match frameCount and FPS.",
    );
  }
  if (profile.format === "svg-still" && expectedCount !== 1) {
    throw new Error("SVG still profiles must contain exactly one frame.");
  }
  if (
    typeof profile.alpha !== "boolean" ||
    typeof profile.audio !== "boolean"
  ) {
    throw new Error("Output profile alpha and audio flags must be boolean.");
  }
  if (
    profile.outputNameTemplate != null &&
    (typeof profile.outputNameTemplate !== "string" ||
      !profile.outputNameTemplate.trim() ||
      profile.outputNameTemplate.length > 120)
  )
    throw new Error(
      "Output naming template must be a non-empty string no longer than 120 characters.",
    );
  const backgroundColor =
    profile.backgroundColor ?? (profile.alpha ? "transparent" : "#000000");
  if (
    backgroundColor !== "transparent" &&
    !/^#[0-9a-f]{6}$/i.test(backgroundColor)
  )
    throw new Error(
      "Output background must be transparent or a six-digit hex color.",
    );
  const encoder = profile.encoder;
  if (
    !encoder ||
    typeof encoder !== "object" ||
    ["id", "version", "status", "container", "mimeType"].some(
      (key) => typeof encoder[key] !== "string" || !encoder[key].trim(),
    )
  ) {
    throw new Error("Output profile encoder metadata is incomplete.");
  }
  if (!["available", "planned"].includes(encoder.status))
    throw new Error("Output encoder status is invalid.");
  for (const key of ["videoCodec", "audioCodec"]) {
    if (
      encoder[key] != null &&
      (typeof encoder[key] !== "string" || !encoder[key].trim())
    ) {
      throw new Error(
        "Output encoder " + key + " must be null or a non-empty string.",
      );
    }
  }
  for (const key of ["videoBitrateBps", "audioBitrateBps"]) {
    if (
      encoder[key] != null &&
      (!Number.isInteger(encoder[key]) || encoder[key] < 1)
    ) {
      throw new Error(
        "Output encoder " + key + " must be a positive integer or null.",
      );
    }
  }
  if (
    profile.format === "svg-still" &&
    (encoder.container !== "svg" ||
      encoder.mimeType !== "image/svg+xml" ||
      encoder.status !== "available")
  ) {
    throw new Error(
      "SVG still profiles require the available SVG serializer metadata.",
    );
  }
  if (
    profile.format === "png-sequence" &&
    (encoder.container !== "png-sequence" || encoder.mimeType !== "image/png")
  ) {
    throw new Error(
      "PNG sequence profiles require PNG sequence encoder metadata.",
    );
  }
  if (profile.format === "webm-video") {
    if (
      !encoder.videoCodec ||
      !encoder.videoBitrateBps ||
      encoder.container !== "webm" ||
      !encoder.mimeType.startsWith("video/webm")
    ) {
      throw new Error(
        "WebM output requires container, MIME type, video codec and bitrate metadata.",
      );
    }
    if (profile.audio && (!encoder.audioCodec || !encoder.audioBitrateBps)) {
      throw new Error(
        "Audio-enabled WebM output requires audio codec and bitrate metadata.",
      );
    }
    if (
      !profile.audio &&
      (encoder.audioCodec != null || encoder.audioBitrateBps != null)
    ) {
      throw new Error(
        "Silent WebM output cannot retain audio encoder metadata.",
      );
    }
  } else if (
    profile.audio ||
    encoder.audioCodec != null ||
    encoder.videoCodec != null
  ) {
    throw new Error(
      "Still and PNG-sequence profiles cannot declare audio or video codecs.",
    );
  }
  if (
    project?.timeline?.durationFrames != null &&
    profile.frameRange.endFrameExclusive > project.timeline.durationFrames
  ) {
    throw new Error("Output profile frame range exceeds the project timeline.");
  }
  return profile;
}

export function createOutputProfile(
  project,
  {
    format = "svg-still",
    name,
    frameRange,
    fps = project?.settings?.fps ?? 30,
    width = project?.settings?.width ?? 1920,
    height = project?.settings?.height ?? 1080,
    colorSpace = project?.settings?.colorSpace ?? "srgb",
    alpha = format !== "webm-video",
    audio = false,
    outputNameTemplate = DEFAULT_OUTPUT_NAMING_TEMPLATE,
    backgroundColor = alpha
      ? "transparent"
      : (project?.settings?.backgroundColor ?? "#000000"),
    encoder,
  } = {},
) {
  if (!project || typeof project !== "object")
    throw new TypeError("A project is required to create an output profile.");
  const timelineFrames = Math.max(
    1,
    Number(project.timeline?.durationFrames) || 1,
  );
  const range = frameRange ?? {
    startFrame: 0,
    endFrameExclusive: format === "svg-still" ? 1 : timelineFrames,
  };
  const resolvedEncoder = {
    ...defaultEncoder(format, audio),
    ...(encoder ?? {}),
  };
  const profile = derive({
    profileVersion: PROFILE_VERSION,
    id: createId("output-profile"),
    name:
      name ??
      (format === "svg-still"
        ? "SVG Still"
        : format === "png-sequence"
          ? "PNG Sequence"
          : "WebM Video"),
    format,
    width,
    height,
    fps,
    colorSpace,
    backgroundColor,
    outputNameTemplate,
    frameRange: { ...range },
    alpha,
    audio,
    encoder: resolvedEncoder,
  });
  validateOutputProfile(profile, project);
  return profile;
}

export function updateOutputProfile(profile, patch, project) {
  const next = { ...profile, ...patch };
  if (patch.format && patch.format !== profile.format) {
    const audio = patch.format === "webm-video" ? Boolean(patch.audio) : false;
    next.audio = audio;
    next.alpha = patch.alpha ?? patch.format !== "webm-video";
    next.encoder = {
      ...defaultEncoder(patch.format, audio),
      ...(patch.encoder ?? {}),
    };
    if (!patch.frameRange && patch.format === "svg-still") {
      next.frameRange = {
        startFrame: profile.frameRange.startFrame,
        endFrameExclusive: profile.frameRange.startFrame + 1,
      };
    } else if (!patch.frameRange && profile.format === "svg-still") {
      next.frameRange = {
        startFrame: 0,
        endFrameExclusive: Math.max(
          1,
          Number(project?.timeline?.durationFrames) || 1,
        ),
      };
    }
  } else if (patch.encoder) {
    next.encoder = { ...profile.encoder, ...patch.encoder };
  }
  if (
    patch.alpha != null &&
    patch.alpha !== profile.alpha &&
    patch.backgroundColor == null
  )
    next.backgroundColor = patch.alpha ? "transparent" : "#000000";
  if (patch.audio != null && next.format === "webm-video") {
    next.encoder = {
      ...next.encoder,
      audioCodec: patch.audio
        ? (patch.encoder?.audioCodec ?? next.encoder.audioCodec ?? "opus")
        : null,
      audioBitrateBps: patch.audio
        ? (patch.encoder?.audioBitrateBps ??
          next.encoder.audioBitrateBps ??
          192000)
        : null,
    };
  }
  const updated = derive(next);
  validateOutputProfile(updated, project);
  return updated;
}

export function deleteOutputProfile(profiles, profileId) {
  return profiles.filter((profile) => profile.id !== profileId);
}
