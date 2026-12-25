import test from "node:test";
import assert from "node:assert/strict";
import { getPreset, listPresets } from "../js/scene/presets/list-presets.js";
import { instantiatePreset } from "../js/scene/presets/instantiate-preset.js";
import { validatePreset } from "../js/scene/presets/validate-preset.js";
test("lists the initial composition preset family", () => {
  assert.deepEqual(listPresets().map(({ id }) => id), [
    "registration-frame", "geometric-plate", "title-plate",
    "crop-marks", "double-frame", "center-target", "modular-grid",
    "film-frame", "paper-label", "perspective-grid"
  ]);
});
test("instantiates editable vector layers with independent parameters and palette", () => {
  const preset = getPreset("title-plate");
  const layer = instantiatePreset(preset, {
    parameters: { title: "変形", width: 1280, height: 720 },
    palette: { ink: "#ffffff" }
  });
  assert.equal(layer.type, "vector");
  assert.equal(layer.width, 1280);
  assert.equal(layer.height, 720);
  assert.equal(layer.parameters.title, "変形");
  assert.equal(layer.fill, "#ffffff");
  assert.equal(layer.elements.find((item) => item.role === "ink-fill").fill, "#ffffff");
});
test("rejects malformed preset definitions", () => {
  assert.throws(() => validatePreset({ id: "bad", name: "Bad", elements: [{ type: "script" }] }), /unsupported preset element/i);
});

test("rejects preset parameters outside their declared ranges", () => {
  assert.throws(() => instantiatePreset(getPreset("geometric-plate"), {
    parameters: { margin: 2 }
  }), /below minimum/i);
});
test("all built-in presets instantiate without unresolved parameter tokens", () => {
  for (const { id } of listPresets()) {
    const layer = instantiatePreset(getPreset(id));
    assert.ok(layer.elements.length > 0);
    for (const element of layer.elements) {
      for (const value of Object.values(element)) {
        if (typeof value === "string") assert.equal(value.startsWith("$"), false);
      }
    }
  }
});
