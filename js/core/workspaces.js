import { createRegistry } from "./registry/create-registry.js";
export const workspaceRegistry = createRegistry("workspace");
[
  {
    id: "scene",
    label: "SCENE",
    description: "Composition and layer construction",
    icon: "▦",
    status: "available",
  },
  {
    id: "scenes",
    label: "SCENES",
    description: "Test Hub scene plate library",
    icon: "▤",
    status: "available",
  },
  {
    id: "motion",
    label: "MOTION",
    description: "Keyframes and procedural movement",
    icon: "⌁",
    status: "planned",
  },
  {
    id: "material",
    label: "MATERIAL",
    description: "Sources, surfaces and processing",
    icon: "▧",
    status: "planned",
  },
  {
    id: "edit",
    label: "EDIT",
    description: "Multitrack video and audio assembly",
    icon: "▤",
    status: "planned",
  },
  {
    id: "output",
    label: "OUTPUT",
    description: "Render queue and delivery",
    icon: "↗",
    status: "planned",
  },
].forEach((descriptor) => workspaceRegistry.register(descriptor));
