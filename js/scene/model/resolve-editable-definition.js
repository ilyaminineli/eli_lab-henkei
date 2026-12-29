import { resolveTestHubSceneSmartObject } from "./create-test-hub-smart-object.js";
import { resolveVectorPresetSmartObject } from "./create-vector-preset-smart-object.js";
import { resolveCompositionSmartObject } from "./create-composition-smart-object.js";
import { resolveSvgComposerVectorSmartObject } from "./create-svg-composer-vector-smart-object.js";

const SOURCE_ADAPTERS = Object.freeze({
  "test-hub-scene": Object.freeze({
    instanceType: "scene-plate",
    resolve: resolveTestHubSceneSmartObject,
  }),
  "vector-preset": Object.freeze({
    instanceType: "vector",
    resolve: resolveVectorPresetSmartObject,
  }),
  "svg-composer-vector": Object.freeze({
    instanceType: "vector",
    resolve: resolveSvgComposerVectorSmartObject,
  }),
  "composition-preset": Object.freeze({
    instanceType: "composition",
    resolve: resolveCompositionSmartObject,
  }),
});

/**
 * Look up a project-persistent editable definition by stable identity.
 *
 * This deliberately reads the existing ELIHK v1 project.smartObjects array.
 * The persisted field and layer.smartObjectId are retained as compatibility
 * contracts while callers move to a type-independent source/instance API.
 */
export function getEditableDefinition(project, definitionId) {
  if (typeof definitionId !== "string" || !definitionId.trim()) return null;
  return (
    (project?.smartObjects ?? []).find(
      (definition) => definition?.id === definitionId,
    ) ?? null
  );
}

/**
 * Resolve a placed instance through the adapter for its definition family.
 *
 * A null result means the instance is not source-linked. Other unsuccessful
 * outcomes are explicit so renderers/inspectors can preserve safe legacy
 * fallback behaviour without mistaking an incompatible link for a resolved
 * source. Returned records are views over project data and are never mutated.
 */
export function resolveEditableDefinition(project, instance) {
  if (!instance || typeof instance !== "object" || !instance.smartObjectId)
    return null;

  const definitionId = instance.smartObjectId;
  const definition = getEditableDefinition(project, definitionId);
  const base = {
    definitionId,
    definitionKind: definition?.kind ?? null,
    definition: definition ?? null,
    instance,
    instanceId: instance.id ?? null,
    overrides: instance.instanceOverrides ?? {},
    settings: null,
    effectiveLayer: instance,
  };

  if (!definition) return { ...base, status: "missing" };

  const adapter = SOURCE_ADAPTERS[definition.kind];
  if (!adapter) return { ...base, status: "unsupported" };

  if (instance.type !== adapter.instanceType)
    return { ...base, status: "incompatible" };

  const resolved = adapter.resolve(project, instance);
  if (!resolved) return { ...base, status: "incompatible" };

  const settings = resolved.settings ?? null;
  const effectiveLayer =
    resolved.layer ??
    (settings && typeof settings === "object"
      ? { ...instance, ...settings }
      : instance);

  return {
    ...base,
    status: "resolved",
    settings,
    effectiveLayer,
    definition: resolved.smartObject ?? definition,
  };
}
