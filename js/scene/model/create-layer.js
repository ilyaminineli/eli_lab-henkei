import { createId } from "../../shared/id/create-id.js";
const defaults = {
  rect: { width: 320, height: 180, fill: "#d9ddd2" },
  ellipse: { width: 220, height: 220, fill: "#d9ddd2" },
  text: { width: 400, height: 80, text: "TEXT", fontSize: 64, fill: "#d9ddd2" },
  "scene-plate": { width: 1920, height: 1080 },
  composition: { width: 1920, height: 1080 },
  group: {
    width: 640,
    height: 360,
    rotation: 0,
    groupVersion: 1,
    blendMode: "source-over",
    isolation: "isolated",
    children: [],
  },
};
export function createLayer(type, { name } = {}) {
  if (!Object.hasOwn(defaults, type))
    throw new Error("Unsupported layer type: " + type);
  const preset = defaults[type];
  return {
    id: createId("layer"),
    type,
    name: name ?? type[0].toUpperCase() + type.slice(1),
    x: 80,
    y: 80,
    opacity: 1,
    visible: true,
    locked: false,
    ...structuredClone(preset),
  };
}
