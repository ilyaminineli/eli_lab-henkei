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
  if (value?.formatVersion != null && value.formatVersion !== 1)
    throw new Error("Unsupported ELIHK format version: " + value.formatVersion);
  return parseProject(JSON.stringify(migrateProject(value)));
}
