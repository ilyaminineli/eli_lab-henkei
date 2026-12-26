import test from "node:test";
import { testHubSceneFrameBaseline } from "./fixtures/test-hub-scene-frame-baseline.js";
import assert from "node:assert/strict";
import { testHubScenePresets } from "../js/scene/scenes/test-hub-scene-presets.js";
import {
  createTestHubGrainTexture,
  renderTestHubSceneFrame,
} from "../js/scene/render/test-hub-scene-frame.js";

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

test("all 36 scene kinds render deterministically at 16:9, 4:3, 1:1 and 9:16", () => {
  assert.equal(testHubScenePresets.length, 36);
  const formats = [
    { id: "16:9", width: 1920, height: 1080 },
    { id: "4:3", width: 1440, height: 1080 },
    { id: "1:1", width: 1080, height: 1080 },
    { id: "9:16", width: 1080, height: 1920 },
  ];
  for (const scene of testHubScenePresets) {
    for (const format of formats) {
      const first = recordingContext();
      const second = recordingContext();
      const dimensions = { width: format.width, height: format.height };
      const options = {
        timeSeconds: 3.25,
        loopSeconds: 24,
        palette: "nonbinary",
      };
      const frame = renderTestHubSceneFrame(
        first.ctx,
        scene,
        dimensions,
        options,
      );
      const repeated = renderTestHubSceneFrame(
        second.ctx,
        scene,
        dimensions,
        options,
      );
      assert.equal(frame.kind, scene.kind, scene.id + " / " + format.id);
      assert.ok(
        first.commands.length > 100,
        scene.kind + " should render the complete frame at " + format.id,
      );
      assert.equal(first.commands[0][0], "save");
      assert.equal(first.commands.at(-1)[0], "restore");
      assert.deepEqual(
        first.commands,
        second.commands,
        scene.id + " should be deterministic at " + format.id,
      );
      assert.deepEqual(frame, repeated);
    }
  }
});

test("complete frame evaluation is deterministic for identical explicit inputs", () => {
  const first = recordingContext();
  const second = recordingContext();
  const options = {
    timeSeconds: 5.125,
    loopSeconds: 24,
    palette: { accent: "#aabbcc" },
  };
  const a = renderTestHubSceneFrame(
    first.ctx,
    testHubScenePresets[0],
    { width: 1600, height: 900 },
    options,
  );
  const b = renderTestHubSceneFrame(
    second.ctx,
    testHubScenePresets[0],
    { width: 1600, height: 900 },
    options,
  );
  assert.deepEqual(first.commands, second.commands);
  assert.deepEqual(a, b);
});

test("explicit time changes temporal drawing without changing scene identity", () => {
  const early = recordingContext();
  const late = recordingContext();
  const scene = testHubScenePresets.find((item) => item.kind === "trainwindow");
  const a = renderTestHubSceneFrame(
    early.ctx,
    scene,
    { width: 1280, height: 720 },
    { timeSeconds: 1 },
  );
  const b = renderTestHubSceneFrame(
    late.ctx,
    scene,
    { width: 1280, height: 720 },
    { timeSeconds: 7 },
  );
  assert.equal(a.kind, b.kind);
  assert.notDeepEqual(early.commands, late.commands);
});

test("explicit transition overlays the previous frame with deterministic opacity", () => {
  const { ctx, commands } = recordingContext();
  const previousFrame = { marker: "previous-frame" };
  renderTestHubSceneFrame(
    ctx,
    testHubScenePresets[0],
    { width: 800, height: 450 },
    {
      timeSeconds: 0,
      transition: { previousFrame, progress: 0.25 },
    },
  );
  assert.ok(
    commands.some(
      (command) => command[0] === "drawImage" && command[1] === previousFrame,
    ),
  );
  assert.ok(
    commands.some(
      (command) =>
        command[0] === "set" &&
        command[1] === "globalAlpha" &&
        command[2] === 0.75,
    ),
  );
});

test("grain texture is optional and palette overrides are applied", () => {
  const { ctx, commands } = recordingContext();
  const grainTexture = { marker: "grain" };
  renderTestHubSceneFrame(
    ctx,
    testHubScenePresets[0],
    { width: 800, height: 450 },
    {
      palette: {
        accent: "#123456",
        sky: "#654321",
        middle: "#abcdef",
        shade: "#fedcba",
      },
      grainTexture,
    },
  );
  assert.ok(
    commands.some(
      (command) => command[0] === "drawImage" && command[1] === grainTexture,
    ),
  );
  assert.ok(
    commands.some(
      (command) =>
        command[0] === "set" &&
        command[1] === "strokeStyle" &&
        command[2] === "#12345655",
    ),
  );
  assert.ok(
    commands.some(
      (command) => command[0] === "addColorStop" && command[2] === "#654321",
    ),
  );
});

