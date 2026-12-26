import test from "node:test";
import assert from "node:assert/strict";
import { getPreset } from "../js/scene/presets/list-presets.js";
import { instantiatePreset } from "../js/scene/presets/instantiate-preset.js";
import { updatePresetLayer } from "../js/scene/presets/update-preset-layer.js";
test("updates a preset parameter without changing layer identity or placement", () => {
  const preset = getPreset("title-plate");
  const layer = instantiatePreset(preset, { x: 120, y: 80 });
  const next = updatePresetLayer(layer, preset, {
    parameters: { title: "変形" },
  });
  assert.equal(next.id, layer.id);
  assert.equal(next.x, 120);
  assert.equal(next.y, 80);
  assert.equal(next.parameters.title, "変形");
  assert.equal(layer.parameters.title, "UNTITLED");
});
test("updates palette roles while preserving the vector layer", () => {
  const preset = getPreset("geometric-plate");
  const layer = instantiatePreset(preset);
  const next = updatePresetLayer(layer, preset, {
    palette: { accent: "#ffffff" },
  });
  assert.equal(next.palette.accent, "#ffffff");
  assert.equal(next.fill, layer.fill);
});
