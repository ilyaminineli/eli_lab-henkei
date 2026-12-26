import test from "node:test";
import assert from "node:assert/strict";
import { getPreset, listPresets } from "../js/scene/presets/list-presets.js";
import { getObject, listObjects } from "../js/scene/objects/list-objects.js";
import { instantiatePreset } from "../js/scene/presets/instantiate-preset.js";
import { validatePreset } from "../js/scene/presets/validate-preset.js";
test("lists the initial composition preset family", () => {
  assert.deepEqual(
    listPresets().map(({ id }) => id),
    ["registration-frame", "geometric-plate", "title-plate"],
  );
  assert.deepEqual(
    listObjects().map(({ id }) => id),
    [
      "crop-marks",
      "double-frame",
      "center-target",
      "modular-grid",
      "film-frame",
      "paper-label",
      "perspective-grid",
      "rounded-frame",
      "notched-frame",
      "torn-paper",
    ],
  );
});
test("instantiates editable vector layers with independent parameters and palette", () => {
  const preset = getPreset("title-plate");
  const layer = instantiatePreset(preset, {
    parameters: { title: "変形", width: 1280, height: 720 },
    palette: { ink: "#ffffff" },
  });
  assert.equal(layer.type, "vector");
  assert.equal(layer.width, 1280);
  assert.equal(layer.height, 720);
  assert.equal(layer.parameters.title, "変形");
  assert.equal(layer.fill, "#ffffff");
  assert.equal(
    layer.elements.find((item) => item.role === "ink-fill").fill,
    "#ffffff",
  );
});
test("rejects malformed preset definitions", () => {
  assert.throws(
    () =>
      validatePreset({
        id: "bad",
        name: "Bad",
        elements: [{ type: "script" }],
      }),
    /unsupported preset element/i,
  );
});

test("rejects preset parameters outside their declared ranges", () => {
  assert.throws(
    () =>
      instantiatePreset(getPreset("geometric-plate"), {
        parameters: { margin: 2 },
      }),
    /below minimum/i,
  );
});
test("all built-in scene presets and objects instantiate without unresolved tokens", () => {
  for (const { id } of [...listPresets(), ...listObjects()]) {
    const layer = instantiatePreset(getPreset(id) ?? getObject(id));
    assert.ok(layer.elements.length > 0);
    for (const element of layer.elements) {
      for (const value of Object.values(element)) {
        if (typeof value === "string")
          assert.equal(value.startsWith("$"), false);
      }
    }
  }
});

test("evaluates bounded arithmetic expressions without dynamic code execution", async () => {
  const { evaluatePresetExpression } =
    await import("../js/scene/presets/evaluate-preset-expression.js");
  assert.equal(
    evaluatePresetExpression("width-2*inset", { width: 1600, inset: 72 }),
    1456,
  );
  assert.equal(
    evaluatePresetExpression("margin+innerWidth*3/8", {
      margin: 64,
      innerWidth: 1472,
    }),
    616,
  );
  assert.throws(
    () => evaluatePresetExpression("globalThis.alert(1)", {}),
    /invalid preset expression/i,
  );
});