test("invalid dimensions, timing, descriptors and transitions are rejected", () => {
  const { ctx } = recordingContext();
  const scene = testHubScenePresets[0];
  assert.throws(
    () =>
      renderTestHubSceneFrame(
        ctx,
        { ...scene, kind: "missing" },
        { width: 1, height: 1 },
      ),
    /Unknown Test Hub scene kind/,
  );
  assert.throws(
    () => renderTestHubSceneFrame(ctx, scene, { width: 0, height: 1 }),
    /positive finite/,
  );
  assert.throws(
    () =>
      renderTestHubSceneFrame(
        ctx,
        scene,
        { width: 1, height: 1 },
        { timeSeconds: NaN },
      ),
    /finite/,
  );
  assert.throws(
    () =>
      renderTestHubSceneFrame(
        ctx,
        scene,
        { width: 1, height: 1 },
        { loopSeconds: 0 },
      ),
    /positive/,
  );
  assert.throws(
    () =>
      renderTestHubSceneFrame(
        ctx,
        scene,
        { width: 1, height: 1 },
        { transition: { progress: 0.5 } },
      ),
    /previous frame/,
  );
});

test("source emulsion texture is generated deterministically through an injected canvas factory", () => {
  const makeCanvas = () => {
    let stored;
    const canvas = {
      width: 0,
      height: 0,
      getContext() {
        return {
          createImageData(width, height) {
            return {
              width,
              height,
              data: new Uint8ClampedArray(width * height * 4),
            };
          },
          putImageData(imageData, x, y) {
            stored = { imageData, x, y };
          },
        };
      },
      get stored() {
        return stored;
      },
    };
    return canvas;
  };
  const first = createTestHubGrainTexture(makeCanvas);
  const second = createTestHubGrainTexture(makeCanvas);
  const alternate = createTestHubGrainTexture(makeCanvas, 7);
  assert.equal(first.width, 320);
  assert.equal(first.height, 180);
  assert.deepEqual(first.stored, second.stored);
  assert.notDeepEqual(
    first.stored.imageData.data,
    alternate.stored.imageData.data,
  );
  assert.equal(first.stored.imageData.data[3], 255);
  assert.throws(() => createTestHubGrainTexture(), /canvas factory/);
  assert.throws(
    () => createTestHubGrainTexture(makeCanvas, -1),
    /unsigned 32-bit/,
  );
});

test("registered semantic palettes resolve into the scene-frame color roles", () => {
  const { ctx, commands } = recordingContext();
  renderTestHubSceneFrame(
    ctx,
    testHubScenePresets[0],
    { width: 800, height: 450 },
    {
      palette: "nonbinary",
    },
  );
  assert.ok(
    commands.some(
      (command) =>
        command[0] === "set" &&
        command[1] === "strokeStyle" &&
        command[2] === "#FCF43455",
    ),
  );
  assert.ok(
    commands.some(
      (command) => command[0] === "addColorStop" && command[2] === "#09080D",
    ),
  );
  assert.throws(
    () =>
      renderTestHubSceneFrame(
        ctx,
        testHubScenePresets[0],
        { width: 800, height: 450 },
        {
          palette: "missing-palette",
        },
      ),
    /Unknown Test Hub palette/,
  );
});

