import test from "node:test";
import assert from "node:assert/strict";
import { validateProject } from "../js/core/project/validate-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { renderLayer } from "../js/scene/render/render-layer.js";
import { createPathsCrossingStationProject } from "../js/scene/samples/create-paths-crossing-station.js";

const supportedVectorElements = new Set([
  "rect", "line", "polygon", "circle", "ellipse", "path", "text",
]);

function walk(layers, result = []) {
  for (const layer of layers ?? []) {
    result.push(layer);
    if (layer.type === "group") walk(layer.children, result);
  }
  return result;
}

function installSvgDocument() {
  globalThis.document = {
    createElementNS(_namespace, tag) {
      return {
        tag,
        attributes: {},
        children: [],
        dataset: {},
        setAttribute(key, value) { this.attributes[key] = String(value); },
        append(child) { this.children.push(child); },
        set textContent(value) { this.text = value; },
      };
    },
  };
}

test("creates a valid ELIHK v2 Paths Crossing / Station project", () => {
  const project = createPathsCrossingStationProject();
  assert.equal(project.name, "PATHS CROSSING / STATION — Eikyotan Study");
  assert.equal(project.schemaVersion, 2);
  assert.equal(project.scenes.length, 1);
  assert.equal(project.scenes[0].name, "Paths Crossing / Station");
  assert.equal(project.scenes[0].layers.length, 1);
  assert.equal(project.scenes[0].layers[0].type, "group");
  assert.equal(
    project.scenes[0].layers[0].name,
    "MASTER / PATHS CROSSING — STATION",
  );
  assert.equal(project.assets.length, 0);
  assert.deepEqual(project.extensions["henkei.sample"], {
    id: "paths-crossing-station",
    version: 1,
    source: "native-vector-only",
    variationSeed: 240713,
    variations: {
      paperSpeckle: "seeded",
      railSleepers: "seeded",
      editableSeedControl: false,
    },
    purpose: "C1 nested composition debug and Eikyotan object-coverage study",
  });
  assert.doesNotThrow(() => validateProject(project));
});

test("uses only current vector element types and deterministic seeded variation", () => {
  const first = createPathsCrossingStationProject({ seed: 240713 });
  const second = createPathsCrossingStationProject({ seed: 240713 });
  const alternate = createPathsCrossingStationProject({ seed: 240714 });
  const firstLayers = walk(first.scenes[0].layers);
  const secondLayers = walk(second.scenes[0].layers);
  const alternateLayers = walk(alternate.scenes[0].layers);
  assert.deepEqual(firstLayers, secondLayers);

  const vectors = firstLayers.filter((layer) => layer.type === "vector");
  assert.ok(vectors.length >= 10);
  for (const layer of vectors) {
    assert.ok(Array.isArray(layer.elements), layer.name);
    for (const element of layer.elements) {
      assert.ok(supportedVectorElements.has(element.type), layer.name + ": " + element.type);
    }
  }
  const firstPaper = vectors.find((layer) => layer.id === "paper-grain");
  const alternatePaper = alternateLayers.find((layer) => layer.id === "paper-grain");
  assert.notDeepEqual(firstPaper.elements, alternatePaper.elements);
  assert.equal(
    first.extensions["henkei.sample"].variationSeed,
    240713,
  );
  assert.equal(
    alternate.extensions["henkei.sample"].variationSeed,
    240714,
  );
});

test("native ELIHK round-trip preserves nested sample hierarchy and variation seed", () => {
  const project = createPathsCrossingStationProject({ seed: 8102 });
  const restored = parseNativeProject(serializeNativeProject(project));
  assert.deepEqual(
    walk(restored.scenes[0].layers).map(({ id, type, name }) => ({ id, type, name })),
    walk(project.scenes[0].layers).map(({ id, type, name }) => ({ id, type, name })),
  );
  assert.deepEqual(
    restored.extensions["henkei.sample"],
    project.extensions["henkei.sample"],
  );
  assert.doesNotThrow(() => validateProject(restored));
});

test("recursive renderer produces the nested sample tree without unsupported nodes", () => {
  const project = createPathsCrossingStationProject();
  installSvgDocument();
  try {
    const rendered = renderLayer(project.scenes[0].layers[0]);
    assert.equal(rendered.tag, "g");
    assert.equal(rendered.dataset.layerId, "master-paths-crossing-station");
    assert.equal(rendered.children.length, 6);

    const ids = [];
    const visit = (node) => {
      if (node.dataset?.layerId) ids.push(node.dataset.layerId);
      for (const child of node.children ?? []) visit(child);
    };
    visit(rendered);
    for (const layer of walk(project.scenes[0].layers)) {
      if (layer.type !== "group") assert.ok(ids.includes(layer.id), layer.name);
    }
    assert.ok(ids.includes("waiting-person"));
    assert.ok(ids.includes("rails"));
    assert.ok(ids.includes("signal-pole"));
  } finally {
    delete globalThis.document;
  }
});
