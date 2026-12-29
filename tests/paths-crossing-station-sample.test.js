import test from "node:test";
import assert from "node:assert/strict";
import { validateProject } from "../js/core/project/validate-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { renderLayer } from "../js/scene/render/render-layer.js";
import {
  createPathsCrossingStationProject,
  setPathsCrossingStationVariationLock,
  updatePathsCrossingStationVariation,
} from "../js/scene/samples/create-paths-crossing-station.js";

const supportedVectorElements = new Set([
  "rect",
  "line",
  "polygon",
  "circle",
  "ellipse",
  "path",
  "text",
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
        setAttribute(key, value) {
          this.attributes[key] = String(value);
        },
        append(child) {
          this.children.push(child);
        },
        set textContent(value) {
          this.text = value;
        },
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
  assert.deepEqual(project.scenes[0].layers[0].masterLayer, {
    version: 1,
    role: "scene-master",
    variation: {
      version: 1,
      seed: 240713,
      slots: [
        {
          id: "paper-speckle",
          generator: "sample.paper-speckle",
          label: "PAPER / GRAIN",
          targetLayerId: "paper-grain",
          enabled: true,
          locked: false,
        },
        {
          id: "rail-sleepers",
          generator: "sample.rail-sleepers",
          label: "TRACK / SLEEPERS",
          targetLayerId: "rail-sleepers",
          enabled: true,
          locked: false,
        },
      ],
    },
  });
  assert.deepEqual(project.extensions["henkei.sample"], {
    id: "paths-crossing-station",
    version: 1,
    source: "native-vector-only",
    variationSeed: 240713,
    variations: {
      paperSpeckle: "seeded",
      railSleepers: "seeded",
      editableSeedControl: true,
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
      assert.ok(
        supportedVectorElements.has(element.type),
        layer.name + ": " + element.type,
      );
    }
  }
  const firstPaper = vectors.find((layer) => layer.id === "paper-grain");
  const alternatePaper = alternateLayers.find(
    (layer) => layer.id === "paper-grain",
  );
  assert.notDeepEqual(firstPaper.elements, alternatePaper.elements);
  assert.equal(first.extensions["henkei.sample"].variationSeed, 240713);
  assert.equal(alternate.extensions["henkei.sample"].variationSeed, 240714);
});

test("native ELIHK round-trip preserves nested sample hierarchy and variation seed", () => {
  const project = createPathsCrossingStationProject({ seed: 8102 });
  const restored = parseNativeProject(serializeNativeProject(project));
  assert.deepEqual(
    walk(restored.scenes[0].layers).map(({ id, type, name }) => ({
      id,
      type,
      name,
    })),
    walk(project.scenes[0].layers).map(({ id, type, name }) => ({
      id,
      type,
      name,
    })),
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
    const compositing = rendered.children[0];
    assert.equal(compositing.children[0].tag, "defs");
    assert.equal(
      compositing.children.filter((child) => child.tag !== "defs").length,
      6,
    );
    assert.match(compositing.attributes.style, /isolation: isolate/);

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
    assert.ok(ids.includes("train-car"));
    assert.ok(ids.includes("signal-pole"));
  } finally {
    delete globalThis.document;
  }
});

test("Master Layer variation rerolls deterministic slots without replacing the scene tree", () => {
  const first = createPathsCrossingStationProject({ seed: 240713 });
  const rerolled = updatePathsCrossingStationVariation(first, { seed: 240714 });
  const repeated = updatePathsCrossingStationVariation(first, { seed: 240714 });
  const get = (project, id) =>
    walk(project.scenes[0].layers).find((layer) => layer.id === id);
  assert.deepEqual(
    get(rerolled, "paper-grain").elements,
    get(repeated, "paper-grain").elements,
  );
  assert.deepEqual(
    get(rerolled, "rail-sleepers").elements,
    get(repeated, "rail-sleepers").elements,
  );
  assert.notDeepEqual(
    get(first, "paper-grain").elements,
    get(rerolled, "paper-grain").elements,
  );
  assert.notDeepEqual(
    get(first, "rail-sleepers").elements,
    get(rerolled, "rail-sleepers").elements,
  );
  assert.equal(get(rerolled, "waiting-person").id, "waiting-person");
  assert.equal(rerolled.scenes[0].layers[0].masterLayer.variation.seed, 240714);
  assert.equal(rerolled.extensions["henkei.sample"].variationSeed, 240714);
});

test("locked Master Layer variation slots remain unchanged while unlocked slots reroll", () => {
  const first = createPathsCrossingStationProject({ seed: 240713 });
  const locked = setPathsCrossingStationVariationLock(
    first,
    "paper-speckle",
    true,
  );
  const rerolled = updatePathsCrossingStationVariation(locked, {
    seed: 240715,
  });
  const get = (project, id) =>
    walk(project.scenes[0].layers).find((layer) => layer.id === id);
  assert.deepEqual(
    get(locked, "paper-grain").elements,
    get(rerolled, "paper-grain").elements,
  );
  assert.notDeepEqual(
    get(locked, "rail-sleepers").elements,
    get(rerolled, "rail-sleepers").elements,
  );
  const paperSlot =
    rerolled.scenes[0].layers[0].masterLayer.variation.slots.find(
      (slot) => slot.id === "paper-speckle",
    );
  assert.equal(paperSlot.locked, true);
});

test("Master Layer variation rejects invalid seeds and unknown slot locks", () => {
  const project = createPathsCrossingStationProject();
  assert.throws(
    () => updatePathsCrossingStationVariation(project, { seed: -1 }),
    /unsigned 32-bit/,
  );
  assert.throws(
    () => setPathsCrossingStationVariationLock(project, "unknown-slot", true),
    /Unknown master variation slot/,
  );
});
