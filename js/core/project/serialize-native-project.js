import { validateProject } from "./validate-project.js";
export function serializeNativeProject(project) {
  validateProject(project);
  return JSON.stringify(
    { ...project, format: "ELIHK", formatVersion: 1 },
    null,
    2,
  );
}
