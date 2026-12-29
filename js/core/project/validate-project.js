import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import {
  TEST_HUB_COUNTDOWN_FORMATS,
  TEST_HUB_COUNTDOWN_PRESETS,
} from "../../render/presets/test-hub-countdown-presets.js";
import { TEST_HUB_COUNTDOWN_PALETTES } from "../../render/palettes/test-hub-countdown-palettes.js";
import { TEST_HUB_COUNTDOWN_SCENE_TEMPLATES } from "../../render/presets/test-hub-countdown-scenes.js";
import { validateOutputProfile } from "../../output/model/output-profile.js";
import { testHubScenePresets } from "../../scene/scenes/test-hub-scene-presets.js";
import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import { validatePreset } from "../../scene/presets/validate-preset.js";
import { validatePresetParameters } from "../../scene/presets/validate-preset-parameters.js";
import { createCompositionLayer } from "../../scene/model/create-composition-layer.js";
import { resolveCompositionSmartObject } from "../../scene/model/create-composition-smart-object.js";
import { validateSvgComposerVectorSmartObject } from "../../scene/model/create-svg-composer-vector-smart-object.js";
import { validateImageSequenceManifest } from "../assets/create-image-sequence-manifest.js";
import { validateMediaMetadata } from "../assets/media-importers.js";
import { validateMediaTrack } from "../media/create-media-clip.js";
import {
  ANIMATABLE_LAYER_PROPERTIES,
  KEYFRAME_INTERPOLATIONS,
} from "../timeline/evaluate-animation-tracks.js";
import { resolveHENKEIProjectFrameRate } from "../media/rational-time-conversion.js";

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isJsonCompatible(value, seen = new Set()) {
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object" || seen.has(value)) return false;
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return false;
  seen.add(value);
  const valid = Array.isArray(value)
    ? value.every((item) => isJsonCompatible(item, seen))
    : Object.values(value).every((item) => isJsonCompatible(item, seen));
  seen.delete(value);
  return valid;
}

