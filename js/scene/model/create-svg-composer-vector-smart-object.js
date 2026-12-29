const SVG_COMPOSER_SOURCE =
  "https://github.com/ilyaminineli/eli_lab-svg-composer";
const RENDERER_ID = "henkei-svg-composer-vector";
const RENDERER_VERSION = 5;
const ELEMENT_TYPES = new Set([
  "group",
  "rect",
  "circle",
  "ellipse",
  "line",
  "path",
  "polygon",
]);
const ELEMENT_KEYS = new Set([
  "id",
  "sourceNodeId",
  "type",
  "x",
  "y",
  "width",
  "height",
  "rx",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x1",
  "y1",
  "x2",
  "y2",
  "d",
  "points",
  "fill",
  "stroke",
  "strokeWidth",
  "opacity",
  "strokeLinecap",
  "strokeLinejoin",
  "strokeDasharray",
  "transform",
  "children",
  "clipPath",
  "mask",
]);

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isJsonCompatible(value, seen = new Set()) {
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object" || seen.has(value)) return false;
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return false;
  seen.add(value);
  const valid = Array.isArray(value)
    ? value.every((item) => isJsonCompatible(item, seen))
    : Object.values(value).every((item) => isJsonCompatible(item, seen));
  seen.delete(value);
  return valid;
}

function finite(element, keys, label) {
  for (const key of keys)
    if (!Number.isFinite(element[key]))
      throw new Error(label + " requires finite " + key + ".");
}

function validateTransform(value) {
  if (typeof value !== "string" || !value.trim())
    throw new Error("SVG transform must be a non-empty string.");
  const pattern = /([A-Za-z]+)\s*\(([^()]*)\)/g;
  const matches = [...value.matchAll(pattern)];
  if (!matches.length || value.replace(pattern, "").replace(/[\s,]+/g, ""))
    throw new Error("SVG transform contains unsupported syntax.");
  for (const match of matches) {
    const name = match[1];
    const argsText = match[2].trim();
    const args = argsText ? argsText.split(/[\s,]+/).map(Number) : [];
    if (!args.length || !args.every(Number.isFinite))
      throw new Error("SVG transform arguments must be finite numbers.");
    const validCount =
      (name === "translate" && [1, 2].includes(args.length)) ||
      (name === "scale" && [1, 2].includes(args.length)) ||
      (name === "rotate" && [1, 3].includes(args.length)) ||
      (name === "matrix" && args.length === 6) ||
      ((name === "skewX" || name === "skewY") && args.length === 1);
    if (!validCount)
      throw new Error("SVG transform operation is unsupported: " + name);
  }
  return true;
}

