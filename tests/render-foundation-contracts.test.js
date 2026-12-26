import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { evaluateProjectFrame } from "../js/core/timeline/evaluate-project-frame.js";
import { createRenderContext } from "../js/render/core/create-render-context.js";
import { createRenderEffectDescriptor } from "../js/render/effects/create-render-effect-descriptor.js";
import { normalizeRenderEffectStack } from "../js/render/effects/normalize-render-effect-stack.js";

function frameContext() {
  const project = createProject({
    settings: { width: 1280, height: 720, fps: 24 },
  });
  project.timeline.durationFrames = 240;
  project.scenes = [
    createScene({ width: 1280, height: 720, name: "Render test" }),
  ];
  return evaluateProjectFrame(project, { frame: 36 });
}

test("render context wraps canonical frame timing and freezes palette/backend inputs", () => {
  const palette = { background: "#090b0a", accent: "#d6f36a" };
  const frame = frameContext();
  const context = createRenderContext(frame, {
    backend: "canvas2d",
    seed: 42,
    palette,
    outputScale: 2,
    sourceId: "test-hub",
  });
  assert.equal(context.frameContext.frame, 36);
  assert.equal(context.timeSeconds, 1.5);
  assert.equal(context.fps, 24);
  assert.equal(context.width, 1280);
  assert.equal(context.aspectRatio, 16 / 9);
  assert.equal(context.backend, "canvas2d");
  assert.equal(context.seed, 42);
  assert.equal(context.outputScale, 2);
  assert.equal(context.sourceId, "test-hub");
  assert.equal(Object.isFrozen(context), true);
  assert.equal(Object.isFrozen(context.palette), true);
  assert.notEqual(context.palette, palette);
  assert.equal(Object.isFrozen(palette), false);
  assert.throws(() => {
    context.palette.accent = "#000000";
  }, TypeError);
});

test("render context rejects invalid timebase, dimensions, backend and seed", () => {
  const frame = frameContext();
  assert.throws(() => createRenderContext(null), /canonical project frame/);
  assert.throws(() => createRenderContext({ ...frame, fps: 0 }), /FPS/);
  assert.throws(
    () => createRenderContext({ ...frame, frame: 240 }),
    /inside its duration/,
  );
  assert.throws(
    () => createRenderContext({ ...frame, width: 0 }),
    /dimensions/,
  );
  assert.throws(
    () => createRenderContext({ ...frame, timeSeconds: -0.1 }),
    /non-negative/,
  );
  assert.throws(
    () => createRenderContext({ ...frame, aspectRatio: 1 }),
    /aspect ratio/,
  );
  assert.throws(() => createRenderContext(frame, { backend: "" }), /backend/);
  assert.throws(
    () => createRenderContext(frame, { seed: -1 }),
    /unsigned 32-bit/,
  );
  assert.throws(
    () => createRenderContext(frame, { outputScale: 0 }),
    /outputScale/,
  );
  assert.throws(
    () => createRenderContext(frame, { palette: { accent: 42 } }),
    /color string/,
  );
});

test("effect descriptors are versioned, JSON-compatible, cloned and immutable", () => {
  const parameters = {
    amount: 0.08,
    blend: "soft-light",
    drift: { x: 0.5, y: 0.25 },
    curve: [0, 0.4, 1],
  };
  const effect = createRenderEffectDescriptor({
    id: "grain-main",
    type: "film-grain",
    version: 1,
    enabled: true,
    order: 20,
    seed: 123,
    stage: "finish",
    parameters,
  });
  assert.deepEqual(effect, {
    id: "grain-main",
    type: "film-grain",
    version: 1,
    enabled: true,
    order: 20,
    seed: 123,
    stage: "finish",
    parameters,
  });
  assert.notEqual(effect.parameters, parameters);
  assert.notEqual(effect.parameters.drift, parameters.drift);
  assert.equal(Object.isFrozen(effect.parameters.drift), true);
  assert.equal(Object.isFrozen(effect.parameters.curve), true);
  assert.equal(Object.isFrozen(parameters), false);
});

