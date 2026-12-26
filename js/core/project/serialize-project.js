import { validateProject } from "./validate-project.js";
export function serializeProject(project) {
  validateProject(project);
  return JSON.stringify(project, null, 2);
}
