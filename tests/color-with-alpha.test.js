import test from "node:test";
import assert from "node:assert/strict";
import { withAlpha } from "../js/render/color/with-alpha.js";
import { testHubScenePresets } from "../js/scene/scenes/test-hub-scene-presets.js";
import { renderTestHubSceneArchitecture } from "../js/scene/render/test-hub-scene-architecture.js";
import { renderTestHubSceneFrame } from "../js/scene/render/test-hub-scene-frame.js";

function recordingContext() {
  const commands = [];
  const gradient = {
    addColorStop: (...args) => commands.push(["addColorStop", ...args]),
  };
  const ctx = new Proxy(
    {},
    {
      get(target, key) {
        if (key in target) return target[key];
        return (...args) => {
          commands.push([String(key), ...args]);
          if (
            String(key).startsWith("create") &&
            String(key).endsWith("Gradient")
          )
            return gradient;
        };
      },
      set(target, key, value) {
        target[key] = value;
        commands.push(["set", String(key), value]);
        return true;
      },
    },
  );
  return { ctx, commands };
}

test("composes an additional alpha multiplier without discarding authored CSS alpha", () => {
  assert.equal(
    withAlpha("rgba(20, 180, 140, 0.4)", "28"),
    "rgba(20, 180, 140, 0.06275)",
  );
  assert.equal(withAlpha("#14b48c", "28"), "#14b48c28");
  assert.equal(withAlpha("#14b48c80", "80"), "rgba(20, 180, 140, 0.25196)");
  assert.equal(
    withAlpha("hsla(160, 80%, 40%, 0.5)", "80"),
    "rgba(20, 184, 129, 0.25098)",
  );
});

test("supports modern slash-alpha CSS color notation and named colors", () => {
  assert.equal(
    withAlpha("rgb(20 180 140 / 40%)", "ff"),
    "rgba(20, 180, 140, 0.4)",
  );
  assert.equal(withAlpha("red", "80"), "rgba(255, 0, 0, 0.50196)");
});

test("Test Hub scene architecture renders with translucent CSS accent colors", () => {
  const { ctx, commands } = recordingContext();
  renderTestHubSceneArchitecture(
    ctx,
    { ...testHubScenePresets[0], accent: "rgba(20, 180, 140, 0.4)" },
    { width: 800, height: 450 },
    { timeSeconds: 1.5, loopSeconds: 24, progress: 0.25 },
  );
  const colorValues = commands
    .flat(Infinity)
    .filter((value) => typeof value === "string" && value.startsWith("rgba("));
  assert.ok(colorValues.length > 0);
  assert.ok(
    colorValues.every((value) => /^rgba\([^)]*\)$/.test(value)),
    colorValues.join("; "),
  );
});

test("full scene rendering keeps analogue effect gradient stops valid for rgba accents", () => {
  const { ctx, commands } = recordingContext();
  const accent = "rgba(20, 180, 140, 0.4)";
  const descriptor = {
    ...testHubScenePresets.find((scene) => scene.kind === "archive"),
    accent,
  };
  renderTestHubSceneFrame(
    ctx,
    descriptor,
    { width: 800, height: 450 },
    {
      palette: {
        accent,
        background: "#101412",
        glow: "#171a17",
        shade: "#090c0b",
      },
    },
  );
  const rgbaStops = commands
    .filter((command) => command[0] === "addColorStop")
    .map((command) => command[2])
    .filter((value) => typeof value === "string" && value.startsWith("rgba("));
  assert.ok(rgbaStops.length > 0);
  assert.ok(
    rgbaStops.every(
      (value) => value.startsWith("rgba(") && value.endsWith(")"),
    ),
    rgbaStops.join("; "),
  );
});