test("effect descriptors reject invalid identifiers, versions and non-JSON parameters", () => {
  assert.throws(() => createRenderEffectDescriptor(), /id/);
  assert.throws(
    () => createRenderEffectDescriptor({ id: "x", type: "Film Grain" }),
    /kebab-case/,
  );
  assert.throws(
    () =>
      createRenderEffectDescriptor({ id: "x", type: "film-grain", version: 0 }),
    /positive integer/,
  );
  assert.throws(
    () =>
      createRenderEffectDescriptor({ id: "x", type: "film-grain", seed: -1 }),
    /unsigned 32-bit/,
  );
  assert.throws(
    () =>
      createRenderEffectDescriptor({
        id: "x",
        type: "film-grain",
        parameters: { amount: Infinity },
      }),
    /finite numbers/,
  );
  assert.throws(
    () =>
      createRenderEffectDescriptor({
        id: "x",
        type: "film-grain",
        parameters: { callback() {} },
      }),
    /JSON-compatible/,
  );
  assert.throws(
    () =>
      createRenderEffectDescriptor({
        id: "x",
        type: "film-grain",
        parameters: [],
      }),
    /plain object/,
  );
});

test("effect stacks sort by order and preserve authored order for ties", () => {
  const stack = normalizeRenderEffectStack([
    { id: "scratch", type: "film-scratches", order: 20 },
    { id: "grain", type: "film-grain", order: 10 },
    { id: "dust-a", type: "film-dust", order: 20 },
    { id: "disabled", type: "vignette", enabled: false, order: 30 },
  ]);
  assert.deepEqual(
    stack.map((effect) => effect.id),
    ["grain", "scratch", "dust-a", "disabled"],
  );
  assert.equal(stack[3].enabled, false);
  assert.equal(Object.isFrozen(stack), true);
  assert.equal(stack.every(Object.isFrozen), true);
  assert.throws(
    () =>
      normalizeRenderEffectStack([
        { id: "same", type: "film-grain" },
        { id: "same", type: "film-dust" },
      ]),
    /Duplicate render effect id/,
  );
  assert.throws(() => normalizeRenderEffectStack({}), /must be an array/);
});

test("loop phase and time are deterministic, wrapped and offset-aware", async () => {
  const { loopPhase, loopTimeSeconds } =
    await import("../js/render/core/deterministic-time.js");
  assert.equal(loopPhase(25, 24), 1 / 24);
  assert.equal(loopPhase(1, 24, -2), 23 / 24);
  assert.equal(loopTimeSeconds(25, 24), 1);
  assert.throws(() => loopPhase(0, 0), /positive/);
  assert.throws(() => loopPhase(NaN, 24), /finite/);
});

test("easing functions clamp progress and reject unknown names", async () => {
  const { evaluateEasing } =
    await import("../js/render/core/deterministic-time.js");
  assert.equal(evaluateEasing("linear", -1), 0);
  assert.equal(evaluateEasing("linear", 2), 1);
  assert.equal(evaluateEasing("smoothstep", 0.5), 0.5);
  assert.equal(evaluateEasing("easeInOut", 0.5), 0.5);
  assert.throws(() => evaluateEasing("missing", 0.5), /Unknown easing/);
});

test("seeded random streams and derived seeds are repeatable and isolated", async () => {
  const { createSeededRandom, deriveSeed } =
    await import("../js/render/core/seeded-random.js");
  const a = createSeededRandom(123);
  const b = createSeededRandom(123);
  const valuesA = [a(), a(), a(), a()];
  const valuesB = [b(), b(), b(), b()];
  assert.deepEqual(valuesA, valuesB);
  assert.ok(valuesA.every((value) => value >= 0 && value < 1));
  assert.notEqual(deriveSeed(123, "grain"), deriveSeed(123, "dust"));
  assert.equal(deriveSeed(123, "grain"), deriveSeed(123, "grain"));
  assert.throws(() => createSeededRandom(-1), /unsigned 32-bit/);
});

test("effect registry executes enabled effects in stable order with explicit context and seed", async () => {
  const { createRenderEffectRegistry } =
    await import("../js/render/effects/create-render-effect-registry.js");
  const { renderEffectStack } =
    await import("../js/render/effects/render-effect-stack.js");
  const calls = [];
  const registry = createRenderEffectRegistry([
    {
      type: "test-grain",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        if (!Number.isFinite(parameters.amount)) throw new TypeError("amount");
        return parameters;
      },
      render(input) {
        calls.push(input);
      },
    },
  ]);
  const surface = {};
  const context = {
    backend: "canvas2d",
    seed: 77,
    frame: 12,
    timeSeconds: 0.5,
  };
  const applied = renderEffectStack({
    surface,
    context,
    registry,
    effects: [
      {
        id: "late",
        type: "test-grain",
        order: 20,
        seed: 4,
        parameters: { amount: 0.2 },
      },
      {
        id: "disabled",
        type: "test-grain",
        enabled: false,
        order: 15,
        parameters: { amount: 0.1 },
      },
      {
        id: "early",
        type: "test-grain",
        order: 10,
        parameters: { amount: 0.3 },
      },
    ],
  });
  assert.deepEqual(applied, ["early", "late"]);
  assert.deepEqual(
    calls.map((call) => call.seed),
    [77, 4],
  );
  assert.ok(
    calls.every((call) => call.surface === surface && call.context === context),
  );
  assert.equal(Object.isFrozen(applied), true);
});

