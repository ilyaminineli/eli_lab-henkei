import { clone } from "../../shared/clone.js";
import { createId } from "../../shared/id/create-id.js";
import { addLayer } from "../../scene/model/add-layer.js";

const SOURCE_REPOSITORY = "https://github.com/ilyaminineli/eli_lab-svg-composer";
const IDENTITY_NAMESPACE = "org.eli-lab.interchange.identity.v1";
const SUPPORTED_CAPABILITIES = new Set([
  "svg.editable-tree:1",
  "svg.layers:1",
  "svg.path-editing:1",
]);
const TAG_ATTRIBUTES = Object.freeze({
  rect: new Set(["x", "y", "width", "height", "rx", "fill", "stroke", "stroke-width", "opacity"]),
  circle: new Set(["cx", "cy", "r", "fill", "stroke", "stroke-width", "opacity"]),
  ellipse: new Set(["cx", "cy", "rx", "ry", "fill", "stroke", "stroke-width", "opacity"]),
  line: new Set(["x1", "y1", "x2", "y2", "stroke", "stroke-width", "opacity", "stroke-linecap", "stroke-linejoin", "stroke-dasharray"]),
  path: new Set(["d", "fill", "stroke", "stroke-width", "opacity", "stroke-linecap", "stroke-linejoin", "stroke-dasharray"]),
  polygon: new Set(["points", "fill", "stroke", "stroke-width", "opacity", "stroke-linejoin", "stroke-dasharray"]),
});
const NUMERIC_ATTRIBUTES = new Set([
  "x", "y", "width", "height", "rx", "cx", "cy", "r", "ry",
  "x1", "y1", "x2", "y2", "stroke-width", "opacity",
]);

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

