import { clone } from "../../shared/clone.js";
import { createId } from "../../shared/id/create-id.js";
import { addLayer } from "../../scene/model/add-layer.js";
import { validateProject } from "../../core/project/validate-project.js";

const SOURCE_REPOSITORY =
  "https://github.com/ilyaminineli/eli_lab-svg-composer";
const IDENTITY_NAMESPACE = "org.eli-lab.interchange.identity.v1";
const SUPPORTED_CAPABILITIES = new Set([
  "svg.editable-tree:1",
  "svg.layers:1",
  "svg.path-editing:1",
  "svg.definitions-references:1",
]);
const GROUP_ATTRIBUTES = new Set([
  "transform",
  "fill",
  "stroke",
  "stroke-width",
  "opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "clip-path",
  "mask",
]);
const TAG_ATTRIBUTES = Object.freeze({
  g: GROUP_ATTRIBUTES,
  rect: new Set([
    "x",
    "y",
    "width",
    "height",
    "rx",
    "fill",
    "stroke",
    "stroke-width",
    "opacity",
    "transform",
    "clip-path",
    "mask",
  ]),
  circle: new Set([
    "cx",
    "cy",
    "r",
    "fill",
    "stroke",
    "stroke-width",
    "opacity",
    "transform",
    "clip-path",
    "mask",
  ]),
  ellipse: new Set([
    "cx",
    "cy",
    "rx",
    "ry",
    "fill",
    "stroke",
    "stroke-width",
    "opacity",
    "transform",
    "clip-path",
    "mask",
  ]),
  line: new Set([
    "x1",
    "y1",
    "x2",
    "y2",
    "stroke",
    "stroke-width",
    "opacity",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-dasharray",
    "transform",
    "clip-path",
    "mask",
  ]),
  path: new Set([
    "d",
    "fill",
    "stroke",
    "stroke-width",
    "opacity",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-dasharray",
    "transform",
    "clip-path",
    "mask",
  ]),
  polygon: new Set([
    "points",
    "fill",
    "stroke",
    "stroke-width",
    "opacity",
    "stroke-linejoin",
    "stroke-dasharray",
    "transform",
    "clip-path",
    "mask",
  ]),
});
const NUMERIC_ATTRIBUTES = new Set([
  "x",
  "y",
  "width",
  "height",
  "rx",
  "cx",
  "cy",
  "r",
  "ry",
  "x1",
  "y1",
  "x2",
  "y2",
  "stroke-width",
  "opacity",
]);

function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

