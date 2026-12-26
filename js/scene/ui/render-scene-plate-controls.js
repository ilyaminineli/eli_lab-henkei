import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";

const ROLE_KEYS = [
  "background",
  "glow",
  "shade",
  "accent",
  "paper",
  "secondary",
  "grid",
  "register",
  "orbit",
];

function label(text) {
  const node = document.createElement("label");
  node.className = "field-label";
  node.textContent = text;
  return node;
}

function field(type, value, key, options = {}) {
  const node = document.createElement(type === "select" ? "select" : "input");
  node.className = "text-field";
  node.dataset.scenePlateKey = key;
  if (type === "select") {
    for (const [optionValue, text] of options.options ?? []) {
      const option = document.createElement("option");
      option.value = optionValue;
      option.textContent = text;
      node.append(option);
    }
    node.value = value ?? "";
  } else {
    node.type = type;
    node.value = value ?? "";
    if (options.min != null) node.min = options.min;
    if (options.max != null) node.max = options.max;
    if (options.step != null) node.step = options.step;
    if (options.placeholder) node.placeholder = options.placeholder;
  }
  return node;
}

export function renderScenePlateControls(container, layer) {
  container.replaceChildren();
  if (layer?.type !== "scene-plate") {
    container.hidden = true;
    return;
  }
  container.hidden = false;

  container.append(label("SCENE PLATE / RENDER PARAMETERS"));
  container.append(label("PALETTE"));
  container.append(
    field("select", layer.paletteId ?? "", "paletteId", {
      options: [
        ["", "SOURCE DEFAULT"],
        ...Object.keys(testHubPalettes).map((id) => [id, id.toUpperCase()]),
      ],
    }),
  );

  container.append(label("LOOP DURATION / SECONDS"));
  container.append(
    field(
      "number",
      layer.parameters?.loopSeconds ?? 24,
      "parameters.loopSeconds",
      {
        min: 0.1,
        max: 3600,
        step: 0.1,
      },
    ),
  );

  container.append(label("GRAIN SEED"));
  container.append(
    field("number", layer.grainSeed, "grainSeed", {
      min: 0,
      max: 4294967295,
      step: 1,
    }),
  );

  const descriptor = testHubScenePresets.find(
    (scene) => scene.id === layer.sourceSceneId,
  );
  const palette = layer.paletteId ? testHubPalettes[layer.paletteId] : null;
  const sourceColors = {
    background: descriptor?.sky,
    accent: descriptor?.accent,
  };
  container.append(label("PALETTE ROLE OVERRIDES"));
  for (const role of ROLE_KEYS) {
    container.append(label(role.toUpperCase()));
    container.append(
      field(
        "text",
        layer.paletteOverrides?.[role] ?? "",
        "paletteOverrides." + role,
        {
          placeholder:
            palette?.[role] ?? sourceColors[role] ?? "SOURCE DEFAULT",
        },
      ),
    );
  }
}