function parsePoints(value) {
  const values = String(value ?? "").match(/[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/ig)?.map(Number) ?? [];
  if (values.length < 6 || values.length % 2 !== 0 || !values.every(Number.isFinite))
    fail("unsupported-polygon-points", "Polygon points must contain at least three finite coordinate pairs.");
  return Array.from({ length: values.length / 2 }, (_, index) => ({
    x: values[index * 2],
    y: values[index * 2 + 1],
  }));
}

function mapElement(node, index) {
  if (!node || !TAG_ATTRIBUTES[node.tag])
    fail("unsupported-svg-node", "Unsupported SVG node in the initial native-vector bridge: " + String(node?.tag));
  if (!node.nodeId || typeof node.nodeId !== "string")
    fail("missing-source-node-id", "Every imported SVG primitive requires a stable nodeId.");
  if (!Array.isArray(node.children) || node.children.length)
    fail("nested-svg-content-unsupported", "Nested groups and child-bearing SVG primitives are not supported by this bridge slice.");
  const attrs = node.attrs ?? {};
  if (!attrs || typeof attrs !== "object" || Array.isArray(attrs))
    fail("invalid-svg-attributes", "SVG node attributes must be an object.");
  const allowed = TAG_ATTRIBUTES[node.tag];
  for (const [key, value] of Object.entries(attrs)) {
    if (!allowed.has(key))
      fail("unsupported-svg-attribute", "Unsupported " + node.tag + " attribute: " + key);
    if (typeof value !== "string" && typeof value !== "number")
      fail("invalid-svg-attribute", "SVG attribute values must be strings or numbers: " + key);
    if (typeof value === "string" && /url\s*\(|^\s*#/.test(value))
      fail("external-or-referenced-paint", "Referenced paint and external resources are outside the initial native-vector bridge.");
  }
  const element = {
    id: createId("vector-element"),
    sourceNodeId: node.nodeId,
    type: node.tag,
  };
  for (const [key, raw] of Object.entries(attrs)) {
    if (key === "points") {
      element.points = parsePoints(raw);
      continue;
    }
    if (key === "d") {
      if (typeof raw !== "string" || !raw.trim() ||
          /[^MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]/.test(raw))
        fail("invalid-svg-path", "Path data contains unsupported commands or characters.");
      element.d = raw;
      continue;
    }
    const property = key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    if (NUMERIC_ATTRIBUTES.has(key)) {
      const value = Number(raw);
      if (!Number.isFinite(value))
        fail("invalid-svg-number", "SVG attribute must be finite: " + key);
      element[property] = value;
    } else {
      element[property] = String(raw);
    }
  }
  return element;
}

function isIdentityTransform(transform = {}) {
  return (transform.x ?? 0) === 0 && (transform.y ?? 0) === 0 &&
    (transform.rotation ?? 0) === 0 && (transform.scaleX ?? 1) === 1 &&
    (transform.scaleY ?? 1) === 1;
}

function createIdentityMap({ fixture, project, scene, layer, definition, elements }) {
  const sourceProjectId = fixture.payload.id;
  const sourceLayer = fixture.payload.layers.find((item) => item.id === definition.sourceLayerId);
  const entries = [
    {
      entryId: "svg-project",
      source: { kind: "project", id: sourceProjectId, scopeKind: "project", scopeId: sourceProjectId, identityStrength: "stable-id" },
      target: { kind: "project", id: project.id, scopeKind: "project", scopeId: project.id },
      disposition: "native", identityPolicy: "allocate", materialization: "existing-native",
    },
    {
      entryId: "svg-layer",
      source: { kind: "layer", id: sourceLayer.id, scopeKind: "project", scopeId: sourceProjectId, identityStrength: "stable-id" },
      target: { kind: "scene-layer", id: layer.id, scopeKind: "scene", scopeId: scene.id },
      disposition: "native", identityPolicy: "allocate", materialization: "existing-native", ownerEntryId: "svg-project",
    },
    {
      entryId: "svg-root",
      source: { kind: "svg-node", id: definition.sourceRootNodeId, scopeKind: "layer", scopeId: sourceLayer.id, identityStrength: "stable-id" },
      target: { kind: "editable-definition", id: definition.id, scopeKind: "project", scopeId: project.id },
      disposition: "native", identityPolicy: "allocate", materialization: "existing-native", ownerEntryId: "svg-layer",
    },
    ...elements.map((element, index) => ({
      entryId: "svg-element-" + index,
      source: { kind: "svg-node", id: element.sourceNodeId, scopeKind: "layer", scopeId: sourceLayer.id, identityStrength: "stable-id" },
      target: { kind: "vector-element", id: element.id, scopeKind: "definition", scopeId: definition.id },
      disposition: "native", identityPolicy: "allocate", materialization: "existing-native", ownerEntryId: "svg-root",
    })),
  ];
  return {
    format: "ELI-LAB-SOURCE-IDENTITY-MAP",
    formatVersion: 1,
    mapVersion: "1.0.0",
    source: {
      repository: fixture.source.repository,
      revision: fixture.source.revision,
      projectFormat: fixture.source.projectFormat,
      projectSchemaVersion: fixture.source.projectSchemaVersion,
      projectId: sourceProjectId,
    },
    target: {
      format: "ELIHK",
      formatVersion: 2,
      schemaVersion: 2,
      projectId: project.id,
      extensionNamespace: IDENTITY_NAMESPACE,
    },
    identityPolicy: {
      sourceKey: "repository+projectId+scopeKind+scopeId+entityKind+sourceId-or-locator",
      targetKey: "targetProjectId+scopeKind+scopeId+entityKind+targetId",
      reverseLookup: "one-to-one-per-target-identity",
      idGeneration: "allocate-once-and-persist-in-map; never-regenerate-on-reopen",
    },
    entries,
    notes: ["Native VECTOR v1 materializes a flat allowlisted primitive set. Original sourceTree remains attached to the editable definition."],
    provenance: {
      mappingMethod: "adapter-generated",
      sourceRevision: fixture.source.revision,
      sourceProjectId,
      fixtureId: fixture.fixtureId,
    },
  };
}

function validateFixture(fixture, { allowLossy = false } = {}) {
  if (fixture?.format !== "ELI-LAB-CROSS-PROJECT-FIXTURE" || fixture.formatVersion !== 1 ||
      fixture.source?.repository !== SOURCE_REPOSITORY ||
      !/^[0-9a-f]{40}$/.test(fixture.source?.revision ?? "") ||
      fixture.source?.projectFormat !== "ELI-LAB-SVG-COMPOSER" ||
      fixture.source?.projectSchemaVersion !== 1 ||
      fixture.source?.adapterContractVersion !== "1.2.0" ||
      !Array.isArray(fixture.capabilities))
    fail("unsupported-fixture-contract", "SVG Composer fixture envelope or source contract is unsupported.");
  for (const capability of fixture.capabilities) {
    if (!SUPPORTED_CAPABILITIES.has(capability.id + ":" + capability.version))
      fail("unsupported-capability", "SVG Composer capability is not supported by this native-vector slice: " + capability.id);
  }
  const unsupported = fixture.unsupported ?? {};
  for (const bucket of ["preserved", "lossy", "rejected"])
    if (!Array.isArray(unsupported[bucket]))
      fail("invalid-compatibility-report", "Fixture must declare " + bucket + " compatibility entries.");
  if (unsupported.rejected.length)
    fail("rejected-source-semantics", "Fixture declares source semantics that must be rejected.");
  if (unsupported.lossy.length && !allowLossy)
    fail("lossy-confirmation-required", "Lossy source semantics require explicit allowLossy confirmation.");
  const payload = fixture.payload;
  if (!payload || payload.format !== "ELI-LAB-SVG-COMPOSER" || payload.schemaVersion !== 1 ||
      !payload.document || !Array.isArray(payload.layers) || !payload.layers.length)
    fail("invalid-source-project", "SVG Composer payload is incomplete.");
  if (payload.pipeline?.length || payload.definitions?.length)
    fail("unsupported-svg-extensions", "SVG definitions and the standalone filter pipeline are not part of native VECTOR v1.");
  const document = payload.document;
  if (!Number.isFinite(document.width) || document.width <= 0 ||
      !Number.isFinite(document.height) || document.height <= 0 ||
      document.transparent !== true ||
      !Array.isArray(document.viewBox) ||
      document.viewBox.length !== 4 ||
      document.viewBox[0] !== 0 || document.viewBox[1] !== 0 ||
      document.viewBox[2] !== document.width || document.viewBox[3] !== document.height)
    fail("unsupported-document-geometry", "Native VECTOR v1 requires a transparent zero-origin artboard viewBox.");
  if (payload.layers.length !== 1)
    fail("multiple-source-layers-unsupported", "Native VECTOR v1 currently imports one SVG Composer vector layer per operation.");
  const sourceLayer = payload.layers[0];
  if (sourceLayer.kind !== "vector" || !sourceLayer.tree || sourceLayer.tree.tag !== "g" ||
      !Array.isArray(sourceLayer.tree.children) || !sourceLayer.tree.children.length)
    fail("unsupported-source-layer", "Native VECTOR v1 requires one non-empty vector layer with a root group.");
  if (!isIdentityTransform(sourceLayer.transform) || sourceLayer.tree.attrs && Object.keys(sourceLayer.tree.attrs).length)
    fail("unsupported-source-transform", "Layer and root-group transforms must be identity in native VECTOR v1.");
  const bounds = sourceLayer.bounds;
  if (!bounds || bounds.x !== 0 || bounds.y !== 0 ||
      bounds.width !== document.width || bounds.height !== document.height)
    fail("unsupported-source-bounds", "Native VECTOR v1 requires full-artboard layer bounds.");
  const ids = new Set([sourceLayer.tree.nodeId]);
  const elements = sourceLayer.tree.children.map((node, index) => {
    if (ids.has(node.nodeId)) fail("duplicate-source-node-id", "SVG node IDs must be unique.");
    ids.add(node.nodeId);
    return mapElement(node, index);
  });
  return { sourceLayer, elements, document };
}

export function prepareSvgComposerVectorImport(session, fixture, options = {}) {
  if (!session || typeof session.getProject !== "function" || typeof session.getRevision !== "function")
    throw new TypeError("A HENKEI project session is required.");
  const { sourceLayer, elements, document } = validateFixture(fixture, options);
  const project = session.getProject();
  const baseRevision = session.getRevision();
  const sceneId = options.sceneId ?? project.scenes[0]?.id;
  const sceneIndex = project.scenes.findIndex((scene) => scene.id === sceneId);
  if (sceneIndex < 0) fail("target-scene-not-found", "The target HENKEI scene does not exist.");

  const definitionId = createId("smart-object");
  const layerId = createId("layer");
  const sourcePresetId = "svg-composer:" + fixture.payload.id + ":" + sourceLayer.id;
  const compatibility = clone(fixture.unsupported);
  const definition = {
    id: definitionId,
    type: "smart-object",
    version: 1,
    kind: "svg-composer-vector",
    name: sourceLayer.name || "SVG Composer Vector",
    sourceLibrary: "svg-composer",
    sourceRepository: fixture.source.repository,
    sourceRevision: fixture.source.revision,
    sourceProjectId: fixture.payload.id,
    sourceLayerId: sourceLayer.id,
    sourceRootNodeId: sourceLayer.tree.nodeId,
    sourcePresetId,
    rendererId: "henkei-svg-composer-vector",
    rendererVersion: 1,
    defaults: {
      width: document.width,
      height: document.height,
      elements,
      sourceTree: clone(sourceLayer.tree),
      sourceDocument: {
        width: document.width,
        height: document.height,
        viewBox: clone(document.viewBox),
        background: document.background ?? null,
        transparent: document.transparent,
      },
      compatibility,
    },
  };
  const layer = {
    id: layerId,
    type: "vector",
    name: sourceLayer.name || "SVG Composer Vector",
    x: 0,
    y: 0,
    width: document.width,
    height: document.height,
    rotation: 0,
    opacity: sourceLayer.opacity,
    visible: sourceLayer.visible,
    locked: sourceLayer.locked,
    fill: "#000000",
    smartObjectId: definitionId,
    presetId: sourcePresetId,
    instanceOverrides: {},
  };
  const nextProject = clone(project);
  nextProject.smartObjects = [...(nextProject.smartObjects ?? []), definition];
  const targetScene = nextProject.scenes[sceneIndex];
  nextProject.scenes[sceneIndex] = addLayer(targetScene, layer, options.index);

  const identityMap = createIdentityMap({
    fixture,
    project: nextProject,
    scene: nextProject.scenes[sceneIndex],
    layer,
    definition,
    elements,
  });
  const existingRegistry = nextProject.extensions?.[IDENTITY_NAMESPACE] ?? {};
  nextProject.extensions = {
    ...(nextProject.extensions ?? {}),
    [IDENTITY_NAMESPACE]: {
      ...existingRegistry,
      format: "ELI-LAB-IDENTITY-REGISTRY",
      version: 1,
      maps: [...(existingRegistry.maps ?? []), identityMap],
    },
  };
  return {
    transactionId: options.transactionId ?? null,
    baseRevision,
    project: nextProject,
    layerId,
    definitionId,
    identityMap,
    report: {
      status: "prepared",
      native: ["svg.rect", "svg.circle", "svg.ellipse", "svg.line", "svg.path", "svg.polygon"],
      preserved: clone(compatibility.preserved),
      lossy: clone(compatibility.lossy),
      rejected: clone(compatibility.rejected),
      limitations: [
        "One source vector layer per operation.",
        "Only flat primitive children under an identity root group.",
        "No SVG definitions/references, nested groups, text, filters or non-identity transforms.",
        "Original sourceTree is retained in the native editable definition for future expansion.",
      ],
    },
  };
}

export function commitPreparedSvgComposerVectorImport(session, prepared, { transactionId } = {}) {
  if (!prepared || !prepared.project || !Number.isSafeInteger(prepared.baseRevision))
    throw new TypeError("A prepared SVG Composer import is required.");
  if (typeof transactionId !== "string" || !transactionId.trim())
    throw new TypeError("A stable transactionId is required for adapter import.");
  const transaction = session.beginTransaction({
    id: transactionId,
    expectedRevision: prepared.baseRevision,
  });
  const preview = transaction.preview(prepared.project);
  if (!preview.valid) return { status: "invalid", preview };
  return transaction.commit();
}
