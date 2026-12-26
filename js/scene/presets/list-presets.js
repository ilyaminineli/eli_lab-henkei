import { geometricPlate } from "./definitions/geometric-plate.js";
import { registrationFrame } from "./definitions/registration-frame.js";
import { titlePlate } from "./definitions/title-plate.js";
const presets = [registrationFrame, geometricPlate, titlePlate];
export function listPresets() {
  return presets.map(({ id, name, category, description }) => ({
    id,
    name,
    category,
    description,
  }));
}
export function getPreset(id) {
  return presets.find((preset) => preset.id === id) ?? null;
}