function parsePoints(value) {
  const values =
    String(value ?? "")
      .match(/[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi)
      ?.map(Number) ?? [];
  if (
    values.length < 6 ||
    values.length % 2 !== 0 ||
    !values.every(Number.isFinite)
  )
    fail(
      "unsupported-polygon-points",
      "Polygon points must contain at least three finite coordinate pairs.",
    );
  return Array.from({ length: values.length / 2 }, (_, index) => ({
    x: values[index * 2],
    y: values[index * 2 + 1],
  }));
}

function validateTransform(value) {
  if (typeof value !== "string" || !value.trim())
    fail("invalid-svg-transform", "SVG transform must be a non-empty string.");
  const pattern = /([A-Za-z]+)\s*\(([^()]*)\)/g;
  const matches = [...value.matchAll(pattern)];
  if (!matches.length || value.replace(pattern, "").replace(/[\s,]+/g, ""))
    fail("invalid-svg-transform", "SVG transform contains unsupported syntax.");
  for (const match of matches) {
    const name = match[1];
    const argsText = match[2].trim();
    const args = argsText ? argsText.split(/[\s,]+/).map(Number) : [];
    const validCount =
      (name === "translate" && [1, 2].includes(args.length)) ||
      (name === "scale" && [1, 2].includes(args.length)) ||
      (name === "rotate" && [1, 3].includes(args.length)) ||
      (name === "matrix" && args.length === 6) ||
      ((name === "skewX" || name === "skewY") && args.length === 1);
    if (!args.length || !args.every(Number.isFinite) || !validCount)
      fail(
        "unsupported-svg-transform",
        "SVG transform operation is unsupported: " + name,
      );
  }
}

function mapElement(node, index, definitionIds = new Set()) {
  if (!node || !TAG_ATTRIBUTES[node.tag])
    fail(
      "unsupported-svg-node",
      "Unsupported SVG node in the native-vector bridge: " + String(node?.tag),
    );
  if (!node.nodeId || typeof node.nodeId !== "string")
    fail(
      "missing-source-node-id",
      "Every imported SVG node requires a stable nodeId.",
    );
  const attrs = node.attrs ?? {};
  if (!attrs || typeof attrs !== "object" || Array.isArray(attrs))
    fail("invalid-svg-attributes", "SVG node attributes must be an object.");
  const allowed = TAG_ATTRIBUTES[node.tag];
  for (const [key, value] of Object.entries(attrs)) {
    if (!allowed.has(key))
      fail(
        "unsupported-svg-attribute",
        "Unsupported " + node.tag + " attribute: " + key,
      );
    if (typeof value !== "string" && typeof value !== "number")
      fail(
        "invalid-svg-attribute",
        "SVG attribute values must be strings or numbers: " + key,
      );
    if (typeof value === "string" && /url\s*\(/i.test(value)) {
      const reference = value.match(/^url\(#([A-Za-z0-9_.:-]+)\)$/);
      if (!reference || !definitionIds.has(reference[1]))
        fail(
          "external-or-unknown-reference",
          "Only local references to imported gradient definitions are supported.",
        );
    }
    if (key === "transform") validateTransform(value);
  }
  const element = {
    id: createId(node.tag === "g" ? "vector-group" : "vector-element"),
    sourceNodeId: node.nodeId,
    type: node.tag === "g" ? "group" : node.tag,
  };
  if (node.tag === "g") {
    if (!Array.isArray(node.children))
      fail("invalid-svg-group", "SVG groups require a children array.");
    element.children = node.children.map((child, childIndex) =>
      mapElement(child, childIndex, definitionIds),
    );
  } else {
    if (!Array.isArray(node.children) || node.children.length)
      fail(
        "nested-svg-content-unsupported",
        "Primitive SVG nodes cannot contain child nodes.",
      );
  }
  for (const [key, raw] of Object.entries(attrs)) {
    if (key === "points") {
      element.points = parsePoints(raw);
      continue;
    }
    if (key === "d") {
      if (
        typeof raw !== "string" ||
        !raw.trim() ||
        /[^MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]/.test(raw)
      )
        fail(
          "invalid-svg-path",
          "Path data contains unsupported commands or characters.",
        );
      element.d = raw;
      continue;
    }
    const property = key.replace(/-([a-z])/g, (_, letter) =>
      letter.toUpperCase(),
    );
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

function mapClipPathDefinition(source, definitionIds) {
  const attrs = { ...(source.attrs ?? {}) };
  const sourceId = source.id ?? attrs.id;
  delete attrs.id;
  if (typeof sourceId !== "string" || !sourceId.trim())
    fail(
      "missing-clip-path-id",
      "Every clipPath definition requires a stable source id.",
    );
  const allowed = new Set(["clipPathUnits", "transform"]);
  for (const [key, value] of Object.entries(attrs)) {
    if (
      !allowed.has(key) ||
      (typeof value !== "string" && typeof value !== "number")
    )
      fail(
        "unsupported-clip-path-attribute",
        "Unsupported clipPath attribute: " + key,
      );
    if (key === "transform") validateTransform(value);
  }
  if (
    attrs.clipPathUnits != null &&
    !["userSpaceOnUse", "objectBoundingBox"].includes(attrs.clipPathUnits)
  )
    fail("unsupported-clip-path-units", "Unsupported clipPathUnits value.");
  if (!Array.isArray(source.children) || !source.children.length)
    fail(
      "invalid-clip-path-children",
      "A native clipPath requires at least one geometry node.",
    );
  return {
    id: createId("vector-definition"),
    sourceId,
    type: "clipPath",
    attrs,
    children: source.children.map((child, index) =>
      mapElement(child, index, new Set()),
    ),
  };
}

function mapMaskDefinition(source) {
  const attrs = { ...(source.attrs ?? {}) };
  const sourceId = source.id ?? attrs.id;
  delete attrs.id;
  if (typeof sourceId !== "string" || !sourceId.trim())
    fail(
      "missing-mask-id",
      "Every mask definition requires a stable source id.",
    );
  const allowed = new Set([
    "maskUnits",
    "maskContentUnits",
    "mask-type",
    "x",
    "y",
    "width",
    "height",
  ]);
  for (const [key, value] of Object.entries(attrs)) {
    if (
      !allowed.has(key) ||
      (typeof value !== "string" && typeof value !== "number")
    )
      fail("unsupported-mask-attribute", "Unsupported mask attribute: " + key);
  }
  attrs.maskUnits ??= "objectBoundingBox";
  attrs.maskContentUnits ??= "userSpaceOnUse";
  attrs["mask-type"] ??= "luminance";
  attrs.x ??= "-10%";
  attrs.y ??= "-10%";
  attrs.width ??= "120%";
  attrs.height ??= "120%";
  if (
    !["userSpaceOnUse", "objectBoundingBox"].includes(attrs.maskUnits) ||
    !["userSpaceOnUse", "objectBoundingBox"].includes(attrs.maskContentUnits)
  )
    fail(
      "unsupported-mask-units",
      "maskUnits and maskContentUnits must be userSpaceOnUse or objectBoundingBox.",
    );
  if (!["alpha", "luminance"].includes(attrs["mask-type"]))
    fail(
      "unsupported-mask-type",
      "mask-type must explicitly be alpha or luminance.",
    );
  for (const key of ["x", "y", "width", "height"]) {
    const value = attrs[key];
    if (
      typeof value === "string" &&
      !/^-?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(value)
    )
      fail(
        "invalid-mask-geometry",
        "Mask geometry must be a finite number or percentage.",
      );
    const numeric =
      typeof value === "number" ? value : Number.parseFloat(value);
    if (
      !Number.isFinite(numeric) ||
      (["width", "height"].includes(key) && numeric <= 0)
    )
      fail(
        "invalid-mask-geometry",
        "Mask dimensions must be finite and width/height positive.",
      );
  }
  if (!Array.isArray(source.children) || !source.children.length)
    fail(
      "invalid-mask-children",
      "A native mask requires at least one geometry node.",
    );
  return {
    id: createId("vector-definition"),
    sourceId,
    type: "mask",
    attrs,
    children: source.children.map((child, index) =>
      mapElement(child, index, new Set()),
    ),
  };
}

function mapNativeDefinition(source, definitionIds) {
  if (source?.tag === "clipPath")
    return mapClipPathDefinition(source, definitionIds);
  if (source?.tag === "mask") return mapMaskDefinition(source);
  return mapGradientDefinition(source);
}

function mapGradientDefinition(source) {
  if (!source || !["linearGradient", "radialGradient"].includes(source.tag))
    fail(
      "unsupported-svg-definition",
      "Only linearGradient and radialGradient definitions are supported in this slice.",
    );
  const sourceId = source.id ?? source.attrs?.id;
  if (typeof sourceId !== "string" || !sourceId.trim())
    fail(
      "missing-gradient-id",
      "Every gradient definition requires a stable source id.",
    );
  const attrs = { ...(source.attrs ?? {}) };
  delete attrs.id;
  const allowed =
    source.tag === "linearGradient"
      ? new Set([
          "x1",
          "y1",
          "x2",
          "y2",
          "gradientUnits",
          "gradientTransform",
          "spreadMethod",
        ])
      : new Set([
          "cx",
          "cy",
          "r",
          "fx",
          "fy",
          "gradientUnits",
          "gradientTransform",
          "spreadMethod",
        ]);
  for (const [key, value] of Object.entries(attrs)) {
    if (
      !allowed.has(key) ||
      (typeof value !== "string" && typeof value !== "number")
    )
      fail(
        "unsupported-gradient-attribute",
        "Unsupported gradient attribute: " + key,
      );
    if (typeof value === "string" && /url\s*\(/i.test(value))
      fail(
        "external-gradient-reference",
        "Gradient attributes cannot reference external resources.",
      );
    if (key === "gradientTransform") validateTransform(value);
  }
  if (
    attrs.gradientUnits != null &&
    !["objectBoundingBox", "userSpaceOnUse"].includes(attrs.gradientUnits)
  )
    fail("unsupported-gradient-units", "Unsupported gradientUnits value.");
  if (
    attrs.spreadMethod != null &&
    !["pad", "reflect", "repeat"].includes(attrs.spreadMethod)
  )
    fail("unsupported-gradient-spread", "Unsupported gradient spreadMethod.");
  if (!Array.isArray(source.children) || source.children.length < 2)
    fail(
      "invalid-gradient-stops",
      "A native gradient requires at least two stop nodes.",
    );
  const stops = source.children.map((child) => {
    if (
      child?.tag !== "stop" ||
      !Array.isArray(child.children) ||
      child.children.length
    )
      fail(
        "unsupported-gradient-child",
        "Gradient children must be leaf stop nodes.",
      );
    const stopAttrs = child.attrs ?? {};
    const allowedStop = new Set(["offset", "stop-color", "stop-opacity"]);
    for (const [key, value] of Object.entries(stopAttrs))
      if (
        !allowedStop.has(key) ||
        (typeof value !== "string" && typeof value !== "number")
      )
        fail(
          "unsupported-gradient-stop-attribute",
          "Unsupported gradient stop attribute: " + key,
        );
    const offset = stopAttrs.offset ?? "0%";
    const stopColor = stopAttrs["stop-color"] ?? "#000000";
    const stopOpacity =
      stopAttrs["stop-opacity"] == null ? 1 : Number(stopAttrs["stop-opacity"]);
    if (
      !(typeof offset === "string" || Number.isFinite(offset)) ||
      typeof stopColor !== "string" ||
      !stopColor.trim() ||
      !Number.isFinite(stopOpacity) ||
      stopOpacity < 0 ||
      stopOpacity > 1
    )
      fail("invalid-gradient-stop", "Gradient stop values are invalid.");
    return { offset, stopColor, stopOpacity };
  });
  return {
    id: createId("vector-definition"),
    sourceId,
    type: source.tag,
    attrs,
    stops,
  };
}

function collectNodeIds(node, ids) {
  if (
    !node ||
    typeof node.nodeId !== "string" ||
    !node.nodeId.trim() ||
    ids.has(node.nodeId)
  )
    fail(
      "duplicate-source-node-id",
      "SVG node IDs must be present and unique throughout the imported tree.",
    );
  ids.add(node.nodeId);
  if (!Array.isArray(node.children))
    fail(
      "invalid-svg-children",
      "Every SVG node must declare a children array.",
    );
  for (const child of node.children) collectNodeIds(child, ids);
}
function isIdentityTransform(transform = {}) {
  return (
    (transform.x ?? 0) === 0 &&
    (transform.y ?? 0) === 0 &&
    (transform.rotation ?? 0) === 0 &&
    (transform.scaleX ?? 1) === 1 &&
    (transform.scaleY ?? 1) === 1
  );
}

function createIdentityMap({
  fixture,
  project,
  scene,
  layer,
  definition,
  elements,
  definitions,
}) {
  const sourceProjectId = fixture.payload.id;
  const sourceLayer = fixture.payload.layers.find(
    (item) => item.id === definition.sourceLayerId,
  );
  const entries = [
    {
      entryId: "svg-project",
      source: {
        kind: "project",
        id: sourceProjectId,
        scopeKind: "project",
        scopeId: sourceProjectId,
        identityStrength: "stable-id",
      },
      target: {
        kind: "project",
        id: project.id,
        scopeKind: "project",
        scopeId: project.id,
      },
      disposition: "native",
      identityPolicy: "allocate",
      materialization: "existing-native",
    },
    {
      entryId: "svg-layer",
      source: {
        kind: "layer",
        id: sourceLayer.id,
        scopeKind: "project",
        scopeId: sourceProjectId,
        identityStrength: "stable-id",
      },
      target: {
        kind: "scene-layer",
        id: layer.id,
        scopeKind: "scene",
        scopeId: scene.id,
      },
      disposition: "native",
      identityPolicy: "allocate",
      materialization: "existing-native",
      ownerEntryId: "svg-project",
    },
    {
      entryId: "svg-root",
      source: {
        kind: "svg-node",
        id: definition.sourceRootNodeId,
        scopeKind: "layer",
        scopeId: sourceLayer.id,
        identityStrength: "stable-id",
      },
      target: {
        kind: "editable-definition",
        id: definition.id,
        scopeKind: "project",
        scopeId: project.id,
      },
      disposition: "native",
      identityPolicy: "allocate",
      materialization: "existing-native",
      ownerEntryId: "svg-layer",
    },
  ];
  function appendDescendants(parent, parentEntryId, path = []) {
    for (let index = 0; index < (parent.children ?? []).length; index += 1) {
      const element = parent.children[index];
      const entryId = "svg-node-" + [...path, index].join("-");
      entries.push({
        entryId,
        source: {
          kind: "svg-node",
          id: element.sourceNodeId,
          scopeKind: "layer",
          scopeId: sourceLayer.id,
          identityStrength: "stable-id",
        },
        target: {
          kind: element.type === "group" ? "vector-group" : "vector-element",
          id: element.id,
          scopeKind: "definition",
          scopeId: definition.id,
        },
        disposition: "native",
        identityPolicy: "allocate",
        materialization: "existing-native",
        ownerEntryId: parentEntryId,
      });
      appendDescendants(element, entryId, [...path, index]);
    }
  }
  appendDescendants(elements[0], "svg-root");
  for (let index = 0; index < definitions.length; index += 1) {
    const item = definitions[index];
    const entryId = "svg-definition-" + index;
    entries.push({
      entryId,
      source: {
        kind: "svg-definition",
        id: item.sourceId,
        scopeKind: "project",
        scopeId: sourceProjectId,
        identityStrength: "stable-id",
      },
      target: {
        kind: "vector-definition",
        id: item.id,
        scopeKind: "definition",
        scopeId: definition.id,
      },
      disposition: "native",
      identityPolicy: "allocate",
      materialization: "existing-native",
      ownerEntryId: "svg-project",
    });
    function appendDefinitionNodes(parent, parentEntryId, path = []) {
      for (
        let childIndex = 0;
        childIndex < (parent.children ?? []).length;
        childIndex += 1
      ) {
        const child = parent.children[childIndex];
        const childEntryId =
          entryId + "-node-" + [...path, childIndex].join("-");
        entries.push({
          entryId: childEntryId,
          source: {
            kind: "svg-node",
            id: child.sourceNodeId,
            scopeKind: "definition",
            scopeId: item.sourceId,
            identityStrength: "stable-id",
          },
          target: {
            kind:
              child.type === "group"
                ? "vector-definition-group"
                : "vector-definition-element",
            id: child.id,
            scopeKind: "definition",
            scopeId: item.id,
          },
          disposition: "native",
          identityPolicy: "allocate",
          materialization: "existing-native",
          ownerEntryId: parentEntryId,
        });
        appendDefinitionNodes(child, childEntryId, [...path, childIndex]);
      }
    }
    if (item.type === "clipPath" || item.type === "mask")
      appendDefinitionNodes(item, entryId);
  }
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
      sourceKey:
        "repository+projectId+scopeKind+scopeId+entityKind+sourceId-or-locator",
      targetKey: "targetProjectId+scopeKind+scopeId+entityKind+targetId",
      reverseLookup: "one-to-one-per-target-identity",
      idGeneration:
        "allocate-once-and-persist-in-map; never-regenerate-on-reopen",
    },
    entries,
    notes: [
      "Native VECTOR v5 preserves recursive group nodes, validated transforms, namespaced local gradients, clipPath definitions and alpha/luminance masks; the original sourceTree remains attached to the editable definition.",
    ],
    provenance: {
      mappingMethod: "adapter-generated",
      sourceRevision: fixture.source.revision,
      sourceProjectId,
      fixtureId: fixture.fixtureId,
    },
  };
}
function validateFixture(fixture, { allowLossy = false } = {}) {
  if (
    fixture?.format !== "ELI-LAB-CROSS-PROJECT-FIXTURE" ||
    fixture.formatVersion !== 1 ||
    fixture.source?.repository !== SOURCE_REPOSITORY ||
    !/^[0-9a-f]{40}$/.test(fixture.source?.revision ?? "") ||
    fixture.source?.projectFormat !== "ELI-LAB-SVG-COMPOSER" ||
    fixture.source?.projectSchemaVersion !== 1 ||
    fixture.source?.adapterContractVersion !== "1.2.0" ||
    !Array.isArray(fixture.capabilities)
  )
    fail(
      "unsupported-fixture-contract",
      "SVG Composer fixture envelope or source contract is unsupported.",
    );
  for (const capability of fixture.capabilities) {
    if (!SUPPORTED_CAPABILITIES.has(capability.id + ":" + capability.version))
      fail(
        "unsupported-capability",
        "SVG Composer capability is not supported by this native-vector slice: " +
          capability.id,
      );
  }
  const unsupported = fixture.unsupported ?? {};
  for (const bucket of ["preserved", "lossy", "rejected"])
    if (!Array.isArray(unsupported[bucket]))
      fail(
        "invalid-compatibility-report",
        "Fixture must declare " + bucket + " compatibility entries.",
      );
  if (unsupported.rejected.length)
    fail(
      "rejected-source-semantics",
      "Fixture declares source semantics that must be rejected.",
    );
  if (unsupported.lossy.length && !allowLossy)
    fail(
      "lossy-confirmation-required",
      "Lossy source semantics require explicit allowLossy confirmation.",
    );
  const payload = fixture.payload;
  if (
    !payload ||
    payload.format !== "ELI-LAB-SVG-COMPOSER" ||
    payload.schemaVersion !== 1 ||
    !payload.document ||
    !Array.isArray(payload.layers) ||
    !payload.layers.length
  )
    fail("invalid-source-project", "SVG Composer payload is incomplete.");
  if (payload.pipeline?.length)
    fail(
      "unsupported-svg-pipeline",
      "The standalone SVG Composer filter pipeline is not part of the native VECTOR bridge.",
    );
  const sourceDefinitions = payload.definitions ?? [];
  if (!Array.isArray(sourceDefinitions))
    fail("invalid-svg-definitions", "SVG definitions must be an array.");
  const sourceDefinitionIds = new Set(
    sourceDefinitions
      .map((item) => item?.id ?? item?.attrs?.id)
      .filter(Boolean),
  );
  if (sourceDefinitionIds.size !== sourceDefinitions.length)
    fail(
      "duplicate-svg-definition-id",
      "SVG definition IDs must be present and unique.",
    );
  const definitions = sourceDefinitions.map((item) =>
    mapNativeDefinition(item, sourceDefinitionIds),
  );
  const definitionIds = new Set(definitions.map((item) => item.sourceId));
  if (definitionIds.size !== definitions.length)
    fail("duplicate-svg-definition-id", "SVG definition IDs must be unique.");
  if (
    definitions.length &&
    !fixture.capabilities.some(
      (item) => item.id === "svg.definitions-references" && item.version === 1,
    )
  )
    fail(
      "missing-definition-capability",
      "Gradient import requires the svg.definitions-references v1 capability.",
    );
  const document = payload.document;
  if (
    !Number.isFinite(document.width) ||
    document.width <= 0 ||
    !Number.isFinite(document.height) ||
    document.height <= 0 ||
    document.transparent !== true ||
    !Array.isArray(document.viewBox) ||
    document.viewBox.length !== 4 ||
    document.viewBox[0] !== 0 ||
    document.viewBox[1] !== 0 ||
    document.viewBox[2] !== document.width ||
    document.viewBox[3] !== document.height
  )
    fail(
      "unsupported-document-geometry",
      "Native VECTOR requires a transparent zero-origin artboard viewBox.",
    );
  if (payload.layers.length !== 1)
    fail(
      "multiple-source-layers-unsupported",
      "Native VECTOR currently imports one SVG Composer vector layer per operation.",
    );
  const sourceLayer = payload.layers[0];
  if (
    sourceLayer.kind !== "vector" ||
    !sourceLayer.tree ||
    sourceLayer.tree.tag !== "g" ||
    !Array.isArray(sourceLayer.tree.children) ||
    !sourceLayer.tree.children.length
  )
    fail(
      "unsupported-source-layer",
      "Native VECTOR v3 requires one non-empty vector layer with a root group.",
    );
  if (!isIdentityTransform(sourceLayer.transform))
    fail(
      "unsupported-source-transform",
      "The SVG Composer layer transform must be identity; node-level transforms are preserved recursively.",
    );
  const bounds = sourceLayer.bounds;
  if (
    !bounds ||
    bounds.x !== 0 ||
    bounds.y !== 0 ||
    bounds.width !== document.width ||
    bounds.height !== document.height
  )
    fail(
      "unsupported-source-bounds",
      "Native VECTOR v3 requires full-artboard layer bounds.",
    );
  collectNodeIds(sourceLayer.tree, new Set());
  const elements = [mapElement(sourceLayer.tree, 0, definitionIds)];
  return { sourceLayer, elements, document, definitions };
}

export function prepareSvgComposerVectorImport(session, fixture, options = {}) {
  if (
    !session ||
    typeof session.getProject !== "function" ||
    typeof session.getRevision !== "function"
  )
    throw new TypeError("A HENKEI project session is required.");
  const { sourceLayer, elements, document, definitions } = validateFixture(
    fixture,
    options,
  );
  const project = session.getProject();
  const baseRevision = session.getRevision();
  const sceneId = options.sceneId ?? project.scenes[0]?.id;
  const sceneIndex = project.scenes.findIndex((scene) => scene.id === sceneId);
  if (sceneIndex < 0)
    fail("target-scene-not-found", "The target HENKEI scene does not exist.");

  const definitionId = createId("smart-object");
  const layerId = createId("layer");
  elements[0].id = definitionId;
  const sourcePresetId =
    "svg-composer:" + fixture.payload.id + ":" + sourceLayer.id;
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
    rendererVersion: 5,
    defaults: {
      width: document.width,
      height: document.height,
      elements,
      definitions,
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
    definitions,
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
  validateProject(nextProject);
  return {
    transactionId: options.transactionId ?? null,
    baseRevision,
    project: nextProject,
    layerId,
    definitionId,
    identityMap,
    report: {
      status: "prepared",
      native: [
        "svg.group",
        "svg.rect",
        "svg.circle",
        "svg.ellipse",
        "svg.line",
        "svg.path",
        "svg.polygon",
        "svg.linearGradient",
        "svg.radialGradient",
        "svg.clipPath",
        "svg.mask",
      ],
      preserved: clone(compatibility.preserved),
      lossy: clone(compatibility.lossy),
      rejected: clone(compatibility.rejected),
      limitations: [
        "One source vector layer per operation; the source layer transform itself must be identity.",
        "Nested SVG groups and validated translate/rotate/scale/matrix/skew transforms are preserved as recursive native vector elements.",
        "Linear/radial gradients, clipPath geometry, alpha/luminance masks and local paint/clip/mask references are supported; patterns, markers, symbol/use, text, filters and external resources remain unsupported.",
        "Original sourceTree and recursive source-node identity are retained in the native editable definition.",
      ],
    },
  };
}

export function commitPreparedSvgComposerVectorImport(
  session,
  prepared,
  { transactionId } = {},
) {
  if (
    !prepared ||
    !prepared.project ||
    !Number.isSafeInteger(prepared.baseRevision)
  )
    throw new TypeError("A prepared SVG Composer import is required.");
  if (typeof transactionId !== "string" || !transactionId.trim())
    throw new TypeError(
      "A stable transactionId is required for adapter import.",
    );
  const transaction = session.beginTransaction({
    id: transactionId,
    expectedRevision: prepared.baseRevision,
  });
  const preview = transaction.preview(prepared.project);
  if (!preview.valid) return { status: "invalid", preview };
  return transaction.commit();
}
