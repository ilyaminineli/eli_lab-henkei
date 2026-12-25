export const geometricPlate = Object.freeze({
  id: "geometric-plate",
  name: "Geometric Plate",
  category: "geometry",
  description: "Layered geometric fields with a strict orthogonal grid and a single muted accent.",
  defaults: { width: 1200, height: 1200, margin: 96, rotation: 0, density: 3 },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 320, max: 4320 },
    margin: { type: "number", min: 24, max: 480 },
    rotation: { type: "number", min: 0, max: 270, step: 90 },
    density: { type: "number", min: 1, max: 6 }
  },
  palette: { ink: "#d9ddd2", paper: "#171a17", accent: "#8e9b8a", muted: "#596158" },
  elements: [
    { type: "rect", x: 0, y: 0, width: "$width", height: "$height", fill: "$paper" },
    { type: "rect", x: "$margin", y: "$margin", width: "$inner-width", height: "$inner-height", fill: "none", stroke: "$muted", strokeWidth: 2 },
    { type: "rect", x: "$margin", y: "$margin", width: "$field-width", height: "$field-height", fill: "$accent" },
    { type: "rect", x: "$field-right", y: "$margin", width: "$field-width", height: "$field-height", fill: "$ink" },
    { type: "rect", x: "$margin", y: "$field-bottom", width: "$field-width", height: "$field-height", fill: "$ink" },
    { type: "rect", x: "$field-right", y: "$field-bottom", width: "$field-width", height: "$field-height", fill: "$accent" },
    { type: "line", x1: "$center-x", y1: "$margin", x2: "$center-x", y2: "$bottom-margin", stroke: "$paper", strokeWidth: 2 },
    { type: "line", x1: "$margin", y1: "$center-y", x2: "$right-margin", y2: "$center-y", stroke: "$paper", strokeWidth: 2 },
    { type: "circle", cx: "$center-x", cy: "$center-y", r: "$center-radius", fill: "$paper" },
    { type: "circle", cx: "$center-x", cy: "$center-y", r: "$center-radius-small", fill: "$ink" }
  ]
});