function frameTraceHash(commands) {
  const serialized = JSON.stringify(commands);
  let hash = 2166136261;
  for (let i = 0; i < serialized.length; i++) {
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

test("all 36 Test Hub scene frames match the captured source baseline at four ratios", () => {
  const formats = [
    { id: "16:9", width: 1920, height: 1080 },
    { id: "4:3", width: 1440, height: 1080 },
    { id: "1:1", width: 1080, height: 1080 },
    { id: "9:16", width: 1080, height: 1920 },
  ];
  assert.equal(Object.keys(testHubSceneFrameBaseline).length, 144);
  for (const scene of testHubScenePresets) {
    for (const format of formats) {
      const { ctx, commands } = recordingContext();
      renderTestHubSceneFrame(
        ctx,
        scene,
        { width: format.width, height: format.height },
        { timeSeconds: 3.25, loopSeconds: 24, palette: "nonbinary" },
      );
      const key = scene.id + "|" + format.id;
      assert.equal(
        frameTraceHash(commands),
        testHubSceneFrameBaseline[key],
        "Source frame changed: " + key,
      );
    }
  }
});

test("Test Hub analogue effects are registered and have a serializable project preset", async () => {
  const { createTestHubAnalogueEffectRegistry } =
    await import("../js/render/effects/canvas2d/test-hub-analogue-effects.js");
  const { TEST_HUB_SCENE_EFFECT_STACK } =
    await import("../js/render/presets/test-hub-scene-effects.js");
  const registry = createTestHubAnalogueEffectRegistry();
  assert.deepEqual(
    TEST_HUB_SCENE_EFFECT_STACK.map((effect) => [effect.type, effect.stage]),
    [
      ["gate-weave", "pre-composition"],
      ["optical-haze", "underlay"],
      ["registration-drift", "underlay"],
      ["scanlines", "post-composition"],
      ["screen-reflection", "post-composition"],
      ["dust-scratches", "finish"],
      ["light-leak", "finish"],
      ["film-grain", "finish"],
      ["paper-veil", "finish"],
      ["halation", "finish"],
      ["vignette", "finish"],
      ["frame-edge", "finish"],
      ["exposure-line", "finish"],
    ],
  );
  assert.deepEqual(
    [...registry.list()].sort(),
    TEST_HUB_SCENE_EFFECT_STACK.map((effect) => effect.type).sort(),
  );
  assert.ok(TEST_HUB_SCENE_EFFECT_STACK.every((effect) => effect.parameters));
});

test("CRT scanline and reflection effects execute in the post-composition stage", async () => {
  const { createTestHubAnalogueEffectRegistry } =
    await import("../js/render/effects/canvas2d/test-hub-analogue-effects.js");
  const { renderEffectStack } =
    await import("../js/render/effects/render-effect-stack.js");
  const { ctx, commands } = recordingContext();
  const applied = renderEffectStack({
    surface: ctx,
    registry: createTestHubAnalogueEffectRegistry(),
    context: {
      backend: "canvas2d",
      width: 800,
      height: 450,
      phase: Math.PI / 2,
      progress: 0.25,
      palette: { accent: "#ffffff" },
    },
    stage: "post-composition",
    effects: [
      {
        id: "crt-scan",
        type: "scanlines",
        stage: "post-composition",
        order: 10,
      },
      {
        id: "glass-reflection",
        type: "screen-reflection",
        stage: "post-composition",
        order: 20,
      },
      {
        id: "disabled-scan",
        type: "scanlines",
        stage: "post-composition",
        enabled: false,
        order: 30,
      },
    ],
  });
  assert.deepEqual(applied, ["crt-scan", "glass-reflection"]);
  assert.ok(
    commands.some((command) => command[0] === "fillRect" && command[4] === 1),
  );
  assert.ok(commands.some((command) => command[0] === "createLinearGradient"));
});

test("exposure line and halation execute as deterministic finish effects", async () => {
  const { createTestHubAnalogueEffectRegistry } =
    await import("../js/render/effects/canvas2d/test-hub-analogue-effects.js");
  const { renderEffectStack } =
    await import("../js/render/effects/render-effect-stack.js");
  const { ctx, commands } = recordingContext();
  const applied = renderEffectStack({
    surface: ctx,
    registry: createTestHubAnalogueEffectRegistry(),
    context: {
      backend: "canvas2d",
      width: 800,
      height: 450,
      phase: Math.PI,
      progress: 0.5,
      palette: { accent: "#ffffff" },
    },
    stage: "finish",
    effects: [
      { id: "exposure", type: "exposure-line", stage: "finish", order: 10 },
      { id: "halation", type: "halation", stage: "finish", order: 20 },
    ],
  });
  assert.deepEqual(applied, ["exposure", "halation"]);
  assert.ok(
    commands.some((command) => command[0] === "fillRect" && command[4] === 1),
  );
  assert.ok(commands.some((command) => command[0] === "createRadialGradient"));
});

test("scene color alpha helpers preserve CSS functional accent overrides across finish effects", () => {
  const { ctx } = recordingContext();
  assert.doesNotThrow(() =>
    renderTestHubSceneFrame(
      ctx,
      testHubScenePresets[0],
      { width: 1920, height: 1080 },
      {
        palette: {
          accent: "rgba(20, 180, 140, 0.4)",
          background: "#090b0a",
          glow: "#17201a",
          shade: "#101511",
        },
      },
    ),
  );
});
