import { evaluateAnimationTracks } from "./evaluate-animation-tracks.js";

/**
 * Resolve one immutable project frame from canonical project state.
 * Callers choose the frame explicitly for rendering; this function never reads
 * wall-clock time, schedules playback or mutates the project.
 */
export function evaluateProjectFrame(
  project,
  {
    frame = project?.timeline?.currentFrame ?? 0,
    sceneId = project?.scenes?.[0]?.id,
  } = {},
) {
  if (!project || typeof project !== "object") {
    throw new TypeError("A project is required for frame evaluation");
  }
  const fps = Number(project.settings?.fps);
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new RangeError("Project FPS must be positive and finite");
  }
  const durationFrames = Number(project.timeline?.durationFrames);
  if (!Number.isInteger(durationFrames) || durationFrames < 1) {
    throw new RangeError("Project durationFrames must be a positive integer");
  }
  if (!Number.isInteger(frame) || frame < 0 || frame >= durationFrames) {
    throw new RangeError(
      "Project frame must be an integer inside the project duration",
    );
  }
  const scene = project.scenes?.find((item) => item.id === sceneId);
  if (!scene) {
    throw new RangeError("Project frame scene was not found: " + sceneId);
  }
  const width = Number(scene.width);
  const height = Number(scene.height);
  if (
    !Number.isInteger(width) ||
    width < 1 ||
    !Number.isInteger(height) ||
    height < 1
  ) {
    throw new RangeError(
      "Project frame scene dimensions must be positive integers",
    );
  }
  const animatedLayers = evaluateAnimationTracks(
    project.timeline?.animationTracks ?? [],
    {
      sceneId: scene.id,
      frame,
    },
  );
  return Object.freeze({
    projectId: project.id,
    sceneId: scene.id,
    frame,
    fps,
    timeSeconds: frame / fps,
    durationFrames,
    durationSeconds: durationFrames / fps,
    width,
    height,
    aspectRatio: width / height,
    animatedLayers,
  });
}
