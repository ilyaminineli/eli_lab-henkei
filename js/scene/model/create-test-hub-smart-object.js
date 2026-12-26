import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";

export const TEST_HUB_SCENE_PASSES = Object.freeze([
  { id: "background", label: "BACKGROUND / OPTICAL UNDERLAY" },
  { id: "architecture", label: "SCENE ARCHITECTURE" },
  { id: "atmosphere", label: "WEATHER / ATMOSPHERE" },
  { id: "finish", label: "FILM FINISH" },
]);
export const SMART_OBJECT_BLEND_MODES = Object.freeze([
  "source-over",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "difference",
  "exclusion",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
]);
function defaultPasses() {
  return Object.fromEntries(
    TEST_HUB_SCENE_PASSES.map(({ id }) => [
      id,
      { visible: true, opacity: 1, blendMode: "source-over" },
    ]),
  );
}
export function createTestHubSceneSmartObject(sceneId, { id } = {}) {
  const preset = testHubScenePresets.find((item) => item.id === sceneId);
  if (!preset) throw new RangeError("Unknown Test Hub scene id: " + sceneId);
  return {
    id: id ?? "smart-object/test-hub/" + preset.id,
    type: "smart-object",
    version: 1,
    kind: "test-hub-scene",
    name: preset.label,
    sourceLibrary: "test-hub",
    sourceSceneId: preset.id,
    sourceKind: preset.kind,
    rendererId: "test-hub-scene-frame",
    rendererVersion: 1,
    defaults: {
      paletteId: null,
      paletteOverrides: {},
      parameters: { loopSeconds: 24 },
      grainSeed: 912731,
      passes: defaultPasses(),
    },
  };
}
export function findTestHubSceneSmartObject(project, id) {
  return (project?.smartObjects ?? []).find((item) => item.id === id) ?? null;
}
export function ensureTestHubSceneSmartObject(project, sceneId) {
  const id = "smart-object/test-hub/" + sceneId;
  const existing = findTestHubSceneSmartObject(project, id);
  if (existing) return { project, smartObject: existing };
  const smartObject = createTestHubSceneSmartObject(sceneId);
  return {
    project: {
      ...project,
      smartObjects: [...(project.smartObjects ?? []), smartObject],
    },
    smartObject,
  };
}
export function resolveTestHubSceneSmartObject(project, layer) {
  if (!layer?.smartObjectId) return null;
  const smartObject = findTestHubSceneSmartObject(project, layer.smartObjectId);
  if (!smartObject || smartObject.kind !== "test-hub-scene") return null;
  const defaults = smartObject.defaults ?? {};
  const overrides = layer.instanceOverrides ?? {};
  return {
    smartObject,
    settings: {
      paletteId: Object.hasOwn(overrides, "paletteId")
        ? overrides.paletteId
        : (defaults.paletteId ?? null),
      paletteOverrides: {
        ...(defaults.paletteOverrides ?? {}),
        ...(overrides.paletteOverrides ?? {}),
      },
      parameters: {
        ...(defaults.parameters ?? {}),
        ...(overrides.parameters ?? {}),
      },
      grainSeed: Object.hasOwn(overrides, "grainSeed")
        ? overrides.grainSeed
        : (defaults.grainSeed ?? 912731),
      passes: Object.fromEntries(
        TEST_HUB_SCENE_PASSES.map(({ id }) => [
          id,
          {
            ...(defaults.passes?.[id] ?? {}),
            ...(overrides.passes?.[id] ?? {}),
          },
        ]),
      ),
    },
  };
}
