import test from "node:test";
import assert from "node:assert/strict";
import {
  createTestHubLogoPaths,
  TEST_HUB_LOGO_PATH_DATA,
} from "../js/render/sources/test-hub/logo-path-data.js";
import {
  renderTestHubLogoFrame,
  TEST_HUB_LOGO_MODES,
  TEST_HUB_LOGO_PALETTES,
} from "../js/render/composition/test-hub-logo-frame.js";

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

const paths = createTestHubLogoPaths((data) => ({ pathData: data }));

test("Test Hub logo retains six editable source path components and three palettes", () => {
  assert.equal(TEST_HUB_LOGO_PATH_DATA.length, 6);
  assert.equal(paths.length, 6);
  assert.deepEqual(Object.keys(TEST_HUB_LOGO_PALETTES), [
    "paper",
    "signal",
    "oxide",
  ]);
  assert.equal(paths[0].pathData, TEST_HUB_LOGO_PATH_DATA[0]);
});

test("all ten Test Hub logo modes render deterministic frames at four aspect ratios", () => {
  const dimensions = [
    { width: 1920, height: 1080 },
    { width: 1440, height: 1080 },
    { width: 1080, height: 1080 },
    { width: 1080, height: 1920 },
  ];
  for (const mode of TEST_HUB_LOGO_MODES) {
    for (const size of dimensions) {
      const first = recordingContext();
      const second = recordingContext();
      const options = {
        timeSeconds: 2.375,
        mode,
        palette: "oxide",
        speed: 1.1,
        power: 0.85,
      };
      const a = renderTestHubLogoFrame(first.ctx, paths, size, options);
      const b = renderTestHubLogoFrame(second.ctx, paths, size, options);
      assert.deepEqual(
        first.commands,
        second.commands,
        mode + " / " + size.width + "x" + size.height,
      );
      assert.deepEqual(a, b);
      assert.equal(a.mode, mode);
      assert.ok(first.commands.length > 100);
      assert.equal(first.commands[0][0], "save");
      assert.equal(first.commands.at(-1)[0], "restore");
    }
  }
});

test("logo renderer accepts the shared analogue effect stack without wall-clock state", () => {
  const first = recordingContext();
  const second = recordingContext();
  const effects = [
    {
      id: "logo-gate",
      type: "gate-weave",
      stage: "pre-composition",
      enabled: true,
    },
    {
      id: "logo-scan",
      type: "scanlines",
      stage: "post-composition",
      enabled: true,
    },
  ];
  const options = { timeSeconds: 1.25, mode: "trace", effects };
  const a = renderTestHubLogoFrame(
    first.ctx,
    paths,
    { width: 1920, height: 1080 },
    options,
  );
  const b = renderTestHubLogoFrame(
    second.ctx,
    paths,
    { width: 1920, height: 1080 },
    options,
  );
  assert.deepEqual(first.commands, second.commands);
  assert.deepEqual(a, b);
});

test("logo renderer rejects invalid mode, palette, dimensions and timing", () => {
  const { ctx } = recordingContext();
  assert.throws(
    () => renderTestHubLogoFrame(ctx, paths, { width: 0, height: 1080 }),
    /dimensions/,
  );
  assert.throws(
    () =>
      renderTestHubLogoFrame(
        ctx,
        paths,
        { width: 1920, height: 1080 },
        { mode: "unknown" },
      ),
    /mode/,
  );
  assert.throws(
    () =>
      renderTestHubLogoFrame(
        ctx,
        paths,
        { width: 1920, height: 1080 },
        { palette: "unknown" },
      ),
    /palette/,
  );
  assert.throws(
    () =>
      renderTestHubLogoFrame(
        ctx,
        paths,
        { width: 1920, height: 1080 },
        { timeSeconds: -1 },
      ),
    /timeSeconds/,
  );
});

test("logo renderer accepts an explicit loop duration and transparent composition background", () => {
  const { ctx, commands } = recordingContext();
  const result = renderTestHubLogoFrame(
    ctx,
    paths,
    { width: 1920, height: 1080 },
    {
      timeSeconds: 9,
      durationSeconds: 12,
      transparentBackground: true,
    },
  );
  assert.equal(result.phase, 9);
  assert.equal(result.durationSeconds, 12);
  assert.ok(!commands.some((command) => command[0] === "createRadialGradient"));
  assert.throws(
    () =>
      renderTestHubLogoFrame(
        ctx,
        paths,
        { width: 1920, height: 1080 },
        {
          durationSeconds: 0,
        },
      ),
    /durationSeconds/,
  );
});
