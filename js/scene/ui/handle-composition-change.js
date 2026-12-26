import { updateLayer } from "../model/update-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { findLayer } from "./find-layer.js";
import { updateActiveScene } from "./update-active-scene.js";
import { validateProject } from "../../core/project/validate-project.js";
import { TEST_HUB_COUNTDOWN_PRESETS } from "../../render/presets/test-hub-countdown-presets.js";
import { TEST_HUB_COUNTDOWN_SCENE_TEMPLATES } from "../../render/presets/test-hub-countdown-scenes.js";

function setPath(target, path, value) {
  const parts = path.split(".");
  if (
    parts[0] !== "parameters" ||
    parts.some((part) => !/^[A-Za-z][A-Za-z0-9_-]*$/.test(part))
  ) {
    throw new RangeError("Unsupported composition property path.");
  }
  let current = target;
  for (const part of parts.slice(0, -1)) {
    if (
      !current[part] ||
      typeof current[part] !== "object" ||
      Array.isArray(current[part])
    )
      current[part] = {};
    current = current[part];
  }
  current[parts.at(-1)] = value;
}

function parseExplicitIsoTimestamp(value) {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(
      String(value).trim(),
    );
  if (!match)
    throw new RangeError(
      "Target must be ISO-8601 with an explicit Z or UTC offset.",
    );
  const [
    ,
    yearText,
    monthText,
    dayText,
    hourText,
    minuteText,
    secondText,
    fractionText = "0",
    offset,
  ] = match;
  const [year, month, day, hour, minute, second] = [
    yearText,
    monthText,
    dayText,
    hourText,
    minuteText,
    secondText,
  ].map(Number);
  const millis = Number(fractionText.padEnd(3, "0"));
  const probe = new Date(
    Date.UTC(year, month - 1, day, hour, minute, second, millis),
  );
  if (
    year < 1000 ||
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day ||
    probe.getUTCHours() !== hour ||
    probe.getUTCMinutes() !== minute ||
    probe.getUTCSeconds() !== second
  ) {
    throw new RangeError(
      "Target timestamp contains an invalid calendar date or time.",
    );
  }
  if (offset !== "Z") {
    const offsetHour = Number(offset.slice(1, 3));
    const offsetMinute = Number(offset.slice(4, 6));
    if (offsetHour > 23 || offsetMinute > 59)
      throw new RangeError("Target UTC offset is invalid.");
  }
  const epoch = Date.parse(value);
  if (!Number.isSafeInteger(epoch))
    throw new RangeError("Target timestamp is invalid.");
  return epoch;
}

export function handleCompositionChange({
  project,
  setProject,
  layerId,
  key,
  value,
}) {
  const scene = getActiveScene(project);
  const layer = findLayer(scene, layerId);
  if (!layer || layer.type !== "composition") {
    throw new Error(
      "Select a Test Hub composition layer before editing its parameters.",
    );
  }
  const parameters = structuredClone(layer.parameters ?? {});
  if (layer.compositionType === "countdown" && key === "parameters.targetUtc") {
    parameters.targetEpochMs = parseExplicitIsoTimestamp(value);
    parameters.sceneTemplateId = "custom";
  } else if (
    layer.compositionType === "countdown" &&
    key === "parameters.sceneTemplateId"
  ) {
    const template = TEST_HUB_COUNTDOWN_SCENE_TEMPLATES[value];
    if (!template)
      throw new RangeError(
        "Unknown Test Hub countdown scene template: " + value,
      );
    Object.assign(parameters, template.parameters, { sceneTemplateId: value });
  } else {
    setPath({ parameters }, key, value);
    if (layer.compositionType === "countdown")
      parameters.sceneTemplateId = "custom";
  }
  const patch = { parameters };
  if (layer.compositionType === "countdown") {
    if (key === "parameters.presetId") {
      const preset = TEST_HUB_COUNTDOWN_PRESETS[value];
      if (!preset)
        throw new RangeError("Unknown Test Hub countdown preset: " + value);
      parameters.paletteId = preset.palette;
      parameters.format = preset.display_format;
      parameters.introSeconds = preset.intro_seconds ?? 0;
      parameters.outroSeconds = preset.outro_seconds ?? 0;
    }
    if (
      [
        "parameters.sceneTemplateId",
        "parameters.presetId",
        "parameters.countdownSeconds",
        "parameters.holdSeconds",
        "parameters.introSeconds",
        "parameters.outroSeconds",
      ].includes(key)
    ) {
      const totalSeconds =
        parameters.countdownSeconds +
        parameters.holdSeconds +
        parameters.introSeconds +
        parameters.outroSeconds;
      patch.durationFrames = Math.max(
        1,
        Math.round(
          totalSeconds * Number(layer.timebase?.fps ?? project.settings.fps),
        ),
      );
    }
  }
  if (key === "parameters.durationSeconds") {
    const seconds = Number(value);
    const maximumDuration = layer.compositionType === "text" ? 120 : 3600;
    if (!Number.isFinite(seconds) || seconds < 2 || seconds > maximumDuration) {
      throw new RangeError(
        "Composition duration must be between 2 and " +
          maximumDuration +
          " seconds.",
      );
    }
    patch.durationFrames = Math.max(
      1,
      Math.round(seconds * Number(layer.timebase?.fps ?? project.settings.fps)),
    );
  }
  const nextScene = updateLayer(scene, layerId, patch);
  const nextProject = updateActiveScene(project, nextScene);
  validateProject(nextProject);
  setProject(nextProject);
  return findLayer(nextScene, layerId);
}
