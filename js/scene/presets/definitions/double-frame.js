export const doubleFrame = Object.freeze({
  id: "double-frame",
  name: "Double Frame",
  category: "frames",
  description:
    "Nested rectangular borders with independently adjustable inset.",
  defaults: { width: 1600, height: 900, inset: 18, gap: 12 },
  parameters: {
    width: { type: "number", min: 320, max: 7680 },
    height: { type: "number", min: 180, max: 4320 },
    inset: { type: "number", min: 4, max: 240 },
    gap: { type: "number", min: 2, max: 120 },
  },
  palette: { ink: "#e6ebe4", muted: "#7e8a80" },
  elements: [
    {
      type: "rect",
      x: "$inset",
      y: "$inset",
      width: "$width-2*inset",
      height: "$height-2*inset",
      fill: "none",
      stroke: "$ink",
      strokeWidth: 3,
    },
    {
      type: "rect",
      x: "$inset+gap",
      y: "$inset+gap",
      width: "$width-2*inset-2*gap",
      height: "$height-2*inset-2*gap",
      fill: "none",
      stroke: "$muted",
      strokeWidth: 1,
    },
  ],
});
