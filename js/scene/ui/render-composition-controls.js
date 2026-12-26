import { TEST_HUB_COUNTDOWN_PRESETS } from "../../render/presets/test-hub-countdown-presets.js";
import { TEST_HUB_COUNTDOWN_SCENE_TEMPLATES } from "../../render/presets/test-hub-countdown-scenes.js";
import { resolveCompositionSmartObject } from "../model/create-composition-smart-object.js";

const LOGO_MODES = [
  "lock",
  "trace",
  "phase",
  "drift",
  "orbit",
  "comet",
  "raster",
  "fragment",
  "cascade",
  "identity",
];
const LOGO_PALETTES = ["paper", "signal", "oxide"];
const TITLE_PRESETS = [
  "broadcast-slate",
  "jihanki-terminal",
  "archive-plate",
  "identity-signal",
  "new-year-jihanki",
];
const TITLE_MOTIONS = ["signal", "raster", "trace", "orbit"];
const SVG_MOTIONS = [
  "lock",
  "trace",
  "phase",
  "drift",
  "orbit",
  "comet",
  "raster",
  "fragment",
  "cascade",
];
const TEXT_LAYOUTS = ["center", "terminal", "caption", "lower", "archive"];
const TEXT_PALETTES = ["paper", "signal", "oxide", "amber", "mono"];
const TEXT_REVEALS = [
  "register",
  "raster",
  "type",
  "mechanical",
  "slide",
  "dissolve",
];

function label(text) {
  const node = document.createElement("label");
  node.className = "field-label";
  node.textContent = text;
  return node;
}
let sourceFieldMode = false;
function field(container, title, key, value, options = {}) {
  container.append(label(title));
  let node;
  if (options.type === "textarea") {
    node = document.createElement("textarea");
    node.rows = options.rows ?? 3;
  } else if (options.options) {
    node = document.createElement("select");
    for (const valueOption of options.options) {
      const option = document.createElement("option");
      option.value =
        typeof valueOption === "string" ? valueOption : valueOption.value;
      option.textContent =
        typeof valueOption === "string"
          ? valueOption.toUpperCase()
          : valueOption.label;
      node.append(option);
    }
  } else {
    node = document.createElement("input");
    node.type = options.type ?? "text";
    if (options.min != null) node.min = options.min;
    if (options.max != null) node.max = options.max;
    if (options.step != null) node.step = options.step;
    if (options.maxLength != null) node.maxLength = options.maxLength;
  }
  node.className = "text-field";
  node.dataset[sourceFieldMode ? "smartObjectKey" : "compositionKey"] = key;
  if (options.type === "checkbox") node.checked = Boolean(value);
  else node.value = value ?? "";
  container.append(node);
  return node;
}
function section(container, title) {
  const heading = document.createElement("p");
  heading.className = "field-label";
  heading.textContent = title;
  container.append(heading);
}

