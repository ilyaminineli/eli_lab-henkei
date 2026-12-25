export const modularGrid = Object.freeze({
  id: "modular-grid",
  name: "Modular Grid",
  category: "geometry",
  description: "A proportional grid with adjustable rows, columns and margins.",
  defaults: { width: 1600, height: 900, margin: 64, columns: 8, rows: 4 },
  parameters: {
    width: { type: "number", min: 320, max: 7680 },
    height: { type: "number", min: 180, max: 4320 },
    margin: { type: "number", min: 0, max: 480 },
    columns: { type: "number", min: 2, max: 24, step: 1 },
    rows: { type: "number", min: 2, max: 16, step: 1 }
  },
  palette: { ink: "#dfe6dc", muted: "#77847a" },
  elements: [
    { type: "rect", x: "$margin", y: "$margin", width: "$inner-width", height: "$inner-height", fill: "none", stroke: "$ink", strokeWidth: 2 },
    { type: "line", x1: "$margin+$inner-width/8", y1: "$margin", x2: "$margin+$inner-width/8", y2: "$bottom-margin", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin+$inner-width/4", y1: "$margin", x2: "$margin+$inner-width/4", y2: "$bottom-margin", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin+$inner-width*3/8", y1: "$margin", x2: "$margin+$inner-width*3/8", y2: "$bottom-margin", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin+$inner-width/2", y1: "$margin", x2: "$margin+$inner-width/2", y2: "$bottom-margin", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin+$inner-width*5/8", y1: "$margin", x2: "$margin+$inner-width*5/8", y2: "$bottom-margin", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin+$inner-width*3/4", y1: "$margin", x2: "$margin+$inner-width*3/4", y2: "$bottom-margin", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin+$inner-width*7/8", y1: "$margin", x2: "$margin+$inner-width*7/8", y2: "$bottom-margin", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin", y1: "$margin+$inner-height/4", x2: "$right-margin", y2: "$margin+$inner-height/4", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin", y1: "$margin+$inner-height/2", x2: "$right-margin", y2: "$margin+$inner-height/2", stroke: "$muted", strokeWidth: 1 },
    { type: "line", x1: "$margin", y1: "$margin+$inner-height*3/4", x2: "$right-margin", y2: "$margin+$inner-height*3/4", stroke: "$muted", strokeWidth: 1 }
  ]
});
