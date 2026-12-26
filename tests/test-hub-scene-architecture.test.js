import test from "node:test";
import assert from "node:assert/strict";
import { testHubScenePresets } from "../js/scene/scenes/test-hub-scene-presets.js";
import { renderTestHubSceneArchitecture } from "../js/scene/render/test-hub-scene-architecture.js";

function createRecordingContext() {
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
        commands.push([
          "set",
          String(key),
          value === gradient ? "[gradient]" : value,
        ]);
        return true;
      },
    },
  );
  return { ctx, commands };
}

test("all 36 original scene kinds render at landscape, 4:3 and portrait dimensions", () => {
  assert.equal(testHubScenePresets.length, 36);
  for (const scene of testHubScenePresets) {
    for (const dimensions of [
      { width: 1920, height: 1080 },
      { width: 1440, height: 1080 },
      { width: 1080, height: 1920 },
    ]) {
      const { ctx, commands } = createRecordingContext();
      renderTestHubSceneArchitecture(ctx, scene, dimensions, {
        timeSeconds: 2.25,
        progress: 0.375,
        gate: 1.25,
      });
      assert.ok(commands.length > 5, scene.kind + " should draw geometry");
      assert.equal(commands[0][0], "save");
      assert.equal(commands.at(-1)[0], "restore");
    }
  }
});

test("scene architecture evaluation is deterministic for identical inputs", () => {
  const scene = testHubScenePresets[0];
  const first = createRecordingContext();
  const second = createRecordingContext();
  const options = { timeSeconds: 3.5, progress: 0.5, gate: -0.75 };
  renderTestHubSceneArchitecture(
    first.ctx,
    scene,
    { width: 1600, height: 900 },
    options,
  );
  renderTestHubSceneArchitecture(
    second.ctx,
    scene,
    { width: 1600, height: 900 },
    options,
  );
  assert.deepEqual(first.commands, second.commands);
});

test("invalid scene descriptors and dimensions are rejected", () => {
  const { ctx } = createRecordingContext();
  assert.throws(
    () =>
      renderTestHubSceneArchitecture(
        ctx,
        { kind: "missing", accent: "#fff" },
        { width: 1, height: 1 },
      ),
    /Unknown Test Hub scene kind/,
  );
  assert.throws(
    () =>
      renderTestHubSceneArchitecture(ctx, testHubScenePresets[0], {
        width: 0,
        height: 1,
      }),
    /positive finite/,
  );
  assert.throws(
    () =>
      renderTestHubSceneArchitecture(
        ctx,
        testHubScenePresets[0],
        { width: 1, height: 1 },
        { timeSeconds: NaN },
      ),
    /must be finite/,
  );
});
