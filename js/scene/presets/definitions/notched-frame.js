export const notchedFrame = Object.freeze({
  id: "notched-frame",
  name: "Notched Frame",
  category: "frames",
  description: "A clipped and notched frame derived from the label and folder shapes.",
  defaults: { width: 1200, height: 420, cut: 54, notch: 22 },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 160, max: 1800 },
    cut: { type: "number", min: 8, max: 180 },
    notch: { type: "number", min: 4, max: 80 }
  },
  palette: { ink: "#e6ebe4" },
  elements: [
    { type: "path", d: "M 0 $cut L $cut 0 H $width-$cut L $width $cut V $height-$cut L $width-$cut $height H $cut L 0 $height-$cut Z", fill: "none", stroke: "$ink", strokeWidth: 3 }
  ]
});
