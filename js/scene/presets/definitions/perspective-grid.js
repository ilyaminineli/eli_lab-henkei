export const perspectiveGrid = Object.freeze({
  id: "perspective-grid",
  name: "Perspective Grid",
  category: "geometry",
  description: "An orthographic field with converging perspective guides.",
  defaults: { width: 1600, height: 900, horizon: 0.48, divisions: 8 },
  parameters: {
    width: { type: "number", min: 640, max: 7680 },
    height: { type: "number", min: 360, max: 4320 },
    horizon: { type: "number", min: 0.2, max: 0.8 },
    divisions: { type: "number", min: 4, max: 16, step: 1 }
  },
  palette: { ink: "#e6ebe4", muted: "#77847a" },
  elements: [
    { type: "rect", x: 0, y: 0, width: "$width", height: "$height", fill: "none", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: 0, y1: "$height*$horizon", x2: "$width", y2: "$height*$horizon", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: 0, y1: "$height", x2: "$center-x", y2: "$height*$horizon", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$width/8", y1: "$height", x2: "$center-x", y2: "$height*$horizon", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$width/4", y1: "$height", x2: "$center-x", y2: "$height*$horizon", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$width*3/8", y1: "$height", x2: "$center-x", y2: "$height*$horizon", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$width*5/8", y1: "$height", x2: "$center-x", y2: "$height*$horizon", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$width*3/4", y1: "$height", x2: "$center-x", y2: "$height*$horizon", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$width*7/8", y1: "$height", x2: "$center-x", y2: "$height*$horizon", stroke: "$muted", strokeWidth: 1 }
  ]
});