test("effect executor rejects missing renderers, versions, backends and async effects", async () => {
  const { createRenderEffectRegistry } =
    await import("../js/render/effects/create-render-effect-registry.js");
  const { renderEffectStack } =
    await import("../js/render/effects/render-effect-stack.js");
  const context = { backend: "svg", seed: 1 };
  const surface = {};
  const baseEffect = { id: "x", type: "test-effect" };
  const registry = createRenderEffectRegistry([
    { type: "test-effect", backends: ["canvas2d"], render() {} },
  ]);
  assert.throws(
    () =>
      renderEffectStack({ surface, context, registry, effects: [baseEffect] }),
    /does not support render backend/,
  );
  assert.throws(
    () =>
      renderEffectStack({
        surface,
        context: { backend: "canvas2d" },
        registry,
        effects: [{ ...baseEffect, version: 2 }],
      }),
    /Unsupported .* version/,
  );
  assert.throws(
    () =>
      renderEffectStack({
        surface,
        context: { backend: "canvas2d" },
        registry: createRenderEffectRegistry([]),
        effects: [baseEffect],
      }),
    /No renderer registered/,
  );
  const asyncRegistry = createRenderEffectRegistry([
    { type: "test-effect", backends: ["canvas2d"], render: async () => {} },
  ]);
  assert.throws(
    () =>
      renderEffectStack({
        surface,
        context: { backend: "canvas2d", seed: 1 },
        registry: asyncRegistry,
        effects: [baseEffect],
      }),
    /synchronous/,
  );
});

test("effect stages are explicit, validated and ordered before local effect order", () => {
  const staged = normalizeRenderEffectStack([
    { id: "late-finish", type: "film-grain", stage: "finish", order: 1 },
    { id: "underlay", type: "haze", stage: "underlay", order: 90 },
    { id: "early-finish", type: "vignette", stage: "finish", order: 0 },
    { id: "transition", type: "dissolve", stage: "transition", order: 0 },
  ]);
  assert.deepEqual(
    staged.map((effect) => effect.id),
    ["underlay", "early-finish", "late-finish", "transition"],
  );
  assert.equal(
    createRenderEffectDescriptor({ id: "default", type: "grain" }).stage,
    "finish",
  );
  assert.throws(
    () =>
      createRenderEffectDescriptor({
        id: "bad-stage",
        type: "grain",
        stage: "middle",
      }),
    /Render effect stage/,
  );
});

test("effect executor filters by stage and passes runtime resources without serializing them", async () => {
  const { createRenderEffectRegistry } =
    await import("../js/render/effects/create-render-effect-registry.js");
  const { renderEffectStack } =
    await import("../js/render/effects/render-effect-stack.js");
  const calls = [];
  const texture = { marker: "runtime-texture" };
  const registry = createRenderEffectRegistry([
    {
      type: "test-stage-effect",
      backends: ["canvas2d"],
      render(input) {
        calls.push(input);
      },
    },
  ]);
  const effects = [
    { id: "before", type: "test-stage-effect", stage: "pre-composition" },
    { id: "finish", type: "test-stage-effect", stage: "finish" },
  ];
  const surface = {};
  const context = { backend: "canvas2d", seed: 2 };
  assert.deepEqual(
    renderEffectStack({
      surface,
      context,
      registry,
      effects,
      stage: "finish",
      resources: { texture },
    }),
    ["finish"],
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].resources.texture, texture);
  assert.throws(
    () =>
      renderEffectStack({
        surface,
        context,
        registry,
        effects,
        stage: "missing",
      }),
    /Unknown render effect stage/,
  );
});

test("render effect executor rejects non-object runtime resources", async () => {
  const { createRenderEffectRegistry } =
    await import("../js/render/effects/create-render-effect-registry.js");
  const { renderEffectStack } =
    await import("../js/render/effects/render-effect-stack.js");
  const registry = createRenderEffectRegistry([
    { type: "test", backends: ["canvas2d"], render() {} },
  ]);
  assert.throws(
    () =>
      renderEffectStack({
        surface: {},
        context: { backend: "canvas2d" },
        registry,
        effects: [{ id: "a", type: "test" }],
        resources: [],
      }),
    /resources must be an object/,
  );
});
