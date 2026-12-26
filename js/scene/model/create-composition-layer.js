import { createLayer } from "./create-layer.js";
import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import { TEST_HUB_COUNTDOWN_DEFAULTS } from "../../render/composition/test-hub-countdown-frame.js";

export const TEST_HUB_COMPOSITION_TYPES = Object.freeze({
  logo: Object.freeze({ rendererId: "test-hub-logo-frame", rendererVersion: 1, label: "Test Hub Logo" }),
  title: Object.freeze({ rendererId: "test-hub-title-frame", rendererVersion: 1, label: "Test Hub Title" }),
  text: Object.freeze({ rendererId: "test-hub-text-frame", rendererVersion: 1, label: "Test Hub Text" }),
  countdown: Object.freeze({ rendererId: "test-hub-countdown-frame", rendererVersion: 1, label: "Test Hub Countdown" }),
});

const DEFAULT_PARAMETERS = Object.freeze({
  logo: Object.freeze({
    mode: "lock", palette: "paper", speed: 1, power: 1, transparentBackground: true,
  }),
  title: Object.freeze({
    presetId: "broadcast-slate", paletteId: "signal", titleMotion: "signal",
    svgMotion: "lock", titleText: "", subtitleText: "", yearText: "", dateIso: "",
    transparentBackground: true,
  }),
  text: Object.freeze({
    layoutId: "archive", paletteId: "paper", backdrop: "transparent", reveal: "register",
    alignment: "left", position: 61, scale: 1, grain: 0.42, frame: "full",
    tracks: {
      kicker: { text: "NEW YEAR / 2027" },
      primary: { text: "Happy New Year, my friends." },
      secondary: { text: "あけましておめでとうございます" },
    },
  }),
  countdown: Object.freeze({ ...TEST_HUB_COUNTDOWN_DEFAULTS }),
});

function positiveInteger(value, label) {
  if (!Number.isInteger(value) || value < 1) throw new RangeError(label + " must be a positive integer");
}

export function createCompositionLayer(compositionType, {
  width = 1920,
  height = 1080,
  fps = 30,
  name,
  x = 0,
  y = 0,
  durationFrames,
  parameters = {},
  effects = [],
} = {}) {
  const descriptor = TEST_HUB_COMPOSITION_TYPES[compositionType];
  if (!descriptor) throw new RangeError("Unknown Test Hub composition type: " + compositionType);
  positiveInteger(width, "Composition width");
  positiveInteger(height, "Composition height");
  if (!Number.isFinite(fps) || fps <= 0) throw new RangeError("Composition FPS must be positive and finite");
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new RangeError("Composition position must be finite");
  if (!parameters || typeof parameters !== "object" || Array.isArray(parameters)) {
    throw new TypeError("Composition parameters must be an object");
  }
  const copiedParameters = structuredClone({
    ...DEFAULT_PARAMETERS[compositionType],
    ...parameters,
  });
  const effectStack = normalizeRenderEffectStack(effects);
  const seconds = Number(copiedParameters.durationSeconds ?? 8);
  const maximumDuration = compositionType === "text" ? 120 : 3600;
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > maximumDuration) {
    throw new RangeError("Composition durationSeconds must be positive and no greater than 3600");
  }
  const frames = durationFrames ?? Math.max(1, Math.round(seconds * fps));
  positiveInteger(frames, "Composition durationFrames");
  return {
    ...createLayer("composition", {
      name: name ?? descriptor.label,
    }),
    x,
    y,
    rotation: 0,
    width,
    height,
    compositionVersion: 1,
    sourceLibrary: "test-hub",
    compositionType,
    rendererId: descriptor.rendererId,
    rendererVersion: descriptor.rendererVersion,
    parameters: copiedParameters,
    effects: effectStack,
    durationFrames: frames,
    timebase: { fps, startFrame: 0 },
  };
}
