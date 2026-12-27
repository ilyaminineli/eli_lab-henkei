import { migrateProject } from "./migrate-project.js";
import { validateProject } from "./validate-project.js";

export function serializeNativeProject(project) {
  const current = migrateProject(project);
  validateProject(current);
  return JSON.stringify(
    { ...current, format: "ELIHK", formatVersion: 2 },
    null,
    2,
  );
}