const SCENE_PASS_IDS = ["background", "architecture", "atmosphere", "finish"];
const SMART_OBJECT_BLEND_MODES = new Set([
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
function validateSmartObject(object) {
  if (
    !isRecord(object) ||
    object.type !== "smart-object" ||
    object.version !== 1
  )
    throw new Error("Smart object requires type smart-object and version 1.");
  if (
    typeof object.id !== "string" ||
    !object.id.trim() ||
    typeof object.name !== "string" ||
    !object.name.trim()
  )
    throw new Error("Smart object id and name are required.");
  if (
    object.kind === "vector-preset" &&
    object.sourceLibrary === "henkei-presets"
  ) {
    if (
      typeof object.sourcePresetId !== "string" ||
      !object.sourcePresetId.trim() ||
      object.rendererId !== "henkei-vector-preset" ||
      object.rendererVersion !== 1 ||
      !isRecord(object.defaults) ||
      object.defaults.id !== object.sourcePresetId
    )
      throw new Error("Vector preset smart-object source identity is invalid.");
    try {
      validatePreset(object.defaults);
      validatePresetParameters(object.defaults, object.defaults.defaults);
    } catch (error) {
      throw new Error(
        "Vector preset smart-object definition is invalid: " + error.message,
      );
    }
    if (
      !isRecord(object.defaults.defaults) ||
      !isRecord(object.defaults.parameters) ||
      !isRecord(object.defaults.palette) ||
      !isJsonCompatible(object.defaults)
    )
      throw new Error(
        "Vector preset smart-object defaults must be complete JSON data.",
      );
    for (const [role, color] of Object.entries(object.defaults.palette)) {
      if (typeof color !== "string" || !color.trim())
        throw new Error(
          "Vector preset smart-object palette role is invalid: " + role,
        );
    }
    return;
  }
  if (
    object.kind === "svg-composer-vector" &&
    object.sourceLibrary === "svg-composer"
  ) {
    validateSvgComposerVectorSmartObject(object);
    return;
  }
  if (
    object.kind === "composition-preset" &&
    object.sourceLibrary === "test-hub"
  ) {
    const descriptor = COMPOSITION_RENDERERS[object.compositionType];
    if (
      !descriptor ||
      object.rendererId !== "test-hub-composition-source" ||
      object.rendererVersion !== 1 ||
      !isRecord(object.defaults) ||
      object.defaults.rendererId !== descriptor[0] ||
      object.defaults.rendererVersion !== descriptor[1] ||
      !isRecord(object.defaults.parameters) ||
      !Array.isArray(object.defaults.effects) ||
      !isJsonCompatible(object.defaults)
    )
      throw new Error(
        "Composition preset smart-object source identity or defaults are invalid.",
      );
    try {
      const generated = createCompositionLayer(object.compositionType, {
        fps: 30,
        parameters: object.defaults.parameters,
        effects: object.defaults.effects,
      });
      validateCompositionLayer(generated);
    } catch (error) {
      throw new Error(
        "Composition preset smart-object definition is invalid: " +
          error.message,
      );
    }
    return;
  }
  if (object.kind !== "test-hub-scene" || object.sourceLibrary !== "test-hub")
    throw new Error("Unsupported smart-object kind or source library.");
  const preset = testHubScenePresets.find(
    (item) => item.id === object.sourceSceneId,
  );
  if (
    !preset ||
    preset.kind !== object.sourceKind ||
    object.rendererId !== "test-hub-scene-frame" ||
    object.rendererVersion !== 1
  )
    throw new Error("Smart-object source identity is invalid.");
  const defaults = object.defaults;
  if (
    !isRecord(defaults) ||
    !isRecord(defaults.paletteOverrides) ||
    !isRecord(defaults.parameters) ||
    !isRecord(defaults.passes)
  )
    throw new Error("Smart-object defaults are incomplete.");
  if (
    defaults.paletteId !== null &&
    (typeof defaults.paletteId !== "string" ||
      !Object.hasOwn(testHubPalettes, defaults.paletteId))
  )
    throw new Error("Smart-object paletteId is unsupported.");
  if (
    defaults.parameters.loopSeconds != null &&
    (!Number.isFinite(defaults.parameters.loopSeconds) ||
      defaults.parameters.loopSeconds <= 0)
  )
    throw new Error("Smart-object loopSeconds must be positive and finite.");
  if (
    !Number.isInteger(defaults.grainSeed) ||
    defaults.grainSeed < 0 ||
    defaults.grainSeed > 0xffffffff
  )
    throw new Error(
      "Smart-object grainSeed must be an unsigned 32-bit integer.",
    );
  for (const passId of SCENE_PASS_IDS) {
    const pass = defaults.passes[passId];
    if (
      !isRecord(pass) ||
      typeof pass.visible !== "boolean" ||
      !Number.isFinite(pass.opacity) ||
      pass.opacity < 0 ||
      pass.opacity > 1 ||
      !SMART_OBJECT_BLEND_MODES.has(pass.blendMode)
    )
      throw new Error("Smart-object pass settings are invalid: " + passId);
  }
  if (!isJsonCompatible(defaults))
    throw new Error("Smart-object defaults must be JSON-compatible.");
}
const COMPOSITION_RENDERERS = Object.freeze({
  logo: ["test-hub-logo-frame", 1],
  title: ["test-hub-title-frame", 1],
  text: ["test-hub-text-frame", 1],
  countdown: ["test-hub-countdown-frame", 1],
});

function validateCompositionLayer(layer) {
  if (layer.compositionVersion !== 1)
    throw new Error("Composition requires compositionVersion 1.");
  if (layer.sourceLibrary !== "test-hub")
    throw new Error("Composition sourceLibrary must be test-hub.");
  const expected = COMPOSITION_RENDERERS[layer.compositionType];
  if (!expected) throw new Error("Composition compositionType is unsupported.");
  if (
    layer.rendererId !== expected[0] ||
    layer.rendererVersion !== expected[1]
  ) {
    throw new Error("Composition renderer identity or version is unsupported.");
  }
  if (!isRecord(layer.parameters) || !isJsonCompatible(layer.parameters)) {
    throw new Error("Composition parameters must be JSON-compatible data.");
  }
  if (layer.effects != null) {
    try {
      normalizeRenderEffectStack(layer.effects);
    } catch (error) {
      throw new Error("Composition effects are invalid: " + error.message);
    }
  }
  if (!Number.isInteger(layer.durationFrames) || layer.durationFrames < 1) {
    throw new Error("Composition durationFrames must be a positive integer.");
  }
  if (
    !isRecord(layer.timebase) ||
    !Number.isFinite(layer.timebase.fps) ||
    layer.timebase.fps <= 0 ||
    !Number.isInteger(layer.timebase.startFrame) ||
    layer.timebase.startFrame < 0
  ) {
    throw new Error(
      "Composition timebase requires positive FPS and a non-negative startFrame.",
    );
  }
  for (const key of ["x", "y", "width", "height"]) {
    if (!Number.isFinite(layer[key]))
      throw new Error("Composition " + key + " must be finite.");
  }
  if (layer.width <= 0 || layer.height <= 0)
    throw new Error("Composition dimensions must be positive.");
  if (
    !Number.isFinite(layer.opacity) ||
    layer.opacity < 0 ||
    layer.opacity > 1
  ) {
    throw new Error("Composition opacity must be between 0 and 1.");
  }
  if (layer.rotation != null && !Number.isFinite(layer.rotation)) {
    throw new Error("Composition rotation must be finite.");
  }
  const maximumDuration = layer.compositionType === "text" ? 120 : 3600;
  if (
    layer.parameters.durationSeconds != null &&
    (!Number.isFinite(layer.parameters.durationSeconds) ||
      layer.parameters.durationSeconds <= 0 ||
      layer.parameters.durationSeconds > maximumDuration)
  ) {
    throw new Error("Composition durationSeconds must be positive and finite.");
  }
  if (
    layer.parameters.artworkAssetId != null &&
    (typeof layer.parameters.artworkAssetId !== "string" ||
      !layer.parameters.artworkAssetId.trim())
  ) {
    throw new Error(
      "Composition artworkAssetId must be a non-empty string when provided.",
    );
  }
  if (layer.compositionType === "countdown") {
    const p = layer.parameters;
    if (!Object.hasOwn(TEST_HUB_COUNTDOWN_PRESETS, p.presetId))
      throw new Error("Countdown presetId is unsupported.");
    if (!Object.hasOwn(TEST_HUB_COUNTDOWN_SCENE_TEMPLATES, p.sceneTemplateId))
      throw new Error("Countdown sceneTemplateId is unsupported.");
    if (!Object.hasOwn(TEST_HUB_COUNTDOWN_PALETTES, p.paletteId))
      throw new Error("Countdown paletteId is unsupported.");
    if (!TEST_HUB_COUNTDOWN_FORMATS.includes(p.format))
      throw new Error("Countdown format is unsupported.");
    if (
      !Number.isSafeInteger(p.targetEpochMs) ||
      p.targetEpochMs <= 0 ||
      p.targetEpochMs > 8640000000000000
    ) {
      throw new Error(
        "Countdown targetEpochMs must be a valid positive timestamp.",
      );
    }
    if (typeof p.timeZone !== "string" || !p.timeZone.trim())
      throw new Error("Countdown timeZone is required.");
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: p.timeZone }).format(
        new Date(p.targetEpochMs),
      );
    } catch {
      throw new Error("Countdown timeZone must be a supported IANA timezone.");
    }
    if (
      !Number.isInteger(p.countdownSeconds) ||
      p.countdownSeconds < 1 ||
      p.countdownSeconds > 86400
    ) {
      throw new Error("Countdown countdownSeconds must be from 1 to 86400.");
    }
    if (
      !Number.isInteger(p.holdSeconds) ||
      p.holdSeconds < 1 ||
      p.holdSeconds > 120
    ) {
      throw new Error("Countdown holdSeconds must be from 1 to 120.");
    }
    for (const key of ["introSeconds", "outroSeconds"]) {
      if (!Number.isInteger(p[key]) || p[key] < 0 || p[key] > 60) {
        throw new Error("Countdown " + key + " must be from 0 to 60.");
      }
    }
    if (typeof p.label !== "string" || p.label.length > 48)
      throw new Error("Countdown label must be at most 48 characters.");
    if (typeof p.showTarget !== "boolean")
      throw new Error("Countdown showTarget must be boolean.");
  }
}

