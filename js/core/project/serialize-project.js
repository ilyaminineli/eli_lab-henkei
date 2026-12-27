import { migrateProject } from "./migrate-project.js";
import { validateProject } from "./validate-project.js";

export function serializeProject(project) {
  const current = migrateProject(project);
  validateProject(current);
  return JSON.stringify(current, null, 2);
}
