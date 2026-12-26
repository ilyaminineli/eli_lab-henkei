import { createLayer } from "./create-layer.js";
import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";
import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import { createTestHubSceneEffectStack } from "../../render/presets/test-hub-scene-effects.js";

const RENDERER_ID = "test-hub-scene-frame";
const RENDERER_VERSION = 1;
const SOURCE_LIBRARY = "test-hub";

function positiveInteger(value, label) {
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(label + " must be a positive integer");
  }
}

export function createScenePlateLayer(
  sceneId,
  {
    width = 1920,
    height = 1080,
    fps = 30,
    name,
    paletteId = null,
    paletteOverrides = {},
    grainSeed = 912731,
    durationFrames,
    parameters = {},
    effects = createTestHubSceneEffectStack(),
  } = {},
) {
  const preset = testHubScenePresets.find((scene) => scene.id === sceneId);
  if (!preset) throw new RangeError("Unknown Test Hub scene id: " + sceneId);
  positiveInteger(width, "Scene plate width");
  positiveInteger(height, "Scene plate height");
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new RangeError("Scene plate FPS must be positive and finite");
  }

  if (!Number.isInteger(grainSeed) || grainSeed < 0 || grainSeed > 0xffffffff) {
    throw new RangeError(
      "Scene plate grainSeed must be an unsigned 32-bit integer",
    );
  }
  if (paletteId !== null && !Object.hasOwn(testHubPalettes, paletteId)) {
    throw new RangeError("Unknown Test Hub palette id: " + paletteId);
  }
  if (
    !paletteOverrides ||
    typeof paletteOverrides !== "object" ||
    Array.isArray(paletteOverrides)
  ) {
    throw new TypeError("Scene plate paletteOverrides must be an object");
  }
  if (
    !parameters ||
    typeof parameters !== "object" ||
    Array.isArray(parameters)
  ) {
    throw new TypeError("Scene plate parameters must be an object");
  }
  const copiedParameters = structuredClone(parameters);
  const effectStack = normalizeRenderEffectStack(effects);
  const loopSeconds = copiedParameters.loopSeconds ?? 24;
  if (!Number.isFinite(loopSeconds) || loopSeconds <= 0) {
    throw new RangeError("Scene plate loopSeconds must be positive and finite");
  }
  const frames = durationFrames ?? Math.round(loopSeconds * fps);
  positiveInteger(frames, "Scene plate durationFrames");
  return {
    ...createLayer("scene-plate", {
      name: name ?? preset.label,
    }),
    x: 0,
    y: 0,
    rotation: 0,
    assetId: null,
    width,
    height,
    scenePlateVersion: 1,
    sourceLibrary: SOURCE_LIBRARY,
    sourceSceneId: preset.id,
    sourceKind: preset.kind,
    rendererId: RENDERER_ID,
    rendererVersion: RENDERER_VERSION,
    parameters: { ...copiedParameters, loopSeconds },
    effects: effectStack,
    paletteId,
    paletteOverrides: structuredClone(paletteOverrides),
    grainSeed,
    durationFrames: frames,
    timebase: {
      fps,
      startFrame: 0,
    },
  };
}
