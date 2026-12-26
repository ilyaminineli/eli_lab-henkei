import { ASPECT_RATIOS } from "./aspect-ratios.js";
export function setDocumentSize(
  project,
  { width, height, aspectRatio = "custom" },
) {
  if (
    !Number.isInteger(width) ||
    width < 1 ||
    !Number.isInteger(height) ||
    height < 1
  )
    throw new RangeError("Document dimensions must be positive integers.");
  return {
    ...project,
    settings: { ...project.settings, width, height, aspectRatio },
    scenes: project.scenes.map((scene) => ({ ...scene, width, height })),
  };
}
export function setAspectRatio(project, ratio, options = {}) {
  const preset = ASPECT_RATIOS[ratio];
  if (!preset) throw new RangeError("Unsupported aspect ratio: " + ratio);
  return setDocumentSize(project, {
    width: options.width ?? preset.width,
    height: options.height ?? preset.height,
    aspectRatio: ratio,
  });
}