function validateElement(
  element,
  ids,
  sourceIds,
  rendererVersion,
  definitionIds = new Set(),
) {
  if (!isRecord(element) || !ELEMENT_TYPES.has(element.type))
    throw new Error("SVG Composer vector element type is unsupported.");
  if (
    typeof element.id !== "string" ||
    !element.id.trim() ||
    ids.has(element.id)
  )
    throw new Error(
      "SVG Composer vector element IDs must be non-empty and unique.",
    );
  if (
    typeof element.sourceNodeId !== "string" ||
    !element.sourceNodeId.trim() ||
    sourceIds.has(element.sourceNodeId)
  )
    throw new Error(
      "SVG Composer source node IDs must be non-empty and unique.",
    );
  ids.add(element.id);
  sourceIds.add(element.sourceNodeId);
  for (const key of Object.keys(element))
    if (!ELEMENT_KEYS.has(key))
      throw new Error("Unsupported SVG Composer native element field: " + key);
  if (element.transform != null) {
    if (rendererVersion < 2)
      throw new Error("SVG transforms require vector renderer version 2.");
    validateTransform(element.transform);
  }
  if (element.type === "group") {
    if (rendererVersion < 2 || !Array.isArray(element.children))
      throw new Error(
        "Nested SVG groups require vector renderer version 2 and a children array.",
      );
    for (const key of [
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
      "d",
      "points",
    ])
      if (Object.hasOwn(element, key))
        throw new Error("SVG group cannot contain primitive geometry: " + key);
    for (const child of element.children)
      validateElement(child, ids, sourceIds, rendererVersion, definitionIds);
  } else if (element.type === "rect") {
    finite(element, ["x", "y", "width", "height"], "SVG rect");
    if (element.width <= 0 || element.height <= 0)
      throw new Error("SVG rect dimensions must be positive.");
    if (element.rx != null && (!Number.isFinite(element.rx) || element.rx < 0))
      throw new Error("SVG rect rx must be non-negative.");
  } else if (element.type === "circle") {
    finite(element, ["cx", "cy", "r"], "SVG circle");
    if (element.r <= 0) throw new Error("SVG circle radius must be positive.");
  } else if (element.type === "ellipse") {
    finite(element, ["cx", "cy", "rx", "ry"], "SVG ellipse");
    if (element.rx <= 0 || element.ry <= 0)
      throw new Error("SVG ellipse radii must be positive.");
  } else if (element.type === "line") {
    finite(element, ["x1", "y1", "x2", "y2"], "SVG line");
  } else if (element.type === "path") {
    if (
      typeof element.d !== "string" ||
      !element.d.trim() ||
      /[^MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]/.test(element.d)
    )
      throw new Error(
        "SVG path data contains unsupported commands or characters.",
      );
  } else if (element.type === "polygon") {
    if (
      !Array.isArray(element.points) ||
      element.points.length < 3 ||
      !element.points.every(
        (point) =>
          isRecord(point) &&
          Number.isFinite(point.x) &&
          Number.isFinite(point.y),
      )
    )
      throw new Error("SVG polygon requires at least three finite points.");
  }
  for (const key of ["fill", "stroke"]) {
    if (element[key] == null) continue;
    if (typeof element[key] !== "string" || !element[key].trim())
      throw new Error("SVG " + key + " must be a non-empty local paint value.");
    if (/url\s*\(/i.test(element[key])) {
      const reference = element[key].match(/^url\(#([A-Za-z0-9_.:-]+)\)$/);
      if (rendererVersion < 3 || !reference || !definitionIds.has(reference[1]))
        throw new Error(
          "SVG paint reference is not a supported local definition: " +
            element[key],
        );
    }
  }
  if (element.clipPath != null) {
    const reference =
      typeof element.clipPath === "string"
        ? element.clipPath.match(/^url\(#([A-Za-z0-9_.:-]+)\)$/)
        : null;
    if (rendererVersion < 4 || !reference || !definitionIds.has(reference[1]))
      throw new Error(
        "SVG clipPath reference is not a supported local definition.",
      );
  }
  if (element.mask != null) {
    const reference =
      typeof element.mask === "string"
        ? element.mask.match(/^url\(#([A-Za-z0-9_.:-]+)\)$/)
        : null;
    if (rendererVersion < 5 || !reference || !definitionIds.has(reference[1]))
      throw new Error(
        "SVG mask reference is not a supported local definition.",
      );
  }
  if (
    element.strokeWidth != null &&
    (!Number.isFinite(element.strokeWidth) || element.strokeWidth < 0)
  )
    throw new Error("SVG strokeWidth must be non-negative and finite.");
  if (
    element.opacity != null &&
    (!Number.isFinite(element.opacity) ||
      element.opacity < 0 ||
      element.opacity > 1)
  )
    throw new Error("SVG opacity must be between 0 and 1.");
  if (
    element.strokeLinecap != null &&
    !["butt", "round", "square"].includes(element.strokeLinecap)
  )
    throw new Error("SVG strokeLinecap is unsupported.");
  if (
    element.strokeLinejoin != null &&
    !["miter", "round", "bevel"].includes(element.strokeLinejoin)
  )
    throw new Error("SVG strokeLinejoin is unsupported.");
}

function validateGradientDefinition(definition, ids, sourceDefinitionIds) {
  if (
    !isRecord(definition) ||
    !["linearGradient", "radialGradient"].includes(definition.type) ||
    typeof definition.id !== "string" ||
    !definition.id.trim() ||
    ids.has(definition.id) ||
    typeof definition.sourceId !== "string" ||
    !definition.sourceId.trim() ||
    sourceDefinitionIds.has(definition.sourceId) ||
    !isRecord(definition.attrs) ||
    !Array.isArray(definition.stops) ||
    definition.stops.length < 2
  )
    throw new Error(
      "SVG gradient definition identity or structure is invalid.",
    );
  ids.add(definition.id);
  sourceDefinitionIds.add(definition.sourceId);
  const allowed =
    definition.type === "linearGradient"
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
  for (const [key, value] of Object.entries(definition.attrs)) {
    if (
      !allowed.has(key) ||
      (typeof value !== "string" && typeof value !== "number")
    )
      throw new Error("Unsupported SVG gradient attribute: " + key);
    if (typeof value === "string" && /url\s*\(/i.test(value))
      throw new Error(
        "SVG gradient attributes cannot contain external references.",
      );
    if (key === "gradientTransform") validateTransform(value);
  }
  if (
    definition.attrs.gradientUnits != null &&
    !["objectBoundingBox", "userSpaceOnUse"].includes(
      definition.attrs.gradientUnits,
    )
  )
    throw new Error("SVG gradientUnits is unsupported.");
  if (
    definition.attrs.spreadMethod != null &&
    !["pad", "reflect", "repeat"].includes(definition.attrs.spreadMethod)
  )
    throw new Error("SVG gradient spreadMethod is unsupported.");
  for (const stop of definition.stops) {
    if (
      !isRecord(stop) ||
      !(typeof stop.offset === "string" || Number.isFinite(stop.offset)) ||
      typeof stop.stopColor !== "string" ||
      !stop.stopColor.trim() ||
      /url\s*\(/i.test(stop.stopColor) ||
      (stop.stopOpacity != null &&
        (!Number.isFinite(stop.stopOpacity) ||
          stop.stopOpacity < 0 ||
          stop.stopOpacity > 1))
    )
      throw new Error("SVG gradient stop is invalid.");
    if (typeof stop.offset === "number" && (stop.offset < 0 || stop.offset > 1))
      throw new Error("Numeric SVG gradient offsets must be between 0 and 1.");
    if (typeof stop.offset === "string") {
      if (!/^(?:\d+(?:\.\d+)?%?|\.\d+%?)$/.test(stop.offset))
        throw new Error("SVG gradient stop offset is invalid.");
      const numericOffset = Number.parseFloat(stop.offset);
      if (
        numericOffset < 0 ||
        numericOffset > (stop.offset.endsWith("%") ? 100 : 1)
      )
        throw new Error(
          "SVG gradient stop offset is outside its supported range.",
        );
    }
  }
}

function validateClipPathDefinition(
  definition,
  ids,
  sourceIds,
  sourceDefinitionIds,
  rendererVersion,
) {
  if (rendererVersion < 4)
    throw new Error("SVG clipPath definitions require renderer version 4.");
  if (
    !isRecord(definition) ||
    definition.type !== "clipPath" ||
    typeof definition.id !== "string" ||
    !definition.id.trim() ||
    ids.has(definition.id) ||
    typeof definition.sourceId !== "string" ||
    !definition.sourceId.trim() ||
    sourceIds.has(definition.sourceId) ||
    !isRecord(definition.attrs) ||
    !Array.isArray(definition.children) ||
    !definition.children.length
  )
    throw new Error(
      "SVG clipPath definition identity or structure is invalid.",
    );
  ids.add(definition.id);
  sourceDefinitionIds.add(definition.sourceId);
  const allowed = new Set(["clipPathUnits", "transform"]);
  for (const [key, value] of Object.entries(definition.attrs)) {
    if (
      !allowed.has(key) ||
      (typeof value !== "string" && typeof value !== "number")
    )
      throw new Error("Unsupported SVG clipPath attribute: " + key);
    if (key === "transform") validateTransform(value);
  }
  if (
    definition.attrs.clipPathUnits != null &&
    !["userSpaceOnUse", "objectBoundingBox"].includes(
      definition.attrs.clipPathUnits,
    )
  )
    throw new Error("SVG clipPathUnits is unsupported.");
  for (const child of definition.children)
    validateElement(child, ids, sourceIds, rendererVersion, new Set());
}

function validateMaskDefinition(
  definition,
  ids,
  sourceIds,
  sourceDefinitionIds,
  rendererVersion,
) {
  if (rendererVersion < 5)
    throw new Error("SVG mask definitions require renderer version 5.");
  if (
    !isRecord(definition) ||
    definition.type !== "mask" ||
    typeof definition.id !== "string" ||
    !definition.id.trim() ||
    ids.has(definition.id) ||
    typeof definition.sourceId !== "string" ||
    !definition.sourceId.trim() ||
    sourceDefinitionIds.has(definition.sourceId) ||
    !isRecord(definition.attrs) ||
    !Array.isArray(definition.children) ||
    !definition.children.length
  )
    throw new Error("SVG mask definition identity or structure is invalid.");
  ids.add(definition.id);
  sourceDefinitionIds.add(definition.sourceId);
  const allowed = new Set([
    "maskUnits",
    "maskContentUnits",
    "mask-type",
    "x",
    "y",
    "width",
    "height",
  ]);
  for (const [key, value] of Object.entries(definition.attrs)) {
    if (
      !allowed.has(key) ||
      (typeof value !== "string" && typeof value !== "number")
    )
      throw new Error("Unsupported SVG mask attribute: " + key);
    if (["x", "y", "width", "height"].includes(key)) {
      if (
        typeof value === "string" &&
        !/^-?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(value)
      )
        throw new Error(
          "SVG mask geometry must be a finite number or percentage.",
        );
      const numeric =
        typeof value === "number" ? value : Number.parseFloat(value);
      if (
        !Number.isFinite(numeric) ||
        (["width", "height"].includes(key) && numeric <= 0)
      )
        throw new Error(
          "SVG mask dimensions must be finite and width/height positive.",
        );
    }
  }
  for (const key of ["maskUnits", "maskContentUnits"])
    if (
      !["userSpaceOnUse", "objectBoundingBox"].includes(definition.attrs[key])
    )
      throw new Error("SVG " + key + " is unsupported.");
  if (!["alpha", "luminance"].includes(definition.attrs["mask-type"]))
    throw new Error("SVG mask-type must explicitly be alpha or luminance.");
  for (const child of definition.children)
    validateElement(child, ids, sourceIds, rendererVersion, new Set());
}

function validateSourceTreeParity(sourceNode, element, rendererVersion) {
  const expectedTag = element.type === "group" ? "g" : element.type;
  if (
    !isRecord(sourceNode) ||
    sourceNode.nodeId !== element.sourceNodeId ||
    sourceNode.tag !== expectedTag ||
    !Array.isArray(sourceNode.children) ||
    sourceNode.children.length !== (element.children?.length ?? 0)
  )
    throw new Error(
      "SVG Composer source node identity or hierarchy does not match its native element.",
    );
  for (let index = 0; index < sourceNode.children.length; index += 1)
    validateSourceTreeParity(
      sourceNode.children[index],
      element.children[index],
      rendererVersion,
    );
}
export function validateSvgComposerVectorSmartObject(object) {
  if (
    !isRecord(object) ||
    object.kind !== "svg-composer-vector" ||
    object.sourceLibrary !== "svg-composer" ||
    object.rendererId !== RENDERER_ID ||
    ![1, 2, 3, 4, RENDERER_VERSION].includes(object.rendererVersion) ||
    typeof object.sourcePresetId !== "string" ||
    !object.sourcePresetId.trim() ||
    object.sourceRepository !== SVG_COMPOSER_SOURCE ||
    typeof object.sourceRevision !== "string" ||
    !/^[0-9a-f]{40}$/.test(object.sourceRevision) ||
    typeof object.sourceProjectId !== "string" ||
    !object.sourceProjectId.trim() ||
    typeof object.sourceLayerId !== "string" ||
    !object.sourceLayerId.trim() ||
    typeof object.sourceRootNodeId !== "string" ||
    !object.sourceRootNodeId.trim()
  )
    throw new Error(
      "SVG Composer vector definition source identity or renderer contract is invalid.",
    );
  const defaults = object.defaults;
  if (
    !isRecord(defaults) ||
    !Number.isFinite(defaults.width) ||
    defaults.width <= 0 ||
    !Number.isFinite(defaults.height) ||
    defaults.height <= 0 ||
    !Array.isArray(defaults.elements) ||
    !defaults.elements.length ||
    !isRecord(defaults.sourceTree) ||
    !isRecord(defaults.sourceDocument) ||
    !isRecord(defaults.compatibility) ||
    !isJsonCompatible(defaults)
  )
    throw new Error(
      "SVG Composer vector definition defaults are incomplete or non-JSON data.",
    );
  if (
    defaults.sourceDocument.width !== defaults.width ||
    defaults.sourceDocument.height !== defaults.height ||
    defaults.sourceDocument.transparent !== true ||
    !Array.isArray(defaults.sourceDocument.viewBox) ||
    defaults.sourceDocument.viewBox.length !== 4 ||
    defaults.sourceDocument.viewBox[0] !== 0 ||
    defaults.sourceDocument.viewBox[1] !== 0 ||
    defaults.sourceDocument.viewBox[2] !== defaults.width ||
    defaults.sourceDocument.viewBox[3] !== defaults.height
  )
    throw new Error(
      "SVG Composer vector source dimensions or viewBox are inconsistent.",
    );
  if (
    defaults.sourceTree.tag !== "g" ||
    defaults.sourceTree.nodeId !== object.sourceRootNodeId ||
    !isRecord(defaults.sourceTree.attrs) ||
    !Array.isArray(defaults.sourceTree.children)
  )
    throw new Error("SVG Composer source tree is invalid.");
  for (const bucket of ["preserved", "lossy", "rejected"])
    if (!Array.isArray(defaults.compatibility[bucket]))
      throw new Error(
        "SVG Composer compatibility report requires " + bucket + " entries.",
      );
  const ids = new Set();
  const sourceIds = new Set();
  const definitions = defaults.definitions ?? [];
  if (object.rendererVersion >= 3 && !Array.isArray(defaults.definitions))
    throw new Error(
      "SVG Composer renderer v3 requires an explicit definitions array.",
    );
  if (!Array.isArray(definitions))
    throw new Error("SVG Composer native definitions must be an array.");
  const definitionIds = new Set();
  const sourceDefinitionIds = new Set();
  if (object.rendererVersion >= 3) {
    for (const definition of definitions) {
      if (["linearGradient", "radialGradient"].includes(definition?.type))
        validateGradientDefinition(
          definition,
          definitionIds,
          sourceDefinitionIds,
        );
      else if (definition?.type === "clipPath")
        validateClipPathDefinition(
          definition,
          definitionIds,
          sourceIds,
          sourceDefinitionIds,
          object.rendererVersion,
        );
      else if (definition?.type === "mask")
        validateMaskDefinition(
          definition,
          definitionIds,
          sourceIds,
          sourceDefinitionIds,
          object.rendererVersion,
        );
      else
        throw new Error(
          "Unsupported native SVG definition family: " +
            String(definition?.type),
        );
    }
  } else if (definitions.length) {
    throw new Error("SVG definitions require renderer version 3 or later.");
  }
  if (object.rendererVersion === 1) {
    if (
      Object.keys(defaults.sourceTree.attrs).length ||
      defaults.sourceTree.children.length !== defaults.elements.length
    )
      throw new Error(
        "SVG Composer v1 source tree and flat element list are inconsistent.",
      );
    for (let index = 0; index < defaults.elements.length; index += 1) {
      const element = defaults.elements[index];
      validateSourceTreeParity(defaults.sourceTree.children[index], element, 1);
      validateElement(element, ids, sourceIds, 1, sourceDefinitionIds);
    }
  } else {
    if (
      defaults.elements.length !== 1 ||
      defaults.elements[0].type !== "group" ||
      defaults.elements[0].id !== object.id ||
      defaults.elements[0].sourceNodeId !== object.sourceRootNodeId
    )
      throw new Error(
        "SVG Composer v2/v3 requires one root group bound to the editable definition identity.",
      );
    validateSourceTreeParity(
      defaults.sourceTree,
      defaults.elements[0],
      object.rendererVersion,
    );
    validateElement(
      defaults.elements[0],
      ids,
      sourceIds,
      object.rendererVersion,
      sourceDefinitionIds,
    );
  }
  return true;
}

export function resolveSvgComposerVectorSmartObject(project, layer) {
  if (!layer || layer.type !== "vector" || !layer.smartObjectId) return null;
  const smartObject = (project?.smartObjects ?? []).find(
    (item) =>
      item.id === layer.smartObjectId && item.kind === "svg-composer-vector",
  );
  if (
    !smartObject ||
    smartObject.sourcePresetId !== layer.presetId ||
    smartObject.rendererId !== RENDERER_ID ||
    ![1, 2, 3, 4, RENDERER_VERSION].includes(smartObject.rendererVersion)
  )
    return null;
  const elements = structuredClone(
    Array.isArray(layer.instanceOverrides?.elements)
      ? layer.instanceOverrides.elements
      : smartObject.defaults.elements,
  );
  return {
    smartObject,
    settings: {
      elements,
      definitions: structuredClone(smartObject.defaults.definitions ?? []),
    },
    layer: {
      ...layer,
      elements,
      sourceWidth: smartObject.defaults.width,
      sourceHeight: smartObject.defaults.height,
      definitions: structuredClone(smartObject.defaults.definitions ?? []),
    },
  };
}
