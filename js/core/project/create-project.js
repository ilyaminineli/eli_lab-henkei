import { createId } from "../../shared/id/create-id.js";
export function createProject(options = {}) {
  const now = new Date().toISOString();
  const settings = {
    width: 1920,
    height: 1080,
    fps: 30,
    aspectRatio: "16:9",
    colorSpace: "srgb",
    ...(options.settings ?? {}),
  };
  return {
    schemaVersion: 1,
    id: options.id ?? createId("project"),
    name: String(options.name ?? "Untitled HENKEI").trim() || "Untitled HENKEI",
    createdAt: options.createdAt ?? now,
    updatedAt: now,
    settings,
    assets: [],
    scenes: [],
    smartObjects: [],
    outputProfiles: [],
    timeline: { durationFrames: 300, tracks: [] },
    extensions: {},
  };
}
