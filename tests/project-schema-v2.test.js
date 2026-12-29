import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { migrateProject } from "../js/core/project/migrate-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { parseProject } from "../js/core/project/parse-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createLayer } from "../js/scene/model/create-layer.js";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";
import { ensureProjectScene } from "../js/app/project/ensure-project-scene.js";

function legacyV1Project() {
  const project = createProject({
    id: "project-legacy-v1",
    name: "Legacy Flat Project",
    settings: { width: 1440, height: 1080, fps: 24 },
  });
  project.schemaVersion = 1;
  delete project.format;
  delete project.formatVersion;
  const scene = createScene({
    width: 1440,
    height: 1080,
    name: "Legacy Scene",
  });
  const first = createLayer("rect", { name: "First" });
  first.id = "legacy-first";
  first.futureLayerField = { preserved: true };
  const second = createLayer("text", { name: "Second" });
  second.id = "legacy-second";
  scene.layers.push(first, second);
  project.scenes.push(scene);
  project.extensions["future.legacy"] = { retained: true };
  return project;
}

test("new projects use schema v2 and native ELIHK v2", () => {
  const project = createProject();
  assert.equal(project.schemaVersion, 2);
  const serialized = JSON.parse(serializeNativeProject(project));
  assert.equal(serialized.format, "ELIHK");
  assert.equal(serialized.formatVersion, 2);
  assert.equal(serialized.schemaVersion, 2);
});

test("migrates native ELIHK v1 to v2 without changing flat layer identity or order", () => {
  const legacy = legacyV1Project();
  const nativeV1 = {
    ...legacy,
    format: "ELIHK",
    formatVersion: 1,
  };
  const restored = parseNativeProject(JSON.stringify(nativeV1));
  assert.equal(restored.schemaVersion, 2);
  assert.equal(restored.formatVersion, 2);
  assert.equal(restored.format, "ELIHK");
  assert.deepEqual(
    restored.scenes[0].layers.map((layer) => layer.id),
    ["legacy-first", "legacy-second"],
  );
  assert.deepEqual(restored.scenes[0].layers[0].futureLayerField, {
    preserved: true,
  });
  assert.deepEqual(restored.extensions, legacy.extensions);
  assert.equal(restored.scenes[0].layers[0].rotation, 0);
  assert.equal(restored.scenes[0].layers[0].assetId, null);
  assert.equal(restored.scenes[0].name, "Legacy Scene");
});

test("migrates schema v1 JSON and serializer input through the same migration path", () => {
  const legacy = legacyV1Project();
  const migratedByFunction = migrateProject(legacy);
  const parsedJson = parseProject(JSON.stringify(legacy));
  const parsedNative = parseNativeProject(serializeNativeProject(legacy));
  for (const project of [migratedByFunction, parsedJson, parsedNative]) {
    assert.equal(project.schemaVersion, 2);
    assert.equal(project.scenes[0].layers[0].id, "legacy-first");
    assert.equal(project.scenes[0].layers[1].id, "legacy-second");
    assert.deepEqual(project.extensions["future.legacy"], { retained: true });
  }
  assert.equal(parsedNative.formatVersion, 2);
});

test("rejects unknown native format versions and mismatched v1/v2 envelopes", () => {
  const current = createProject();
  assert.throws(
    () =>
      parseNativeProject(
        JSON.stringify({ ...current, format: "ELIHK", formatVersion: 99 }),
      ),
    /Unsupported ELIHK format version/,
  );
  assert.throws(
    () =>
      parseNativeProject(
        JSON.stringify({ ...current, format: "ELIHK", formatVersion: 1 }),
      ),
    /ELIHK v1 files require project schemaVersion 1/,
  );
});

test("validates and round-trips nested ordered group containers", () => {
  const project = createProject();
  const scene = createScene({ width: 1920, height: 1080 });
  const page = createLayer("group", { name: "Printed Page" });
  const inner = createLayer("group", { name: "Artwork Group" });
  const paper = createLayer("rect", { name: "Paper Surface" });
  const illustration = createLayer("rect", { name: "Illustration" });
  paper.id = "paper-layer";
  illustration.id = "illustration-layer";
  inner.id = "artwork-group";
  page.id = "printed-page-group";
  inner.children = [paper, illustration];
  page.children = [inner, createLayer("text", { name: "Vertical Annotation" })];
  scene.layers.push(page);
  project.scenes.push(scene);

  assert.doesNotThrow(() => validateProject(project));
  const restored = parseNativeProject(serializeNativeProject(project));
  assert.equal(restored.schemaVersion, 2);
  assert.equal(restored.scenes[0].layers[0].type, "group");
  assert.equal(restored.scenes[0].layers[0].id, "printed-page-group");
  assert.equal(restored.scenes[0].layers[0].children[0].id, "artwork-group");
  assert.deepEqual(
    restored.scenes[0].layers[0].children[0].children.map((layer) => layer.id),
    ["paper-layer", "illustration-layer"],
  );
});

test("recursively validates linked source layers inside groups", () => {
  const project = createProject();
  const scene = createScene({ width: 1920, height: 1080 });
  scene.layers.push(
    createScenePlateLayer("winter-archive", {
      width: 1920,
      height: 1080,
      fps: 30,
    }),
  );
  project.scenes.push(scene);
  const linked = ensureProjectScene(project);
  const plate = linked.scenes[0].layers[0];
  const group = createLayer("group", { name: "Scene Assembly" });
  group.children = [plate];
  const nested = {
    ...linked,
    scenes: linked.scenes.map((item) => ({
      ...item,
      layers: [group],
    })),
  };
  assert.doesNotThrow(() => validateProject(nested));

  const missingSource = structuredClone(nested);
  missingSource.scenes[0].layers[0].children[0].smartObjectId = "missing";
  assert.throws(() => validateProject(missingSource), /missing smart object/);
});

test("rejects duplicate layer IDs across nested parents and children", () => {
  const project = createProject();
  const scene = createScene();
  const group = createLayer("group", { name: "Parent" });
  const child = createLayer("rect", { name: "Child" });
  child.id = group.id;
  group.children = [child];
  scene.layers.push(group);
  project.scenes.push(scene);
  assert.throws(() => validateProject(project), /Layer IDs must be unique/);
});

test("rejects malformed group contracts and excessive nesting", () => {
  const projectFor = (group) => {
    const project = createProject();
    const scene = createScene();
    scene.layers.push(group);
    project.scenes.push(scene);
    return project;
  };

  const badIsolation = createLayer("group", { name: "Bad Isolation" });
  badIsolation.isolation = "sometimes";
  assert.throws(() => validateProject(projectFor(badIsolation)), /isolation/);

  const badChildren = createLayer("group", { name: "Bad Children" });
  badChildren.children = {};
  assert.throws(() => validateProject(projectFor(badChildren)), /children/);

  const badOpacity = createLayer("group", { name: "Bad Opacity" });
  badOpacity.opacity = 2;
  assert.throws(() => validateProject(projectFor(badOpacity)), /opacity/);

  let nested = createLayer("rect", { name: "Leaf" });
  for (let index = 0; index < 34; index += 1) {
    const group = createLayer("group", { name: "Nested " + index });
    group.children = [nested];
    nested = group;
  }
  assert.throws(
    () => validateProject(projectFor(nested)),
    /nesting exceeds the maximum depth/,
  );

  const cyclic = createLayer("group", { name: "Cyclic" });
  cyclic.children = [cyclic];
  assert.throws(() => validateProject(projectFor(cyclic)), /JSON-compatible/);
});
