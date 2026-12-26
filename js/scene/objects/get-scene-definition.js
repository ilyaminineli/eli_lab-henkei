import { getPreset } from "../presets/list-presets.js";
import { getObject } from "./list-objects.js";
export function getSceneDefinition(id) {
  return getPreset(id) ?? getObject(id);
}
