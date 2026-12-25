import test from "node:test";
import assert from "node:assert/strict";
import { getPreset, listPresets } from "../js/scene/presets/list-presets.js";
import { instantiatePreset } from "../js/scene/presets/instantiate-preset.js";
import { validatePreset } from "../js/scene/presets/validate-preset.js";
test("lists the initial composition preset family", () => {
  assert.deepEqual(listPresets().map(({ id }) => id), [
    "registration-frame", "geometric-plate", "title-plate"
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
