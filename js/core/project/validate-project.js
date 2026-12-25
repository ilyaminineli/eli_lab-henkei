export function validateProject(project) {
  if (!project || typeof project !== "object" || Array.isArray(project))
    throw new TypeError("Project must be an object.");
  if (project.schemaVersion !== 1)
    throw new Error(
      "Unsupported project schema version: " +
        (project.schemaVersion ?? "missing") +
        ".",
    );
  if (typeof project.id !== "string" || !project.id.trim())
    throw new Error("Project id must be a non-empty string.");
  if (typeof project.name !== "string" || !project.name.trim())
    throw new Error("Project name must be a non-empty string.");
  if (!Array.isArray(project.assets) || !Array.isArray(project.scenes))
    throw new Error("Project assets and scenes must be arrays.");
  if (!project.timeline || !Array.isArray(project.timeline.tracks))
    throw new Error("Project timeline.tracks must be an array.");
  const s = project.settings;
  if (
    !s ||
    !Number.isInteger(s.width) ||
    s.width < 1 ||
    !Number.isInteger(s.height) ||
    s.height < 1 ||
    !Number.isFinite(s.fps) ||
    s.fps <= 0
  )
    throw new Error(
      "Project settings require positive dimensions and frame rate.",
    );
  return project;
}
