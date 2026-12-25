import { createId } from "../../shared/id/create-id.js";
export function createProject(options = {}) {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    id: options.id ?? createId("project"),
    name:
      String(options.name ?? "Untitled Eikyotan").trim() || "Untitled Eikyotan",
    createdAt: options.createdAt ?? now,
    updatedAt: now,
    settings: {
      width: 1920,
      height: 1080,
      fps: 30,
      ...(options.settings ?? {}),
    },
    assets: [],
    scenes: [],
    timeline: { durationFrames: 300, tracks: [] },
    extensions: {},
  };
}
