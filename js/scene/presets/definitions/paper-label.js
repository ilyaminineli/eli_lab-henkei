export const paperLabel = Object.freeze({
  id: "paper-label",
  name: "Paper Label",
  category: "frames",
  description: "A clipped-corner label plate with a ruled footer.",
  defaults: { width: 1200, height: 360, cut: 48, footer: 72 },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 120, max: 1800 },
    cut: { type: "number", min: 8, max: 180 },
    footer: { type: "number", min: 24, max: 240 },
  },
  palette: { ink: "#e6ebe4", muted: "#879389" },
  elements: [
    {
      type: "polygon",
      points: [
        { x: 0, y: 0 },
        { x: "$width-$cut", y: 0 },
        { x: "$width", y: "$cut" },
        { x: "$width", y: "$height" },
        { x: 0, y: "$height" },
      ],
      fill: "none",
      stroke: "$ink",
      strokeWidth: 3,
    },
    {
      type: "line",
      x1: 0,
      y1: "$height-$footer",
      x2: "$width",
      y2: "$height-$footer",
      stroke: "$muted",
      strokeWidth: 1,
    },
  ],
});
