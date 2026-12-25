export const cropMarks = Object.freeze({
  id: "crop-marks",
  name: "Crop Marks",
  category: "guides",
  description: "Four independent corner marks with adjustable inset and length.",
  defaults: { width: 1600, height: 900, inset: 72, mark: 28 },
  parameters: {
    width: { type: "number", min: 320, max: 7680 },
    height: { type: "number", min: 180, max: 4320 },
    inset: { type: "number", min: 8, max: 480 },
    mark: { type: "number", min: 4, max: 160 }
  },
  palette: { ink: "#e6ebe4", muted: "#7e8a80" },
  elements: [
    { type: "line", x1: "$inset", y1: "$inset", x2: "$inset+$mark", y2: "$inset", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$inset", y1: "$inset", x2: "$inset", y2: "$inset+$mark", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$right-inset-mark", y1: "$inset", x2: "$right-inset", y2: "$inset", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$right-inset", y1: "$inset", x2: "$right-inset", y2: "$inset+$mark", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$inset", y1: "$bottom-inset", x2: "$inset+$mark", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$inset", y1: "$bottom-inset-mark", x2: "$inset", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$right-inset-mark", y1: "$bottom-inset", x2: "$right-inset", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 3 },
    { type: "line", x1: "$right-inset", y1: "$bottom-inset-mark", x2: "$right-inset", y2: "$bottom-inset", stroke: "$ink", strokeWidth: 3 }
  ]
});
