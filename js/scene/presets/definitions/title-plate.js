export const titlePlate = Object.freeze({
  id: "title-plate",
  name: "Title Plate",
  category: "typography",
  description: "An archival title composition with a rule, index, title and secondary line.",
  defaults: { width: 1920, height: 1080, title: "UNTITLED", subtitle: "VISUAL STUDY / 001", index: "ELI LAB", margin: 112, fontSize: 104 },
  parameters: {
    width: { type: "number", min: 640, max: 7680 },
    height: { type: "number", min: 360, max: 4320 },
    title: { type: "string", maxLength: 80 },
    subtitle: { type: "string", maxLength: 120 },
    index: { type: "string", maxLength: 40 },
    margin: { type: "number", min: 24, max: 480 },
    fontSize: { type: "number", min: 24, max: 320 }
  },
  palette: { ink: "#d9ddd2", muted: "#858c80", accent: "#a8b4a0" },
  elements: [
    { type: "line", x1: "$margin", y1: "$top-rule", x2: "$right-margin", y2: "$top-rule", stroke: "$muted", strokeWidth: 2 },
    { type: "text", x: "$margin", y: "$index-y", text: "$index", fill: "$accent", fontSize: 22, letterSpacing: 4 },
    { type: "text", x: "$margin", y: "$title-y", text: "$title", fill: "$ink", fontSize: "$fontSize", fontWeight: 600 },
    { type: "line", x1: "$margin", y1: "$subtitle-rule", x2: "$right-margin", y2: "$subtitle-rule", stroke: "$muted", strokeWidth: 1 },
    { type: "text", x: "$margin", y: "$subtitle-y", text: "$subtitle", fill: "$muted", fontSize: 24, letterSpacing: 2 }
  ]
});
