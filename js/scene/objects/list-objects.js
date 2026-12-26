import { cropMarks } from "../presets/definitions/crop-marks.js";
import { doubleFrame } from "../presets/definitions/double-frame.js";
import { centerTarget } from "../presets/definitions/center-target.js";
import { modularGrid } from "../presets/definitions/modular-grid.js";
import { filmFrame } from "../presets/definitions/film-frame.js";
import { paperLabel } from "../presets/definitions/paper-label.js";
import { perspectiveGrid } from "../presets/definitions/perspective-grid.js";
import { roundedFrame } from "../presets/definitions/rounded-frame.js";
import { notchedFrame } from "../presets/definitions/notched-frame.js";
import { tornPaper } from "../presets/definitions/torn-paper.js";
const objects = [
  cropMarks,
  doubleFrame,
  centerTarget,
  modularGrid,
  filmFrame,
  paperLabel,
  perspectiveGrid,
  roundedFrame,
  notchedFrame,
  tornPaper,
];
export function listObjects() {
  return objects.map(({ id, name, category, description }) => ({
    id,
    name,
    category,
    description,
  }));
}
export function getObject(id) {
  return objects.find((object) => object.id === id) ?? null;
}
