export const roundedFrame = Object.freeze({
  id: "rounded-frame",
  name: "Rounded Frame",
  category: "frames",
  description: "A rounded archival frame with a soft continuous contour.",
  defaults: { width: 1200, height: 360 },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 120, max: 1800 }
  },
  palette: { ink: "#e6ebe4" },
  elements: [
    { type: "path", d: "M 42 12 H 1158 Q 1188 12 1188 42 V 318 Q 1188 348 1158 348 H 42 Q 12 348 12 318 V 42 Q 12 12 42 12 Z", fill: "none", stroke: "$ink", strokeWidth: 3 }
  ]
});