function validateGroupLayer(layer) {
  if (layer.groupVersion !== 1)
    throw new Error("Group layer requires groupVersion 1.");
  if (typeof layer.name !== "string" || !layer.name.trim())
    throw new Error("Group name must be a non-empty string.");
  for (const key of ["x", "y", "width", "height", "rotation"]) {
    if (!Number.isFinite(layer[key]))
      throw new Error("Group " + key + " must be finite.");
  }
  if (layer.width <= 0 || layer.height <= 0)
    throw new Error("Group dimensions must be positive.");
  if (!Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 1)
    throw new Error("Group opacity must be between 0 and 1.");
  if (typeof layer.visible !== "boolean" || typeof layer.locked !== "boolean")
    throw new Error("Group visibility and lock state must be boolean.");
  if (!SMART_OBJECT_BLEND_MODES.has(layer.blendMode))
    throw new Error("Group blendMode is unsupported.");
  if (!["isolated", "pass-through"].includes(layer.isolation))
    throw new Error("Group isolation must be isolated or pass-through.");
  if (!Array.isArray(layer.children))
    throw new Error("Group children must be an ordered array.");
  const validateShape = (shape, label) => {
    if (!isRecord(shape) || !["rect", "ellipse", "path"].includes(shape.type))
      throw new Error(label + " shape type is unsupported.");
    if (shape.type === "path") {
      if (typeof shape.d !== "string" || !shape.d.trim())
        throw new Error(label + " path requires non-empty path data.");
    } else {
      for (const key of ["x", "y", "width", "height"]) {
        if (!Number.isFinite(shape[key]))
          throw new Error(label + " " + key + " must be finite.");
      }
      if (shape.width <= 0 || shape.height <= 0)
        throw new Error(label + " dimensions must be positive.");
      if (shape.rx != null && (!Number.isFinite(shape.rx) || shape.rx < 0))
        throw new Error(label + " rx must be non-negative and finite.");
    }
    if (
      shape.fill != null &&
      (typeof shape.fill !== "string" || !shape.fill.trim())
    )
      throw new Error(label + " fill must be a non-empty color string.");
    if (
      shape.opacity != null &&
      (!Number.isFinite(shape.opacity) ||
        shape.opacity < 0 ||
        shape.opacity > 1)
    )
      throw new Error(label + " opacity must be between 0 and 1.");
  };
  if (layer.clip != null) {
    if (!isRecord(layer.clip) || layer.clip.version !== 1)
      throw new Error("Group clip descriptor must use version 1.");
    validateShape(layer.clip.shape, "Group clip");
  }
  if (layer.mask != null) {
    if (
      !isRecord(layer.mask) ||
      layer.mask.version !== 1 ||
      !["alpha", "luminance"].includes(layer.mask.mode)
    )
      throw new Error(
        "Group mask descriptor must use version 1 and alpha/luminance mode.",
      );
    validateShape(layer.mask.shape, "Group mask");
  }
  if (layer.effects != null) {
    let effects;
    try {
      effects = normalizeRenderEffectStack(layer.effects);
    } catch (error) {
      throw new Error("Group effect stack is invalid: " + error.message);
    }
    for (const effect of effects) {
      const p = effect.parameters;
      if (effect.type === "blur") {
        if (!Number.isFinite(p.radius) || p.radius < 0 || p.radius > 128)
          throw new Error("Group blur radius must be between 0 and 128.");
      } else if (effect.type === "drop-shadow") {
        if (
          !Number.isFinite(p.dx) ||
          !Number.isFinite(p.dy) ||
          !Number.isFinite(p.radius) ||
          p.radius < 0 ||
          p.radius > 128 ||
          typeof p.color !== "string" ||
          !p.color.trim() ||
          !Number.isFinite(p.opacity) ||
          p.opacity < 0 ||
          p.opacity > 1
        )
          throw new Error("Group drop-shadow parameters are invalid.");
      } else throw new Error("Unsupported group effect type: " + effect.type);
    }
  }
  if (layer.masterLayer !== undefined && layer.masterLayer !== null) {
    const master = layer.masterLayer;
    if (
      !isRecord(master) ||
      master.version !== 1 ||
      master.role !== "scene-master" ||
      !isRecord(master.variation) ||
      master.variation.version !== 1 ||
      !Number.isInteger(master.variation.seed) ||
      master.variation.seed < 0 ||
      master.variation.seed > 0xffffffff ||
      !Array.isArray(master.variation.slots)
    ) {
      throw new Error(
        "Master Layer descriptor must use the version 1 scene-master contract.",
      );
    }
    const slotIds = new Set();
    for (const slot of master.variation.slots) {
      if (
        !isRecord(slot) ||
        typeof slot.id !== "string" ||
        !slot.id.trim() ||
        slotIds.has(slot.id) ||
        typeof slot.generator !== "string" ||
        !slot.generator.trim() ||
        typeof slot.targetLayerId !== "string" ||
        !slot.targetLayerId.trim() ||
        typeof slot.label !== "string" ||
        typeof slot.enabled !== "boolean" ||
        typeof slot.locked !== "boolean"
      ) {
        throw new Error(
          "Master Layer variation slots require unique IDs and valid typed targets.",
        );
      }
      slotIds.add(slot.id);
    }
  }
  if (!isJsonCompatible(layer))
    throw new Error("Group data must be JSON-compatible.");
}

