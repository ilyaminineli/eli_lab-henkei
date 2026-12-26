import { createLayer } from "./create-layer.js";
import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import {
  TEST_HUB_COUNTDOWN_DEFAULTS,
  TEST_HUB_COUNTDOWN_PRESETS,
} from "../../render/presets/test-hub-countdown-presets.js";
import { TEST_HUB_TITLE_SCENES } from "../../render/presets/test-hub-title-scenes.js";
import { TEST_HUB_COUNTDOWN_SCENE_TEMPLATES } from "../../render/presets/test-hub-countdown-scenes.js";

export const TEST_HUB_COMPOSITION_TYPES = Object.freeze({
  logo: Object.freeze({
    rendererId: "test-hub-logo-frame",
    rendererVersion: 1,
    label: "Test Hub Logo",
  }),
  title: Object.freeze({
    rendererId: "test-hub-title-frame",
    rendererVersion: 1,
    label: "Test Hub Title",
  }),
  text: Object.freeze({
    rendererId: "test-hub-text-frame",
    rendererVersion: 1,
    label: "Test Hub Text",
  }),
  countdown: Object.freeze({
    rendererId: "test-hub-countdown-frame",
    rendererVersion: 1,
    label: "Test Hub Countdown",
  }),
});

const DEFAULT_PARAMETERS = Object.freeze({
  logo: Object.freeze({
    mode: "lock",
    palette: "paper",
    speed: 1,
    power: 1,
    transparentBackground: true,
  }),
  title: Object.freeze({
    presetId: TEST_HUB_TITLE_SCENES["new-year-address-2027"].presetId,
    paletteId: TEST_HUB_TITLE_SCENES["new-year-address-2027"].paletteId,
    titleMotion: "signal",
    svgMotion: "lock",
    titleText: TEST_HUB_TITLE_SCENES["new-year-address-2027"].titleText,
    subtitleText: TEST_HUB_TITLE_SCENES["new-year-address-2027"].subtitleText,
    yearText: TEST_HUB_TITLE_SCENES["new-year-address-2027"].yearText,
    dateIso: TEST_HUB_TITLE_SCENES["new-year-address-2027"].dateIso,
    durationSeconds:
      TEST_HUB_TITLE_SCENES["new-year-address-2027"].durationSeconds,
    transparentBackground: true,
  }),
  text: Object.freeze({
    layoutId: "archive",
    paletteId: "paper",
    backdrop: "transparent",
    reveal: "register",
    alignment: "left",
    position: 61,
    scale: 1,
    grain: 0.42,
    frame: "full",
    tracks: {
      kicker: { text: "NEW YEAR / 2027" },
      primary: { text: "Happy New Year, my friends." },
      secondary: { text: "あけましておめでとうございます" },
    },
  }),
  countdown: Object.freeze({ ...TEST_HUB_COUNTDOWN_DEFAULTS }),
});

function positiveInteger(value, label) {
  if (!Number.isInteger(value) || value < 1)
    throw new RangeError(label + " must be a positive integer");
}

export function createCompositionLayer(
  compositionType,
  {
    width = 1920,
    height = 1080,
    fps = 30,
    name,
    x = 0,
    y = 0,
    durationFrames,
    parameters = {},
    effects = [],
  } = {},
) {
  const descriptor = TEST_HUB_COMPOSITION_TYPES[compositionType];
  if (!descriptor)
    throw new RangeError(
      "Unknown Test Hub composition type: " + compositionType,
    );
  positiveInteger(width, "Composition width");
  positiveInteger(height, "Composition height");
  if (!Number.isFinite(fps) || fps <= 0)
    throw new RangeError("Composition FPS must be positive and finite");
  if (!Number.isFinite(x) || !Number.isFinite(y))
    throw new RangeError("Composition position must be finite");
  if (
    !parameters ||
    typeof parameters !== "object" ||
    Array.isArray(parameters)
  ) {
    throw new TypeError("Composition parameters must be an object");
  }
  const mergedParameters = {
    ...DEFAULT_PARAMETERS[compositionType],
    ...parameters,
  };
  if (compositionType === "countdown" && parameters.sceneTemplateId) {
    const template =
      TEST_HUB_COUNTDOWN_SCENE_TEMPLATES[parameters.sceneTemplateId];
    if (!template)
      throw new RangeError(
        "Unknown Test Hub countdown scene template: " +
          parameters.sceneTemplateId,
      );
    Object.assign(mergedParameters, template.parameters, parameters, {
      sceneTemplateId: parameters.sceneTemplateId,
    });
  } else if (compositionType === "countdown" && parameters.presetId) {
    mergedParameters.sceneTemplateId = "custom";
    const preset = TEST_HUB_COUNTDOWN_PRESETS[parameters.presetId];
    if (!preset)
      throw new RangeError(
        "Unknown Test Hub countdown preset: " + parameters.presetId,
      );
    mergedParameters.paletteId = parameters.paletteId ?? preset.palette;
    mergedParameters.format = parameters.format ?? preset.display_format;
    mergedParameters.introSeconds =
      parameters.introSeconds ?? preset.intro_seconds ?? 0;
    mergedParameters.outroSeconds =
      parameters.outroSeconds ?? preset.outro_seconds ?? 0;
  }
  const copiedParameters = structuredClone(mergedParameters);
  const effectStack = normalizeRenderEffectStack(effects);
  const seconds =
    compositionType === "countdown"
      ? copiedParameters.introSeconds +
        copiedParameters.countdownSeconds +
        copiedParameters.holdSeconds +
        copiedParameters.outroSeconds
      : Number(copiedParameters.durationSeconds ?? 8);
  const maximumDuration =
    compositionType === "text"
      ? 120
      : compositionType === "countdown"
        ? 86640
        : 3600;
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > maximumDuration) {
    throw new RangeError("Composition duration exceeds the renderer limit");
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
