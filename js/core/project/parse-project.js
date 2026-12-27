import { migrateProject } from "./migrate-project.js";
import { validateProject } from "./validate-project.js";
export function parseProject(source) {
  let project;
  try {
    project = JSON.parse(source);
  } catch (error) {
    throw new Error("Invalid project JSON: " + error.message);
  }
  return validateProject(migrateProject(project));
}