function validateLayerHierarchy(layers, layerIds, leafLayers, depth = 0) {
  if (!Array.isArray(layers))
    throw new Error("Layer hierarchy children must be arrays.");
  if (depth > 32)
    throw new Error("Layer group nesting exceeds the maximum depth of 32.");
  for (const layer of layers) {
    if (!isRecord(layer))
      throw new Error("Layer hierarchy entries must be objects.");
    if (typeof layer.id !== "string" || !layer.id.trim())
      throw new Error("Every layer requires a non-empty stable ID.");
    if (layerIds.has(layer.id))
      throw new Error("Layer IDs must be unique within a scene: " + layer.id);
    layerIds.add(layer.id);
    if (layer.type === "group") {
      validateGroupLayer(layer);
      validateLayerHierarchy(layer.children, layerIds, leafLayers, depth + 1);
    } else {
      leafLayers.push(layer);
    }
  }
}

function validateScenePlateLayer(layer) {
  if (layer.scenePlateVersion !== 1) {
    throw new Error("Scene plate requires scenePlateVersion 1.");
  }
  for (const key of [
    "sourceLibrary",
    "sourceSceneId",
    "sourceKind",
    "rendererId",
  ]) {
    if (typeof layer[key] !== "string" || !layer[key].trim()) {
      throw new Error("Scene plate " + key + " must be a non-empty string.");
    }
  }
  if (!Number.isInteger(layer.rendererVersion) || layer.rendererVersion < 1) {
    throw new Error("Scene plate rendererVersion must be a positive integer.");
  }
  if (!isRecord(layer.parameters) || !isRecord(layer.paletteOverrides)) {
    throw new Error(
      "Scene plate parameters and paletteOverrides must be objects.",
    );
  }
  if (layer.effects != null) {
    try {
      normalizeRenderEffectStack(layer.effects);
    } catch (error) {
      throw new Error("Scene plate effects are invalid: " + error.message);
    }
  }
  if (
    layer.parameters.loopSeconds != null &&
    (!Number.isFinite(layer.parameters.loopSeconds) ||
      layer.parameters.loopSeconds <= 0)
  ) {
    throw new Error("Scene plate loopSeconds must be positive and finite.");
  }
  if (
    layer.paletteId !== null &&
    (typeof layer.paletteId !== "string" || !layer.paletteId.trim())
  ) {
    throw new Error(
      "Scene plate paletteId must be null or a non-empty string.",
    );
  }
  if (
    !Number.isInteger(layer.grainSeed) ||
    layer.grainSeed < 0 ||
    layer.grainSeed > 0xffffffff
  ) {
    throw new Error(
      "Scene plate grainSeed must be an unsigned 32-bit integer.",
    );
  }
  if (!Number.isInteger(layer.durationFrames) || layer.durationFrames < 1) {
    throw new Error("Scene plate durationFrames must be a positive integer.");
  }
  if (
    !isRecord(layer.timebase) ||
    !Number.isFinite(layer.timebase.fps) ||
    layer.timebase.fps <= 0 ||
    !Number.isInteger(layer.timebase.startFrame) ||
    layer.timebase.startFrame < 0
  ) {
    throw new Error(
      "Scene plate timebase requires positive FPS and a non-negative startFrame.",
    );
  }
  for (const key of ["x", "y", "width", "height"]) {
    if (!Number.isFinite(layer[key])) {
      throw new Error("Scene plate " + key + " must be finite.");
    }
  }
  if (layer.width <= 0 || layer.height <= 0) {
    throw new Error("Scene plate dimensions must be positive.");
  }
  if (
    !Number.isFinite(layer.opacity) ||
    layer.opacity < 0 ||
    layer.opacity > 1
  ) {
    throw new Error("Scene plate opacity must be between 0 and 1.");
  }
}

