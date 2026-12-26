import test from "node:test";
import assert from "node:assert/strict";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";
import { updateScenePlateEffect } from "../js/material/effects/update-scene-plate-effect.js";

test("MATERIAL effect editing toggles one effect without mutating its source layer", () => {
  const layer = createScenePlateLayer("winter-archive");
  const target = layer.effects.find((effect) => effect.type === "film-grain");
  const updated = updateScenePlateEffect(layer, {
    effectId: target.id,
    enabled: false,
  });
  assert.equal(
    updated.effects.find((effect) => effect.id === target.id).enabled,
    false,
  );
  assert.equal(
    layer.effects.find((effect) => effect.id === target.id).enabled,
    true,
  );
  assert.equal(updated.effects.length, layer.effects.length);
});

test("MATERIAL effect editing validates parameters and updates only the selected value", () => {
  const layer = createScenePlateLayer("winter-archive");
  const target = layer.effects.find((effect) => effect.type === "film-grain");
  const updated = updateScenePlateEffect(layer, {
    effectId: target.id,
    parameter: "baseOpacity",
    value: 0.42,
  });
  const changed = updated.effects.find((effect) => effect.id === target.id);
  assert.equal(changed.parameters.baseOpacity, 0.42);
  assert.equal(changed.parameters.blendMode, "soft-light");
  assert.equal(
    layer.effects.find((effect) => effect.id === target.id).parameters
      .baseOpacity,
    0.075,
  );
  assert.throws(
    () =>
      updateScenePlateEffect(layer, {
        effectId: target.id,
        parameter: "baseOpacity",
        value: 1.5,
      }),
    /baseOpacity/,
  );
  assert.throws(
    () =>
      updateScenePlateEffect(layer, {
        effectId: target.id,
        parameter: "blendMode",
        value: "unsupported",
      }),
    /blendMode/,
  );
});

test("MATERIAL effect editing rejects missing layers, effects and parameters", () => {
  const layer = createScenePlateLayer("winter-archive");
  assert.throws(
    () =>
      updateScenePlateEffect(
        { type: "rect" },
        { effectId: "x", enabled: false },
      ),
    /scene-plate layer/,
  );
  assert.throws(
    () =>
      updateScenePlateEffect(layer, { effectId: "missing", enabled: false }),
    /Unknown scene-plate effect/,
  );
  assert.throws(
    () =>
      updateScenePlateEffect(layer, {
        effectId: layer.effects[0].id,
        parameter: "not-a-parameter",
        value: 1,
      }),
    /Unknown parameter/,
  );
});
