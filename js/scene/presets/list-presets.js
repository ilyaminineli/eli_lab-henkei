import { geometricPlate } from "./definitions/geometric-plate.js";
import { registrationFrame } from "./definitions/registration-frame.js";
import { titlePlate } from "./definitions/title-plate.js";
import { cropMarks } from "./definitions/crop-marks.js";
import { doubleFrame } from "./definitions/double-frame.js";
import { centerTarget } from "./definitions/center-target.js";
import { modularGrid } from "./definitions/modular-grid.js";
import { filmFrame } from "./definitions/film-frame.js";
import { paperLabel } from "./definitions/paper-label.js";
import { perspectiveGrid } from "./definitions/perspective-grid.js";
import { roundedFrame } from "./definitions/rounded-frame.js";
import { notchedFrame } from "./definitions/notched-frame.js";
import { tornPaper } from "./definitions/torn-paper.js";
const presets = [
  registrationFrame, geometricPlate, titlePlate,
  cropMarks, doubleFrame, centerTarget, modularGrid,
  filmFrame, paperLabel, perspectiveGrid, roundedFrame, notchedFrame, tornPaper
];
export function listPresets() {
  return presets.map(({ id, name, category, description }) => ({ id, name, category, description }));
}
export function getPreset(id) {
  return presets.find((preset) => preset.id === id) ?? null;
}