export function validateProject(project) {
  if (!project || typeof project !== "object" || Array.isArray(project))
    throw new TypeError("Project must be an object.");
  if (project.schemaVersion !== 2)
    throw new Error(
      "Unsupported project schema version: " +
        (project.schemaVersion ?? "missing") +
        ".",
    );
  if (typeof project.id !== "string" || !project.id.trim())
    throw new Error("Project id must be a non-empty string.");
  if (typeof project.name !== "string" || !project.name.trim())
    throw new Error("Project name must be a non-empty string.");
  if (!Array.isArray(project.assets) || !Array.isArray(project.scenes))
    throw new Error("Project assets and scenes must be arrays.");
  if (
    !isRecord(project.settings) ||
    !Number.isFinite(project.settings.fps) ||
    project.settings.fps <= 0
  )
    throw new Error("Project settings require a positive numeric FPS.");
  const projectFrameRate = resolveHENKEIProjectFrameRate(project.settings);
  if (
    project.settings.frameRate != null &&
    project.settings.fps !==
      projectFrameRate.numerator / projectFrameRate.denominator
  )
    throw new Error(
      "Project settings fps must match its exact rational frameRate.",
    );
  const sourceIds = new Set();
  for (const asset of project.assets) {
    if (!isRecord(asset) || typeof asset.id !== "string" || !asset.id.trim())
      throw new Error("Every project asset requires a stable ID.");
    if (asset.source != null) {
      const source = asset.source;
      if (
        !isRecord(source) ||
        typeof source.id !== "string" ||
        !source.id.trim() ||
        !["embedded", "external", "generated"].includes(source.kind) ||
        !["available", "missing", "unresolved"].includes(source.availability) ||
        !isRecord(source.locator) ||
        typeof source.locator.type !== "string" ||
        !isRecord(source.provenance ?? {})
      )
        throw new Error(
          "Asset source lifecycle metadata is invalid: " + asset.id,
        );
      if (sourceIds.has(source.id))
        throw new Error("Asset source IDs must be unique: " + source.id);
      sourceIds.add(source.id);
      if (
        source.size != null &&
        (!Number.isSafeInteger(source.size) || source.size < 0)
      )
        throw new Error(
          "Asset source size must be a non-negative safe integer.",
        );
      if (
        source.checksum != null &&
        (typeof source.checksum !== "string" ||
          !/^[a-f0-9]{64}$/i.test(source.checksum))
      )
        throw new Error("Asset source checksum must be a SHA-256 hex digest.");
      if (
        source.timebase != null &&
        (!isRecord(source.timebase) ||
          !isRecord(source.timebase.frameRate) ||
          !Number.isSafeInteger(source.timebase.frameRate.numerator) ||
          !Number.isSafeInteger(source.timebase.frameRate.denominator) ||
          source.timebase.frameRate.numerator <= 0 ||
          source.timebase.frameRate.denominator <= 0)
      )
        throw new Error(
          "Asset source timebase must use a positive rational frame rate.",
        );
      if (source.imageSequence != null) {
        try {
          validateImageSequenceManifest(source.imageSequence);
        } catch (error) {
          throw new Error(
            "Asset image sequence manifest is invalid: " + error.message,
          );
        }
        if (source.locator.type !== "image-sequence")
          throw new Error(
            "Image sequence source requires an image-sequence locator.",
          );
      } else if (source.locator.type === "image-sequence") {
        throw new Error("Image sequence locator requires a manifest.");
      }
    }
    if (asset.mediaMetadata != null) {
      try {
        validateMediaMetadata(asset.mediaMetadata, asset.kind);
      } catch (error) {
        throw new Error(
          "Asset media metadata is invalid: " +
            asset.id +
            " / " +
            error.message,
        );
      }
    }
    if (asset.intrinsic == null) continue;
    const dimensions = asset.intrinsic;
    if (
      !isRecord(dimensions) ||
      !Number.isFinite(dimensions.width) ||
      dimensions.width <= 0 ||
      !Number.isFinite(dimensions.height) ||
      dimensions.height <= 0
    )
      throw new Error(
        "Asset intrinsic dimensions must be positive and finite.",
      );
    if (
      dimensions.viewBox != null &&
      (!Array.isArray(dimensions.viewBox) ||
        dimensions.viewBox.length !== 4 ||
        !dimensions.viewBox.every(Number.isFinite) ||
        dimensions.viewBox[2] <= 0 ||
        dimensions.viewBox[3] <= 0)
    )
      throw new Error(
        "Asset intrinsic viewBox must contain four finite values and positive dimensions.",
      );
  }
  if (project.outputProfiles != null && !Array.isArray(project.outputProfiles))
    throw new Error("Project outputProfiles must be an array.");
  if (project.smartObjects != null && !Array.isArray(project.smartObjects))
    throw new Error("Project smartObjects must be an array.");
  const smartObjectIds = new Set();
  for (const object of project.smartObjects ?? []) {
    validateSmartObject(object);
    if (smartObjectIds.has(object.id))
      throw new Error("Smart object IDs must be unique: " + object.id);
    smartObjectIds.add(object.id);
  }
  if (!project.timeline || !Array.isArray(project.timeline.tracks))
    throw new Error("Project timeline.tracks must be an array.");
  if (
    !Number.isSafeInteger(project.timeline.durationFrames) ||
    project.timeline.durationFrames < 1
  )
    throw new Error(
      "Project timeline.durationFrames must be a positive safe integer.",
    );
  const mediaTrackIds = new Set();
  const mediaClipIds = new Set();
  for (const track of project.timeline.tracks) {
    if (track?.type === "media-track") {
      try {
        if (!isJsonCompatible(track))
          throw new TypeError("Media track must contain JSON-compatible data.");
        validateMediaTrack(track, {
          assets: project.assets,
          timelineDurationFrames: project.timeline.durationFrames,
          projectFrameRate,
          trackIds: mediaTrackIds,
          clipIds: mediaClipIds,
        });
      } catch (error) {
        throw new Error(
          "Project timeline media track is invalid: " + error.message,
        );
      }
    }
  }
  if (
    project.timeline.animationTracks != null &&
    !Array.isArray(project.timeline.animationTracks)
  )
    throw new Error("Project timeline.animationTracks must be an array.");
  if (project.timeline.workRange != null) {
    const range = project.timeline.workRange;
    if (
      !isRecord(range) ||
      !Number.isSafeInteger(range.startFrame) ||
      !Number.isSafeInteger(range.endFrameExclusive) ||
      range.startFrame < 0 ||
      range.endFrameExclusive <= range.startFrame ||
      range.endFrameExclusive > project.timeline.durationFrames
    )
      throw new Error(
        "Project timeline.workRange must be a valid half-open interval inside durationFrames.",
      );
  }
  const profileIds = new Set();
  for (const profile of project.outputProfiles ?? []) {
    validateOutputProfile(profile, project);
    if (profileIds.has(profile.id))
      throw new Error("Output profile IDs must be unique.");
    profileIds.add(profile.id);
  }
  for (const scene of project.scenes) {
    if (!Array.isArray(scene?.layers)) continue;
    const layerIds = new Set();
    const leafLayers = [];
    validateLayerHierarchy(scene.layers, layerIds, leafLayers);
    for (const layer of leafLayers) {
      if (layer?.type === "scene-plate") {
        validateScenePlateLayer(layer);
        if (
          layer.smartObjectId != null &&
          !smartObjectIds.has(layer.smartObjectId)
        )
          throw new Error(
            "Scene plate references a missing smart object: " +
              layer.smartObjectId,
          );
        if (
          layer.instanceOverrides != null &&
          (!isRecord(layer.instanceOverrides) ||
            !isJsonCompatible(layer.instanceOverrides))
        )
          throw new Error(
            "Scene plate instanceOverrides must be a JSON-compatible object.",
          );
      }
      if (layer?.type === "composition") {
        validateCompositionLayer(layer);
        if (layer.smartObjectId != null) {
          const source = (project.smartObjects ?? []).find(
            (item) => item.id === layer.smartObjectId,
          );
          if (
            !source ||
            source.kind !== "composition-preset" ||
            source.compositionType !== layer.compositionType
          )
            throw new Error(
              "Composition layer references an incompatible smart object: " +
                layer.smartObjectId,
            );
          if (
            layer.instanceOverrides != null &&
            (!isRecord(layer.instanceOverrides) ||
              !isJsonCompatible(layer.instanceOverrides))
          )
            throw new Error(
              "Composition instanceOverrides must be a JSON-compatible object.",
            );
          const resolved = resolveCompositionSmartObject(project, layer);
          if (!resolved)
            throw new Error(
              "Composition layer source could not be resolved: " +
                layer.smartObjectId,
            );
          validateCompositionLayer(resolved.layer);
        }
      }
      if (layer?.type === "vector" && layer.smartObjectId != null) {
        const source = (project.smartObjects ?? []).find(
          (item) => item.id === layer.smartObjectId,
        );
        const compatiblePreset =
          source?.kind === "vector-preset" &&
          source.sourcePresetId === layer.presetId;
        const compatibleSvgComposer =
          source?.kind === "svg-composer-vector" &&
          source.sourceLibrary === "svg-composer" &&
          source.sourcePresetId === layer.presetId;
        if (!compatiblePreset && !compatibleSvgComposer)
          throw new Error(
            "Vector layer references an incompatible smart object: " +
              layer.smartObjectId,
          );
        if (
          layer.instanceOverrides != null &&
          (!isRecord(layer.instanceOverrides) ||
            !isJsonCompatible(layer.instanceOverrides))
        )
          throw new Error(
            "Vector preset instanceOverrides must be a JSON-compatible object.",
          );
      }
    }
  }
  const sceneLayerMaps = new Map();
  for (const scene of project.scenes) {
    if (!Array.isArray(scene?.layers)) continue;
    const collect = (layers, map) => {
      for (const layer of layers) {
        map.set(layer.id, layer);
        if (layer.type === "group" && Array.isArray(layer.children))
          collect(layer.children, map);
      }
    };
    const map = new Map();
    collect(scene.layers, map);
    sceneLayerMaps.set(scene.id, map);
  }
  const animationTrackIds = new Set();
  const animationTargets = new Set();
  const animationKeyframeIds = new Set();
  for (const track of project.timeline.animationTracks ?? []) {
    if (
      !isRecord(track) ||
      track.version !== 1 ||
      typeof track.id !== "string" ||
      !track.id.trim() ||
      typeof track.sceneId !== "string" ||
      !track.sceneId.trim() ||
      typeof track.layerId !== "string" ||
      !track.layerId.trim() ||
      !ANIMATABLE_LAYER_PROPERTIES.includes(track.property) ||
      !Array.isArray(track.keyframes) ||
      track.keyframes.length < 1 ||
      !isJsonCompatible(track)
    )
      throw new Error(
        "Project animation track must use the version 1 object-property contract.",
      );
    if (animationTrackIds.has(track.id))
      throw new Error("Animation track IDs must be unique: " + track.id);
    animationTrackIds.add(track.id);
    const identity = [track.sceneId, track.layerId, track.property].join(
      "\u0000",
    );
    if (animationTargets.has(identity))
      throw new Error(
        "Only one animation track is allowed per scene/layer/property target.",
      );
    animationTargets.add(identity);
    const layer = sceneLayerMaps.get(track.sceneId)?.get(track.layerId);
    if (!layer)
      throw new Error(
        "Animation track target layer was not found in its scene: " +
          track.layerId,
      );
    const baseValue =
      layer[track.property] ??
      (track.property === "rotation"
        ? 0
        : track.property === "opacity"
          ? 1
          : null);
    if (!Number.isFinite(baseValue))
      throw new Error(
        "Animation track target property must have a finite base value: " +
          track.property,
      );
    let previousFrame = -1;
    const seenFrames = new Set();
    for (const keyframe of track.keyframes) {
      if (
        !isRecord(keyframe) ||
        typeof keyframe.id !== "string" ||
        !keyframe.id.trim() ||
        !Number.isSafeInteger(keyframe.frame) ||
        keyframe.frame < 0 ||
        keyframe.frame >= project.timeline.durationFrames ||
        !Number.isFinite(keyframe.value) ||
        !KEYFRAME_INTERPOLATIONS.includes(keyframe.interpolation)
      )
        throw new Error(
          "Animation keyframes require stable IDs, in-range integer frames, finite values and supported interpolation.",
        );
      if (animationKeyframeIds.has(keyframe.id))
        throw new Error(
          "Animation keyframe IDs must be unique: " + keyframe.id,
        );
      animationKeyframeIds.add(keyframe.id);
      if (seenFrames.has(keyframe.frame) || keyframe.frame <= previousFrame)
        throw new Error(
          "Animation keyframes must have unique, ascending frame positions.",
        );
      seenFrames.add(keyframe.frame);
      previousFrame = keyframe.frame;
      if (
        (track.property === "width" || track.property === "height") &&
        keyframe.value <= 0
      )
        throw new Error(track.property + " keyframe values must be positive.");
      if (
        track.property === "opacity" &&
        (keyframe.value < 0 || keyframe.value > 1)
      )
        throw new Error("Opacity keyframe values must be between 0 and 1.");
    }
  }

  const s = project.settings;
  if (
    !s ||
    !Number.isInteger(s.width) ||
    s.width < 1 ||
    !Number.isInteger(s.height) ||
    s.height < 1 ||
    !Number.isFinite(s.fps) ||
    s.fps <= 0
  )
    throw new Error(
      "Project settings require positive dimensions and frame rate.",
    );
  return project;
}
