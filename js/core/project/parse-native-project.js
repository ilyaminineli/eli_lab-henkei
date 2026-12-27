import { parseProject } from "./parse-project.js";
import { migrateProject } from "./migrate-project.js";

export function parseNativeProject(source) {
  let value;
  try {
    value = JSON.parse(source);
  } catch (error) {
    throw new Error("Invalid ELIHK project JSON: " + error.message);
  }
  if (value?.format && value.format !== "ELIHK")
    throw new Error("Unsupported native project format: " + value.format);
  if (
    value?.formatVersion != null &&
    ![1, 2].includes(value.formatVersion)
  )
    throw new Error("Unsupported ELIHK format version: " + value.formatVersion);
  if (value?.formatVersion === 1 && value.schemaVersion !== 1)
    throw new Error("ELIHK v1 files require project schemaVersion 1.");
  if (value?.formatVersion === 2 && value.schemaVersion !== 2)
    throw new Error("ELIHK v2 files require project schemaVersion 2.");

  return parseProject(JSON.stringify(migrateProject(value)));
}
