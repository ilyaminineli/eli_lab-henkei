import { createRenderEffectDescriptor } from "../../render/effects/create-render-effect-descriptor.js";
import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import { createTestHubAnalogueEffectRegistry } from "../../render/effects/canvas2d/test-hub-analogue-effects.js";

const defaultRegistry = createTestHubAnalogueEffectRegistry();

/**
 * Return a new scene-plate layer with one validated effect change.
 * Only enable state and registered effect parameters are editable here.
 */
export function updateScenePlateEffect(
  layer,
  { effectId, enabled, parameter, value } = {},
  registry = defaultRegistry,
) {
  if (!layer || layer.type !== "scene-plate") {
    throw new TypeError("Select a scene-plate layer to edit its effects");
  }
  if (!Array.isArray(layer.effects)) {
    throw new TypeError("Scene plate has no persisted effect stack");
  }
  if (!registry || typeof registry.get !== "function") {
    throw new TypeError("A render effect registry is required");
  }
  const target = layer.effects.find((effect) => effect.id === effectId);
  if (!target) throw new RangeError("Unknown scene-plate effect: " + effectId);
  let nextDescriptor;
  if (parameter != null) {
    if (
      typeof parameter !== "string" ||
      !Object.hasOwn(target.parameters, parameter)
    ) {
      throw new RangeError(
        "Unknown parameter for " + target.type + ": " + parameter,
      );
    }
    const definition = registry.get(target.type);
    if (!definition)
      throw new RangeError("No renderer registered for " + target.type);
    const nextParameters = { ...target.parameters, [parameter]: value };
    const validated = definition.validateParameters(nextParameters);
    nextDescriptor = createRenderEffectDescriptor({
      ...target,
      parameters: validated === true ? nextParameters : validated,
    });
  } else if (enabled !== undefined) {
    nextDescriptor = createRenderEffectDescriptor({ ...target, enabled });
  } else {
    throw new TypeError("An enabled state or parameter change is required");
  }
  const effects = normalizeRenderEffectStack(
    layer.effects.map((effect) =>
      effect.id === effectId ? nextDescriptor : effect,
    ),
  );
  return { ...layer, effects };
}