function renderCompositionFields(container, layer) {
  const p = layer.parameters ?? {};
  section(
    container,
    "TEST HUB / " + layer.compositionType.toUpperCase() + " COMPOSITION",
  );
  if (layer.compositionType === "countdown") {
    field(
      container,
      "SCENE TEMPLATE",
      "parameters.sceneTemplateId",
      p.sceneTemplateId ?? "new-year-jihanki-clock",
      {
        options: Object.entries(TEST_HUB_COUNTDOWN_SCENE_TEMPLATES).map(
          ([value, template]) => ({ value, label: template.label }),
        ),
      },
    );
    field(
      container,
      "PRESET",
      "parameters.presetId",
      p.presetId ?? "new-year-jihanki-clock",
      {
        options: Object.entries(TEST_HUB_COUNTDOWN_PRESETS).map(
          ([value, preset]) => ({ value, label: preset.label }),
        ),
      },
    );
    field(
      container,
      "EVENT LABEL",
      "parameters.label",
      p.label ?? "NEW YEAR 2027",
      { maxLength: 48 },
    );
    field(
      container,
      "TARGET / ISO-8601 (Z OR OFFSET)",
      "parameters.targetUtc",
      new Date(p.targetEpochMs ?? Date.UTC(2027, 0, 1))
        .toISOString()
        .replace(".000Z", "Z"),
      {},
    );
    field(
      container,
      "DISPLAY TIMEZONE / IANA",
      "parameters.timeZone",
      p.timeZone ?? "UTC",
      {},
    );
    field(
      container,
      "COUNTDOWN RANGE / SECONDS",
      "parameters.countdownSeconds",
      p.countdownSeconds ?? 30,
      {
        type: "number",
        min: 1,
        max: 86400,
        step: 1,
      },
    );
    field(
      container,
      "ZERO HOLD / SECONDS",
      "parameters.holdSeconds",
      p.holdSeconds ?? 5,
      {
        type: "number",
        min: 1,
        max: 120,
        step: 1,
      },
    );
    field(
      container,
      "INTRO / SECONDS",
      "parameters.introSeconds",
      p.introSeconds ?? 6,
      {
        type: "number",
        min: 0,
        max: 60,
        step: 1,
      },
    );
    field(
      container,
      "OUTRO / SECONDS",
      "parameters.outroSeconds",
      p.outroSeconds ?? 25,
      {
        type: "number",
        min: 0,
        max: 60,
        step: 1,
      },
    );
    field(container, "TIME DISPLAY", "parameters.format", p.format ?? "mmss", {
      options: ["auto", "mmss", "hhmmss", "ddhhmmss"],
    });
    field(
      container,
      "PALETTE",
      "parameters.paletteId",
      p.paletteId ?? "amber",
      {
        options: [
          "signal",
          "paper",
          "oxide",
          "mono",
          "cobalt",
          "amber",
          "nonbinary",
        ],
      },
    );
    field(
      container,
      "SHOW TARGET DATE",
      "parameters.showTarget",
      p.showTarget ?? true,
      { type: "checkbox" },
    );
    return;
  }
  field(
    container,
    "DURATION / SECONDS",
    "parameters.durationSeconds",
    p.durationSeconds ?? 8,
    {
      type: "number",
      min: 2,
      max: layer.compositionType === "text" ? 120 : 3600,
      step: 0.1,
    },
  );
  if (layer.compositionType === "logo") {
    field(container, "MOTION MODE", "parameters.mode", p.mode ?? "lock", {
      options: LOGO_MODES,
    });
    field(container, "PALETTE", "parameters.palette", p.palette ?? "paper", {
      options: LOGO_PALETTES,
    });
    field(container, "SPEED", "parameters.speed", p.speed ?? 1, {
      type: "number",
      min: 0.1,
      max: 4,
      step: 0.05,
    });
    field(container, "POWER", "parameters.power", p.power ?? 1, {
      type: "number",
      min: 0,
      max: 4,
      step: 0.05,
    });
    field(
      container,
      "TRANSPARENT BACKGROUND",
      "parameters.transparentBackground",
      p.transparentBackground ?? true,
      { type: "checkbox" },
    );
    return;
  }
  if (layer.compositionType === "title") {
    field(
      container,
      "TITLE PRESET",
      "parameters.presetId",
      p.presetId ?? "broadcast-slate",
      { options: TITLE_PRESETS },
    );
    field(
      container,
      "PALETTE",
      "parameters.paletteId",
      p.paletteId ?? "paper",
      {
        options: [
          "signal",
          "paper",
          "oxide",
          "mono",
          "cobalt",
          "amber",
          "nonbinary",
        ],
      },
    );
    field(
      container,
      "TITLE MOTION",
      "parameters.titleMotion",
      p.titleMotion ?? "signal",
      { options: TITLE_MOTIONS },
    );
    field(
      container,
      "LOGO MOTION",
      "parameters.svgMotion",
      p.svgMotion ?? "lock",
      { options: SVG_MOTIONS },
    );
    field(container, "TITLE", "parameters.titleText", p.titleText ?? "", {
      type: "textarea",
    });
    field(
      container,
      "SUBTITLE",
      "parameters.subtitleText",
      p.subtitleText ?? "",
      { type: "textarea" },
    );
    field(container, "YEAR", "parameters.yearText", p.yearText ?? "", {});
    field(
      container,
      "DATE / YYYY-MM-DD",
      "parameters.dateIso",
      p.dateIso ?? "",
      {},
    );
    field(
      container,
      "TRANSPARENT BACKGROUND",
      "parameters.transparentBackground",
      p.transparentBackground ?? true,
      { type: "checkbox" },
    );
    return;
  }
  field(container, "LAYOUT", "parameters.layoutId", p.layoutId ?? "archive", {
    options: TEXT_LAYOUTS,
  });
  field(container, "PALETTE", "parameters.paletteId", p.paletteId ?? "paper", {
    options: TEXT_PALETTES,
  });
  field(container, "REVEAL", "parameters.reveal", p.reveal ?? "register", {
    options: TEXT_REVEALS,
  });
  field(
    container,
    "BACKDROP",
    "parameters.backdrop",
    p.backdrop ?? "transparent",
    { options: ["transparent", "archive", "paper", "oxide"] },
  );
  field(container, "ALIGNMENT", "parameters.alignment", p.alignment ?? "left", {
    options: ["left", "center", "right"],
  });
  field(
    container,
    "VERTICAL POSITION / %",
    "parameters.position",
    p.position ?? 61,
    { type: "number", min: 25, max: 78, step: 1 },
  );
  field(container, "PRIMARY SCALE", "parameters.scale", p.scale ?? 1, {
    type: "number",
    min: 0.48,
    max: 1.5,
    step: 0.01,
  });
  field(container, "GRAIN", "parameters.grain", p.grain ?? 0.42, {
    type: "number",
    min: 0,
    max: 1,
    step: 0.01,
  });
  field(container, "FRAME", "parameters.frame", p.frame ?? "full", {
    options: ["none", "corners", "full"],
  });
  for (const trackId of ["kicker", "primary", "secondary"]) {
    const track = p.tracks?.[trackId] ?? {};
    section(container, trackId.toUpperCase() + " TRACK");
    field(
      container,
      "CONTENT",
      "parameters.tracks." + trackId + ".text",
      track.text ?? "",
      { type: "textarea", rows: trackId === "primary" ? 4 : 2 },
    );
    field(
      container,
      "FONT FAMILY",
      "parameters.tracks." + trackId + ".fontFamily",
      track.fontFamily ??
        (trackId === "primary"
          ? '"Space Grotesk","Noto Sans JP","Yu Gothic",Arial,sans-serif'
          : '"DM Mono","Noto Sans JP",sans-serif'),
      {},
    );
    field(
      container,
      "WEIGHT",
      "parameters.tracks." + trackId + ".weight",
      track.weight ?? (trackId === "primary" ? "500" : "400"),
      { options: ["300", "400", "500", "600", "700"] },
    );
    field(
      container,
      "TRACKING",
      "parameters.tracks." + trackId + ".tracking",
      track.tracking ?? 0,
      { type: "number", min: -5, max: 30, step: 0.1 },
    );
    field(
      container,
      "OPACITY",
      "parameters.tracks." + trackId + ".opacity",
      track.opacity ?? 1,
      { type: "number", min: 0, max: 1, step: 0.05 },
    );
    if (trackId === "primary") {
      field(
        container,
        "LINE SPACING",
        "parameters.tracks.primary.lineGap",
        track.lineGap ?? 1.18,
        { type: "number", min: 0.8, max: 2.5, step: 0.05 },
      );
      field(
        container,
        "TRACK REVEAL",
        "parameters.tracks.primary.reveal",
        track.reveal ?? p.reveal ?? "register",
        { options: TEXT_REVEALS },
      );
    }
  }
}

