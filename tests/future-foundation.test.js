import test from "node:test";
import assert from "node:assert/strict";
import { createMediaRegistry } from "../js/core/media/create-media-registry.js";
import {
  createRational,
  addRational,
  subtractRational,
  multiplyRational,
  divideRational,
  compareRational,
  rationalToNumber,
  createFrameRate,
  frameToTime,
  timeToFrame,
  formatRationalTime,
} from "../js/core/time/rational-time.js";
import {
  createCoordinateSpace,
  fitCoordinateSpace,
} from "../js/scene/coordinates/coordinate-space.js";
import {
  createEffectStack,
  updateEffectStack,
  reorderEffectStack,
  createEffectRegistry,
  resolveEffectStack,
} from "../js/scene/effects/effect-stack.js";
import { createRendererRegistry } from "../js/rendering/renderer-registry.js";
import { createJobRunner } from "../js/core/jobs/create-job-runner.js";

test("media registry identifies common media families and supports extensions", () => {
  const registry = createMediaRegistry();
  assert.equal(
    registry.identify({ mimeType: "image/png" }).descriptor.kind,
    "image",
  );
  assert.equal(
    registry.identify({ extension: ".SVG" }).descriptor.id,
    "svg-vector",
  );
  assert.equal(
    registry.identify({ mimeType: "image/png", extension: "svg" }).confidence,
    "mismatch",
  );
  assert.equal(
    registry.identify({
      mimeType: "application/octet-stream",
      extension: "png",
    }).confidence,
    "extension",
  );
  assert.equal(
    registry.identify({ mimeType: "video/webm" }).descriptor.kind,
    "video",
  );
  assert.equal(
    registry.identify({ extension: "woff2" }).descriptor.kind,
    "font",
  );
  assert.equal(
    registry.identify({ mimeType: "application/x-unknown" }).descriptor,
    null,
  );
  const remove = registry.register({
    id: "custom-raw",
    kind: "generated",
    mimeTypes: ["application/x-henkei"],
    capabilities: ["preview"],
  });
  assert.equal(
    registry.resolve({ mimeType: "application/x-henkei" }).id,
    "custom-raw",
  );
  assert.throws(
    () =>
      registry.register({
        id: "custom-raw",
        kind: "generated",
        mimeTypes: ["application/x-henkei"],
      }),
    /already registered/i,
  );
  remove();
  assert.equal(registry.resolve({ mimeType: "application/x-henkei" }), null);
});

test("rational time arithmetic stays exact for fractional frame rates", () => {
  const ntsc = createFrameRate(30000, 1001);
  assert.deepEqual(ntsc, { numerator: 30000, denominator: 1001 });
  const elapsed = frameToTime(108000, ntsc);
  assert.deepEqual(elapsed, { numerator: 18018, denominator: 5 });
  assert.equal(rationalToNumber(elapsed), 3603.6);
  assert.equal(formatRationalTime(createRational(12345, 1000), 4), "12.345");
  const sum = addRational(createRational(1, 3), createRational(1, 6));
  assert.deepEqual(sum, { numerator: 1, denominator: 2 });
  assert.deepEqual(subtractRational(sum, createRational(1, 3)), {
    numerator: 1,
    denominator: 6,
  });
  assert.deepEqual(
    multiplyRational(createRational(3, 4), createRational(2, 3)),
    { numerator: 1, denominator: 2 },
  );
  assert.deepEqual(divideRational(createRational(3, 4), createRational(2, 3)), {
    numerator: 9,
    denominator: 8,
  });
  assert.equal(compareRational(createRational(1, 3), createRational(2, 6)), 0);
  const max = Number.MAX_SAFE_INTEGER;
  assert.deepEqual(
    addRational(createRational(1, max), createRational(1, max)),
    { numerator: 2, denominator: max },
  );
  assert.equal(
    compareRational(createRational(1, max), createRational(1, max - 1)),
    -1,
  );
  assert.equal(timeToFrame(frameToTime(123456, ntsc), ntsc), 123456);
  assert.equal(
    timeToFrame(createRational(1, 10), createFrameRate(24), {
      rounding: "floor",
    }),
    2,
  );
  assert.equal(
    timeToFrame(createRational(1, 10), createFrameRate(24), {
      rounding: "ceil",
    }),
    3,
  );
  assert.equal(
    timeToFrame(createRational(-1, 10), createFrameRate(24), {
      rounding: "floor",
    }),
    -3,
  );
  assert.equal(
    timeToFrame(createRational(-1, 10), createFrameRate(24), {
      rounding: "nearest",
    }),
    -2,
  );
  assert.throws(() => createRational(1, 0), /zero/i);
  assert.throws(() => createFrameRate(0), /positive/i);
});

test("composition coordinate spaces convert points and rectangles proportionally", () => {
  const document = createCoordinateSpace({
    id: "document",
    width: 1920,
    height: 1080,
  });
  const preview = createCoordinateSpace({
    id: "preview",
    width: 960,
    height: 540,
    originX: 20,
    originY: 10,
  });
  assert.deepEqual(document.convertPoint({ x: 960, y: 540 }, preview), {
    x: 500,
    y: 280,
  });
  assert.deepEqual(
    document.convertRect({ x: 100, y: 50, width: 400, height: 200 }, preview),
    { x: 70, y: 35, width: 200, height: 100 },
  );
  assert.deepEqual(
    document.convertRect({ x: 100, y: 50, width: 0, height: 0 }, preview),
    { x: 70, y: 35, width: 0, height: 0 },
  );
  const contain = fitCoordinateSpace(
    document,
    createCoordinateSpace({ id: "square", width: 1000, height: 1000 }),
    { mode: "contain" },
  );
  assert.equal(contain.width, 1000);
  assert.equal(contain.height, 562.5);
  assert.equal(contain.offsetY, 218.75);
  assert.throws(
    () => createCoordinateSpace({ id: "bad", width: 0, height: 10 }),
    /positive/i,
  );
});

