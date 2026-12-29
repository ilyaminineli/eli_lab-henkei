import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { createProjectSession } from "../js/app/project/create-project-session.js";
import {
  prepareSvgComposerVectorImport,
  commitPreparedSvgComposerVectorImport,
} from "../js/app/interchange/prepare-svg-composer-vector-import.js";
import { resolveEditableDefinition } from "../js/scene/model/resolve-editable-definition.js";
import { renderLayer } from "../js/scene/render/render-layer.js";
import { handleSmartObjectChange } from "../js/scene/ui/handle-smart-object-change.js";
import { renderPresetControls } from "../js/scene/ui/render-preset-controls.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(fs.readFileSync(
  path.join(root, "../interchange/fixtures/svg-composer-native-vector-basic-v1.json"),
  "utf8",
));

function createSession() {
  return createProjectSession(createProject({ name: "Existing HENKEI project" }));
}

function withFakeSvgDocument(callback) {
  const previous = globalThis.document;
  globalThis.document = {
    createElementNS(_namespace, tagName) {
      return {
        tagName,
        attributes: {},
        children: [],
        dataset: {},
        setAttribute(name, value) { this.attributes[name] = String(value); },
        append(child) { this.children.push(child); },
      };
    },
  };
  try {
    return callback();
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

test("SVG Composer basic fixture maps to a native HENKEI vector definition and identity ledger", () => {
  const session = createSession();
  const before = session.getProject();
  const prepared = prepareSvgComposerVectorImport(session, fixture);

  assert.equal(prepared.report.status, "prepared");
  assert.deepEqual(prepared.report.native, [
    "svg.rect", "svg.circle", "svg.ellipse", "svg.line", "svg.path", "svg.polygon",
  ]);
  assert.equal(session.getRevision(), 0);
  assert.deepEqual(session.getProject(), before);

  const imported = prepared.project;
  validateProject(imported);
  assert.equal(imported.id, before.id);
  assert.equal(imported.scenes.length, before.scenes.length);
  assert.equal(imported.smartObjects.length, 1);
  assert.equal(imported.scenes[0].layers.length, 1);

  const layer = imported.scenes[0].layers[0];
  const definition = imported.smartObjects[0];
  assert.equal(layer.type, "vector");
  assert.equal(layer.smartObjectId, definition.id);
  assert.equal(layer.presetId, definition.sourcePresetId);
  assert.equal(definition.kind, "svg-composer-vector");
  assert.equal(definition.sourceRevision, fixture.source.revision);
  assert.deepEqual(definition.defaults.elements.map((element) => element.type), ["group"]);
  assert.deepEqual(definition.defaults.elements[0].children.map((element) => element.type), ["rect", "ellipse", "path"]);
  assert.equal(definition.rendererVersion, 2);
  assert.equal(definition.defaults.sourceTree.nodeId, "svg-composer-basic-root");

  const registry = imported.extensions["org.eli-lab.interchange.identity.v1"];
  assert.equal(registry.maps.length, 1);
  assert.equal(registry.maps[0].source.revision, fixture.source.revision);
  assert.equal(registry.maps[0].entries.length, 6);
  assert.equal(registry.maps[0].entries[2].target.id, definition.id);
});

test("native resolver and canonical vector renderer consume imported editable elements", () => {
  const session = createSession();
  const prepared = prepareSvgComposerVectorImport(session, fixture);
  const project = prepared.project;
  const layer = project.scenes[0].layers[0];
  const resolved = resolveEditableDefinition(project, layer);

  assert.equal(resolved.status, "resolved");
  assert.equal(resolved.definitionKind, "svg-composer-vector");
  assert.equal(resolved.effectiveLayer.sourceWidth, 640);
  assert.equal(resolved.effectiveLayer.sourceHeight, 360);

  const rendered = withFakeSvgDocument(() =>
    renderLayer(layer, false, [], { project }),
  );
  assert.equal(rendered.tagName, "g");
  const inner = rendered.children[0];
  assert.equal(inner.tagName, "g");
  const rootGroup = inner.children[0];
  assert.equal(rootGroup.tagName, "g");
  assert.deepEqual(rootGroup.children.map((node) => node.tagName), ["rect", "ellipse", "path"]);
  assert.equal(rootGroup.children[0].attributes.x, "40");
  assert.equal(rootGroup.children[2].attributes.d, "M 80 280 C 180 210 320 350 520 250");
});

test("native vector definition and source identity survive ELIHK save/reopen", () => {
  const session = createSession();
  const prepared = prepareSvgComposerVectorImport(session, fixture);
  const restored = parseNativeProject(serializeNativeProject(prepared.project));
  const definition = restored.smartObjects[0];
  const layer = restored.scenes[0].layers[0];

  assert.equal(definition.sourceLayerId, fixture.payload.layers[0].id);
  assert.deepEqual(definition.defaults.sourceTree, fixture.payload.layers[0].tree);
  assert.equal(
    restored.extensions["org.eli-lab.interchange.identity.v1"].maps[0].entries[3].source.id,
    "svg-composer-basic-rect",
  );
  assert.equal(resolveEditableDefinition(restored, layer).status, "resolved");
});

test("prepared SVG Composer import commits as one undoable session transaction and retries idempotently", () => {
  const session = createSession();
  const prepared = prepareSvgComposerVectorImport(session, fixture);
  const first = commitPreparedSvgComposerVectorImport(session, prepared, {
    transactionId: "svg-import-basic-001",
  });
  assert.equal(first.status, "committed");
  assert.equal(session.getRevision(), 1);
  assert.equal(session.getProject().scenes[0].layers.length, 1);

  const retry = commitPreparedSvgComposerVectorImport(session, prepared, {
    transactionId: "svg-import-basic-001",
  });
  assert.equal(retry.replayed, true);
  assert.equal(session.getRevision(), 1);

  session.undo();
  assert.equal(session.getProject().scenes[0].layers.length, 0);
  session.redo();
  assert.equal(session.getProject().scenes[0].layers.length, 1);
});

test("unsupported definitions, nested groups, transforms and pipeline stages are rejected without mutation", () => {
  const session = createSession();
  const cases = [
    ["definitions", (value) => { value.payload.definitions = [{ tag: "linearGradient" }]; }],
    ["pipeline", (value) => { value.payload.pipeline = [{ id: "stage", type: "grain" }]; }],
    ["nested", (value) => { value.payload.layers[0].tree.children[0].children = [{ tag: "path" }]; }],
    ["transform", (value) => { value.payload.layers[0].tree.attrs.transform = "translate(4 8)"; }],
    ["url", (value) => { value.payload.layers[0].tree.children[0].attrs.fill = "url(#gradient)"; }],
  ];
  for (const [label, mutate] of cases) {
    const candidate = structuredClone(fixture);
    mutate(candidate);
    assert.throws(() => prepareSvgComposerVectorImport(session, candidate), Error, label);
    assert.equal(session.getRevision(), 0, label);
  }
});

test("lossy semantics require explicit confirmation and rejected semantics never import", () => {
  const session = createSession();
  const lossy = structuredClone(fixture);
  lossy.unsupported.lossy.push({ featureId: "svg.text-metrics", reason: "Font metrics are approximate." });
  assert.throws(
    () => prepareSvgComposerVectorImport(session, lossy),
    (error) => error.code === "lossy-confirmation-required",
  );
  const prepared = prepareSvgComposerVectorImport(session, lossy, { allowLossy: true });
  assert.equal(prepared.report.lossy.length, 1);

  const rejected = structuredClone(fixture);
  rejected.unsupported.rejected.push({ featureId: "svg.external-resource-reference", reason: "External source." });
  assert.throws(
    () => prepareSvgComposerVectorImport(session, rejected),
    (error) => error.code === "rejected-source-semantics",
  );
  assert.equal(session.getRevision(), 0);
});

test("prepared import refuses to overwrite a project revision changed after preparation", () => {
  const session = createSession();
  const prepared = prepareSvgComposerVectorImport(session, fixture);
  session.commitProject({ ...session.getProject(), name: "Concurrent local edit" });
  assert.throws(
    () => commitPreparedSvgComposerVectorImport(session, prepared, { transactionId: "svg-import-stale-001" }),
    /TRANSACTION_BASE_STALE/,
  );
  assert.equal(session.getProject().name, "Concurrent local edit");
  assert.equal(session.getProject().scenes[0].layers.length, 0);
});

test("existing smart-object inspector exposes original SVG vector elements and applies validated source edits", () => {
  const session = createSession();
  const prepared = prepareSvgComposerVectorImport(session, fixture);
  const project = prepared.project;
  const layer = project.scenes[0].layers[0];
  const source = project.smartObjects[0];
  const previous = globalThis.document;
  globalThis.document = {
    createElement(tagName) {
      return {
        tagName,
        dataset: {},
        children: [],
        append(...children) { this.children.push(...children); },
        addEventListener() {},
        setAttribute() {},
      };
    },
  };
  try {
    const container = {
      hidden: true,
      children: [],
      replaceChildren() { this.children = []; },
      append(...children) { this.children.push(...children); },
    };
    renderPresetControls(container, layer, {
      project,
      editingSmartObjectId: source.id,
    });
    const editor = container.children.find((child) => child.tagName === "textarea");
    assert.ok(editor);
    assert.equal(editor.dataset.smartObjectKey, "definition.elements");
    assert.match(editor.value, /svg-composer-basic-path/);

    let updatedProject = null;
    const changedElements = structuredClone(source.defaults.elements);
    changedElements[0].children[0].x = 52;
    handleSmartObjectChange({
      project,
      setProject: (next) => { updatedProject = next; },
      smartObjectId: source.id,
      key: "definition.elements",
      value: JSON.stringify(changedElements),
    });
    assert.equal(updatedProject.smartObjects[0].defaults.elements[0].children[0].x, 52);
    assert.equal(
      resolveEditableDefinition(updatedProject, layer).effectiveLayer.elements[0].children[0].x,
      52,
    );

    let invalidCommitted = false;
    const invalidElements = structuredClone(changedElements);
    invalidElements[0].children[0].id = "";
    assert.throws(() => handleSmartObjectChange({
      project,
      setProject: () => { invalidCommitted = true; },
      smartObjectId: source.id,
      key: "definition.elements",
      value: JSON.stringify(invalidElements),
    }));
    assert.equal(invalidCommitted, false);
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});

test("nested SVG groups and affine transforms remain recursive native elements", () => {
  const nestedFixture = JSON.parse(fs.readFileSync(
    path.join(root, "../interchange/fixtures/svg-composer-native-vector-nested-v1.json"),
    "utf8",
  ));
  const session = createSession();
  const prepared = prepareSvgComposerVectorImport(session, nestedFixture);
  const definition = prepared.project.smartObjects[0];
  const rootGroup = definition.defaults.elements[0];
  assert.equal(definition.rendererVersion, 2);
  assert.equal(rootGroup.type, "group");
  assert.equal(rootGroup.transform, "translate(12 8)");
  assert.equal(rootGroup.children[0].transform, "rotate(4 320 180)");
  assert.equal(rootGroup.children[0].children[0].transform, "scale(1.1 0.9)");
  validateProject(prepared.project);

  const map = prepared.identityMap;
  assert.equal(map.entries.length, 8);
  assert.deepEqual(
    map.entries.slice(3).map((entry) => entry.source.id),
    [
      "svg-composer-nested-outer",
      "svg-composer-nested-inner",
      "svg-composer-nested-rect",
      "svg-composer-nested-path",
      "svg-composer-nested-circle",
    ],
  );
  assert.equal(map.entries[3].target.kind, "vector-group");
  assert.equal(map.entries[5].target.kind, "vector-element");

  const layer = prepared.project.scenes[0].layers[0];
  const rendered = withFakeSvgDocument(() => renderLayer(layer, false, [], { project: prepared.project }));
  const importedRoot = rendered.children[0].children[0];
  assert.equal(importedRoot.attributes.transform, "translate(12 8)");
  const outer = importedRoot.children[0];
  assert.equal(outer.attributes.transform, "rotate(4 320 180)");
  const inner = outer.children[0];
  assert.equal(inner.attributes.transform, "scale(1.1 0.9)");
  assert.deepEqual(inner.children.map((node) => node.tagName), ["rect", "path"]);
  assert.equal(outer.children[1].tagName, "circle");

  const reopened = parseNativeProject(serializeNativeProject(prepared.project));
  assert.equal(
    resolveEditableDefinition(reopened, reopened.scenes[0].layers[0]).effectiveLayer.elements[0].children[0].children[0].transform,
    "scale(1.1 0.9)",
  );
});

test("transform grammar rejects unsupported operations and non-finite parameters", () => {
  const nestedFixture = JSON.parse(fs.readFileSync(
    path.join(root, "../interchange/fixtures/svg-composer-native-vector-nested-v1.json"),
    "utf8",
  ));
  const session = createSession();
  for (const transform of ["perspective(2)", "translate(1 NaN)", "matrix(1 0 0 1 0)", "translate(1) junk"]) {
    const candidate = structuredClone(nestedFixture);
    candidate.payload.layers[0].tree.attrs.transform = transform;
    assert.throws(
      () => prepareSvgComposerVectorImport(session, candidate),
      (error) => ["invalid-svg-transform", "unsupported-svg-transform"].includes(error.code),
    );
  }
  assert.equal(session.getRevision(), 0);
});

test("previous flat SVG Composer vector definitions remain readable after renderer v2", () => {
  const session = createSession();
  const prepared = prepareSvgComposerVectorImport(session, fixture);
  const project = prepared.project;
  const definition = project.smartObjects[0];
  const rootGroup = definition.defaults.elements[0];
  definition.rendererVersion = 1;
  definition.defaults.elements = structuredClone(rootGroup.children);

  validateProject(project);
  const resolved = resolveEditableDefinition(project, project.scenes[0].layers[0]);
  assert.equal(resolved.status, "resolved");
  assert.deepEqual(resolved.effectiveLayer.elements.map((element) => element.type), ["rect", "ellipse", "path"]);
});