function sourceButton(text, action, onAction) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "quiet-button";
  button.dataset.smartObjectAction = action;
  button.textContent = text;
  button.addEventListener("click", () =>
    onAction({ actionName: action, element: button }),
  );
  return button;
}

export function renderCompositionControls(
  container,
  layer,
  {
    project = null,
    editingSmartObjectId = null,
    onSmartObjectAction = () => {},
  } = {},
) {
  container.replaceChildren();
  if (layer?.type !== "composition") {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  const linked = resolveCompositionSmartObject(project, layer);
  const smartObject = linked?.smartObject ?? null;
  const sourceEditing = Boolean(
    smartObject && editingSmartObjectId === smartObject.id,
  );
  if (smartObject) {
    section(
      container,
      sourceEditing
        ? "SMART OBJECT / ORIGINAL COMPOSITION"
        : "LINKED COMPOSITION INSTANCE",
    );
    container.append(
      sourceButton(
        sourceEditing ? "BACK TO INSTANCE" : "OPEN ORIGINAL",
        sourceEditing ? "back" : "open",
        onSmartObjectAction,
      ),
    );
    const note = document.createElement("p");
    note.className = "smart-object-link-note";
    note.textContent = sourceEditing
      ? "SOURCE EDIT · CHANGES APPLY TO " +
        (project.smartObjects.filter((item) => item.id === smartObject.id)
          .length
          ? project.scenes.reduce(
              (count, scene) =>
                count +
                scene.layers.filter(
                  (item) => item.smartObjectId === smartObject.id,
                ).length,
              0,
            )
          : 0) +
        " LINKED INSTANCE(S)"
      : "LINKED SOURCE · " +
        smartObject.name +
        " · INSTANCE OVERRIDES STAY LOCAL";
    container.append(note);
  }
  sourceFieldMode = sourceEditing;
  const sourceLayer = sourceEditing
    ? { ...layer, parameters: smartObject.defaults.parameters }
    : (linked?.layer ?? layer);
  if (sourceEditing) {
    field(container, "SOURCE NAME", "name", smartObject.name);
  }
  renderCompositionFields(container, sourceLayer);
  if (sourceEditing) {
    field(
      container,
      "SOURCE EFFECTS / JSON",
      "definition.effects",
      JSON.stringify(smartObject.defaults.effects, null, 2),
      { type: "textarea", rows: 8 },
    );
  }
  sourceFieldMode = false;
}
