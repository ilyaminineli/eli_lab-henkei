export const centerTarget = Object.freeze({
  id: "center-target",
  name: "Center Target",
  category: "guides",
  description: "A center crosshair with concentric rings and axis lines.",
  defaults: { width: 1200, height: 1200, radius: 160, axis: true },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 320, max: 4320 },
    radius: { type: "number", min: 16, max: 600 },
    axis: { type: "boolean" }
  },
  palette: { ink: "#e6ebe4", muted: "#879389" },
  elements: [
    { type: "circle", cx: "$center-x", cy: "$center-y", r: "$radius", fill: "none", stroke: "$ink", strokeWidth: 2 },
    { type: "circle", cx: "$center-x", cy: "$center-y", r: "$radius*0.16", fill: "none", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$center-x-$radius*1.35", y1: "$center-y", x2: "$center-x+$radius*1.35", y2: "$center-y", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$center-x", y1: "$center-y-$radius*1.35", x2: "$center-x", y2: "$center-y+$radius*1.35", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$center-x-12", y1: "$center-y", x2: "$center-x+12", y2: "$center-y", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$center-x", y1: "$center-y-12", x2: "$center-x", y2: "$center-y+12", stroke: "$ink", strokeWidth: 3 }
  ]
});
