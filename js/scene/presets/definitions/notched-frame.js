export const notchedFrame = Object.freeze({
  id: "notched-frame",
  name: "Notched Frame",
  category: "frames",
  description: "A clipped-corner technical frame with chamfered edges.",
  defaults: { width: 1200, height: 420 },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 160, max: 1800 }
  },
  palette: { ink: "#e6ebe4" },
  elements: [
    { type: "path", d: "M 54 2 H 1146 L 1198 54 V 366 L 1146 418 H 54 L 2 366 V 54 Z", fill: "none", stroke: "$ink", strokeWidth: 3 }
  ]
});
