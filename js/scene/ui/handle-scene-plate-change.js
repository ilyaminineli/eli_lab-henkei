import { updateLayer } from "../model/update-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { findLayer } from "./find-layer.js";
import { updateActiveScene } from "./update-active-scene.js";
import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import {
  SMART_OBJECT_BLEND_MODES,
  TEST_HUB_SCENE_PASSES,
} from "../model/create-test-hub-smart-object.js";

export const COLOR_ROLES = new Set([
  "background",
  "glow",
  "shade",
  "accent",
  "paper",
  "secondary",
  "grid",
  "register",
  "orbit",
]);
const NAMED_COLORS = new Set([
  "black",
  "white",
  "transparent",
  "red",
  "green",
  "blue",
  "yellow",
  "purple",
  "orange",
  "gray",
  "grey",
  "currentcolor",
]);
const COLOR_FUNCTION =
  /^(?:rgb|rgba|hsl|hsla)\(\s*[\d.]+%?(?:\s*[,/]\s*|\s+)[\d.]+%?(?:\s*[,/]\s*|\s+)[\d.]+%?(?:\s*(?:[,/]\s*|\s+)\s*[\d.]+%?)?\s*\)$/i;

export function isScenePlateColor(value) {
  const color = String(value ?? "").trim();
  return (
    /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(color) ||
    COLOR_FUNCTION.test(color) ||
    NAMED_COLORS.has(color.toLowerCase())
  );
}

export function handleScenePlateChange({
  project,
  setProject,
  layerId,
  key,
  value,
}) {
  const scene = getActiveScene(project);
  const layer = findLayer(scene, layerId);
  if (!layer || layer.type !== "scene-plate") {
    throw new Error(
      "Select a scene-plate layer before editing its parameters.",
    );
  }

  let patch;
  if (key === "paletteId") {
    const paletteId = value === "" || value == null ? null : String(value);
    if (paletteId !== null && !Object.hasOwn(testHubPalettes, paletteId)) {
      throw new RangeError("Choose a registered Test Hub palette.");
    }
    patch = { paletteId };
  } else if (key === "parameters.loopSeconds") {
    const loopSeconds = Number(value);
    if (
      !Number.isFinite(loopSeconds) ||
      loopSeconds < 0.1 ||
      loopSeconds > 3600
    ) {
      throw new RangeError(
        "Loop duration must be between 0.1 and 3600 seconds.",
      );
    }
    patch = {
      parameters: { ...layer.parameters, loopSeconds },
      durationFrames: Math.max(
        1,
        Math.round(loopSeconds * Number(layer.timebase?.fps ?? 30)),
      ),
    };
  } else if (key === "grainSeed") {
    const grainSeed = Number(value);
    if (
      !Number.isInteger(grainSeed) ||
      grainSeed < 0 ||
      grainSeed > 0xffffffff
    ) {
      throw new RangeError(
        "Grain seed must be an integer from 0 to 4294967295.",
      );
    }
    patch = { grainSeed };
  } else if (key.startsWith("paletteOverrides.")) {
    const role = key.slice("paletteOverrides.".length);
    if (!COLOR_ROLES.has(role)) {
      throw new RangeError("Unknown Test Hub palette role: " + role);
    }
    const paletteOverrides = { ...layer.paletteOverrides };
    const color = String(value ?? "").trim();
    if (!color) {
      delete paletteOverrides[role];
    } else {
      if (!isScenePlateColor(color)) {
        throw new TypeError("Enter a valid CSS color value.");
      }
      paletteOverrides[role] = color;
    }
    patch = { paletteOverrides };
  } else if (key.startsWith("passes.")) {
    const [, passId, property] = key.split(".");
    if (
      !TEST_HUB_SCENE_PASSES.some((pass) => pass.id === passId) ||
      !["visible", "opacity", "blendMode"].includes(property)
    ) {
      throw new RangeError("Unsupported scene-plate pass property: " + key);
    }
    const pass = { ...(layer.instanceOverrides?.passes?.[passId] ?? {}) };
    if (property === "visible") {
      if (typeof value !== "boolean")
        throw new TypeError("Pass visibility must be boolean.");
      pass.visible = value;
    } else if (property === "opacity") {
      const opacity = Number(value);
      if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
        throw new RangeError("Pass opacity must be between 0 and 1.");
      }
      pass.opacity = opacity;
    } else {
      const blendMode = String(value);
      if (!SMART_OBJECT_BLEND_MODES.includes(blendMode)) {
        throw new RangeError("Unsupported Canvas blend mode: " + blendMode);
      }
      pass.blendMode = blendMode;
    }
    patch = { instancePass: { passId, pass } };
  } else {
    throw new RangeError("Unsupported scene-plate parameter: " + key);
  }

  if (layer.smartObjectId) {
    const overrides = structuredClone(layer.instanceOverrides ?? {});
    if (key === "paletteId") {
      if (patch.paletteId == null) delete overrides.paletteId;
      else overrides.paletteId = patch.paletteId;
    } else if (key === "parameters.loopSeconds") {
      overrides.parameters = {
        ...(overrides.parameters ?? {}),
        loopSeconds: patch.parameters.loopSeconds,
      };
    } else if (key === "grainSeed") {
      overrides.grainSeed = patch.grainSeed;
    } else if (key.startsWith("paletteOverrides.")) {
      const role = key.slice("paletteOverrides.".length);
      const colors = { ...(overrides.paletteOverrides ?? {}) };
      if (patch.paletteOverrides[role] == null) delete colors[role];
      else colors[role] = patch.paletteOverrides[role];
      if (Object.keys(colors).length) overrides.paletteOverrides = colors;
      else delete overrides.paletteOverrides;
    } else if (key.startsWith("passes.")) {
      const { passId, pass } = patch.instancePass;
      overrides.passes = { ...(overrides.passes ?? {}), [passId]: pass };
      delete patch.instancePass;
    }
    patch.instanceOverrides = overrides;
  }
  const nextScene = updateLayer(scene, layerId, patch);
  const nextProject = updateActiveScene(project, nextScene);
  setProject(nextProject);
  return findLayer(nextScene, layerId);
}
