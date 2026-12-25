export const registrationFrame = Object.freeze({
  id: "registration-frame",
  name: "Registration Frame",
  category: "composition",
  description: "A restrained frame with corner registration marks and a central alignment axis.",
  defaults: { width: 1600, height: 900, inset: 72, mark: 24, axis: true },
  parameters: {
    width: { type: "number", min: 320, max: 7680 },
    height: { type: "number", min: 180, max: 4320 },
    inset: { type: "number", min: 16, max: 320 },
    mark: { type: "number", min: 8, max: 96 },
    axis: { type: "boolean" }
  },
  palette: { ink: "#d9ddd2", muted: "#777e72", accent: "#a8b4a0" },
  elements: [
    { type: "rect", x: 0, y: 0, width: "$width", height: "$height", fill: "none", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$inset", y1: "$inset", x2: "$inset+$mark", y2: "$inset", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$inset", y1: "$inset", x2: "$inset", y2: "$inset+$mark", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$right-inset-mark", y1: "$inset", x2: "$right-inset", y2: "$inset", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$right-inset", y1: "$inset", x2: "$right-inset", y2: "$inset+mark", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$inset", y1: "$bottom-inset", x2: "$inset+mark", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$inset", y1: "$bottom-inset-mark", x2: "$inset", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$right-inset-mark", y1: "$bottom-inset", x2: "$right-inset", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$right-inset", y1: "$bottom-inset-mark", x2: "$right-inset", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$center-x", y1: "$inset", x2: "$center-x", y2: "$bottom-inset", stroke: "$muted", strokeWidth: 1, opacity: 0.5, when: "axis" },
    { type: "line", x1: "$inset", y1: "$center-y", x2: "$right-inset", y2: "$center-y", stroke: "$muted", strokeWidth: 1, opacity: 0.5, when: "axis" }
  ]
});