test("effect stacks are immutable, reorderable and resolve only enabled registered effects", () => {
  const stack = createEffectStack([
    { id: "blur-1", type: "blur", parameters: { radius: 8 } },
    { id: "grain-1", type: "grain", enabled: false },
    { id: "shadow-1", type: "shadow", opacity: 0.5 },
  ]);
  const registry = createEffectRegistry();
  registry.register({
    type: "blur",
    normalizeParameters: (params) => ({
      radius: Math.max(0, Number(params.radius)),
    }),
    getBounds: (params) => ({ expansion: params.radius * 2 }),
  });
  registry.register({ type: "shadow", getBounds: () => ({ expansion: 12 }) });
  const resolved = resolveEffectStack(stack, registry);
  assert.equal(resolved.length, 2);
  assert.deepEqual(resolved[0].bounds, { expansion: 16 });
  assert.equal(resolved[1].type, "shadow");
  const changed = updateEffectStack(stack, "blur-1", {
    enabled: false,
    parameters: { radius: 12 },
  });
  assert.equal(stack[0].enabled, true);
  assert.equal(changed[0].parameters.radius, 12);
  assert.deepEqual(
    reorderEffectStack(stack, "shadow-1", 0).map((item) => item.id),
    ["shadow-1", "blur-1", "grain-1"],
  );
  assert.throws(
    () =>
      createEffectStack([
        { id: "same", type: "blur" },
        { id: "same", type: "grain" },
      ]),
    /unique/i,
  );
});

test("renderer registry selects the highest-priority compatible renderer and explains fallback", () => {
  const registry = createRendererRegistry();
  registry.register({
    id: "raster-fallback",
    priority: 1,
    mediaKinds: ["image"],
    features: ["basic"],
    canRender: (request) => request.kind === "image",
    render: () => "raster",
  });
  registry.register({
    id: "svg-native",
    priority: 10,
    mediaKinds: ["vector"],
    features: ["paths"],
    canRender: (request) =>
      request.kind === "vector" && request.hasPath !== false,
    render: () => "svg",
  });
  assert.equal(registry.resolve({ kind: "vector" }).id, "svg-native");
  assert.equal(registry.resolve({ kind: "image" }).id, "raster-fallback");
  const report = registry.explain({ kind: "audio" });
  assert.equal(report.selected, null);
  assert.equal(report.fallbackRequired, true);
  registry.register({
    id: "broken-predicate",
    priority: 100,
    canRender: () => {
      throw new Error("capability probe failed");
    },
    render: () => null,
  });
  assert.equal(registry.resolve({ kind: "audio" }), null);
  assert.equal(
    registry
      .explain({ kind: "audio" })
      .candidates.find((item) => item.id === "broken-predicate").error,
    "capability probe failed",
  );
});

test("job runner limits concurrency, prioritizes queued work and exposes progress", async () => {
  const runner = createJobRunner({ concurrency: 1 });
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const order = [];
  const first = runner.submit(
    async ({ reportProgress }) => {
      order.push("first");
      reportProgress(0.4);
      await gate;
      return "done";
    },
    { id: "first" },
  );
  const second = runner.submit(
    async () => {
      order.push("low");
      return "low";
    },
    { id: "low", priority: 1 },
  );
  const third = runner.submit(
    async () => {
      order.push("high");
      return "high";
    },
    { id: "high", priority: 5 },
  );
  await Promise.resolve();
  assert.equal(runner.get("first").state, "running");
  assert.equal(runner.get("first").progress, 0.4);
  release();
  assert.equal(await first, "done");
  assert.equal(await third, "high");
  assert.equal(await second, "low");
  assert.deepEqual(order, ["first", "high", "low"]);
  assert.equal(runner.get("first").state, "completed");
  runner.dispose();
});

test("job runner cancels queued and running work and rejects duplicate IDs", async () => {
  const runner = createJobRunner({ concurrency: 1 });
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const running = runner.submit(
    async ({ signal }) => {
      await gate;
      if (signal.aborted) throw signal.reason;
      return "finished";
    },
    { id: "running" },
  );
  const queued = runner.submit(async () => "should-not-run", { id: "queued" });
  await Promise.resolve();
  assert.throws(
    () => runner.submit(async () => null, { id: "queued" }),
    /already exists/i,
  );
  assert.equal(runner.cancel("queued"), true);
  await assert.rejects(queued, { name: "AbortError" });
  assert.equal(runner.cancel("running", "stop"), true);
  await assert.rejects(running, { name: "AbortError" });
  release();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(runner.get("running").state, "cancelled");
  runner.dispose();
});

test("job runner observes external abort signals and disposal", async () => {
  const runner = createJobRunner({ concurrency: 1 });
  const controller = new AbortController();
  const external = runner.submit(
    async ({ signal }) => {
      await new Promise((resolve) =>
        signal.addEventListener("abort", resolve, { once: true }),
      );
      throw signal.reason;
    },
    { id: "external", signal: controller.signal },
  );
  await Promise.resolve();
  controller.abort("external stop");
  await assert.rejects(external, { name: "AbortError" });
  assert.equal(runner.get("external").state, "cancelled");
  const pending = runner.submit(async () => "never");
  runner.dispose();
  await assert.rejects(pending, { name: "AbortError" });
  assert.throws(() => runner.submit(async () => null), /disposed/i);
});
