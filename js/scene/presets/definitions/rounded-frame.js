export const roundedFrame = Object.freeze({
  id: "rounded-frame",
  name: "Rounded Frame",
  category: "frames",
  description: "A rounded archival frame with an adjustable inset and radius.",
  defaults: { width: 1200, height: 360, inset: 12, radius: 34 },
  parameters: {
    width: { type: "number", min: 320, max: 4320 },
    height: { type: "number", min: 120, max: 1800 },
    inset: { type: "number", min: 0, max: 120 },
    radius: { type: "number", min: 0, max: 180 }
  },
  palette: { ink: "#e6ebe4" },
  elements: [
    { type: "path", d: "M $inset+$radius $inset H $width-$inset-$radius Q $width-$inset $inset $width-$inset $inset+$radius V $height-$inset-$radius Q $width-$inset $height-$inset $width-$inset-$radius $height-$inset H $inset+$radius Q $inset $height-$inset $inset $height-$inset-$radius V $inset+$radius Q $inset $inset $inset+$radius $inset Z", fill: "none", stroke: "$ink", strokeWidth: 3 }
  ]
});
