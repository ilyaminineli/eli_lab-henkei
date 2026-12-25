export const filmFrame = Object.freeze({
  id: "film-frame",
  name: "Film Frame",
  category: "frames",
  description: "A film gate with perforation windows and an inset image area.",
  defaults: { width: 1600, height: 900, rail: 72, hole: 22 },
  parameters: {
    width: { type: "number", min: 640, max: 7680 },
    height: { type: "number", min: 360, max: 4320 },
    rail: { type: "number", min: 36, max: 180 },
    hole: { type: "number", min: 8, max: 48 }
  },
  palette: { ink: "#e6ebe4", muted: "#879389" },
  elements: [
    { type: "rect", x: "$rail", y: 0, width: "$width-2*rail", height: "$height", fill: "none", stroke: "$ink", strokeWidth: 3 },
    { type: "rect", x: "$rail+14", y: 14, width: "$width-2*rail-28", height: "$height-28", fill: "none", stroke: "$muted", strokeWidth: 1 },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.08-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.08-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.20-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.20-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.32-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.32-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.44-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.44-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.56-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.56-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.68-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.68-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.80-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.80-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$rail/2-$hole/2", y: "$height*0.92-$hole/2", width: "$hole", height: "$hole", fill: "$ink" },
    { type: "rect", x: "$width-rail/2-hole/2", y: "$height*0.92-hole/2", width: "$hole", height: "$hole", fill: "$ink" },
  ]
});
