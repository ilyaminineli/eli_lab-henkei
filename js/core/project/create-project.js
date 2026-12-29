import { createId } from "../../shared/id/create-id.js";
import { normalizeRational } from "../media/rational-time-conversion.js";

function inferAspectRatio(width, height) {
  const ratio = width / height;
  if (Math.abs(ratio - 16 / 9) < 0.002) return "16:9";
  if (Math.abs(ratio - 4 / 3) < 0.002) return "4:3";
  if (Math.abs(ratio - 1) < 0.002) return "1:1";
  if (Math.abs(ratio - 9 / 16) < 0.002) return "9:16";
  return "custom";
}

export function createProject(options = {}) {
  const now = new Date().toISOString();
  const settings = {
    width: 1920,
    height: 1080,
    fps: 30,
    colorSpace: "srgb",
    ...(options.settings ?? {}),
  };
  if (settings.frameRate != null) {
    const frameRate = normalizeRational(
      settings.frameRate,
      "Project frame rate",
    );
    if (frameRate.numerator <= 0)
      throw new RangeError("Project frame rate must be positive.");
    settings.frameRate = frameRate;
    // Keep the legacy numeric projection for existing UI and renderer consumers.
    settings.fps = frameRate.numerator / frameRate.denominator;
  }
  settings.aspectRatio =
    options.settings?.aspectRatio ??
    inferAspectRatio(settings.width, settings.height);

  const requestedTimeline = options.timeline ?? {};
  const durationFrames =
    options.durationFrames ??
    requestedTimeline.durationFrames ??
    Math.max(
      1,
      Math.round(Number(options.durationSeconds ?? 10) * settings.fps),
    );

  return {
    schemaVersion: 2,
    id: options.id ?? createId("project"),
    name: String(options.name ?? "Untitled HENKEI").trim() || "Untitled HENKEI",
    createdAt: options.createdAt ?? now,
    updatedAt: now,
    settings,
    assets: [],
    scenes: [],
    smartObjects: [],
    outputProfiles: [],
    timeline: {
      ...requestedTimeline,
      durationFrames,
      workRange: requestedTimeline.workRange ?? {
        startFrame: 0,
        endFrameExclusive: durationFrames,
      },
      tracks: requestedTimeline.tracks ?? [],
      animationTracks: requestedTimeline.animationTracks ?? [],
    },
    extensions: {},
  };
}
