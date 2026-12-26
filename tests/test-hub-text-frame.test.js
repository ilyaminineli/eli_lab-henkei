import test from "node:test";
import assert from "node:assert/strict";
import {
  renderTestHubTextFrame,
  wrapTestHubText,
  TEST_HUB_TEXT_DURATION_SECONDS,
  TEST_HUB_TEXT_REVEALS,
  TEST_HUB_TEXT_BACKDROPS,
} from "../js/render/composition/test-hub-text-frame.js";
import { TEST_HUB_TEXT_LAYOUTS } from "../js/render/presets/test-hub-text-layouts.js";
import { TEST_HUB_TEXT_PALETTES } from "../js/render/palettes/test-hub-text-palettes.js";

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
        if (key === "measureText")
          return (value) => {
            const size = Number.parseFloat(String(target.font ?? "16")) || 16;
            return { width: Array.from(String(value)).length * size * 0.52 };
          };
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

const dimensions = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 1080 },
  { width: 1080, height: 1080 },
  { width: 1080, height: 1920 },
];
const copy = {
  kicker: "NEW YEAR / 2027",
  primary: "神様、既読まだ？ Happy New Year, my friends.",
  secondary: "あけましておめでとうございます",
};

test("Text layouts, semantic ink palettes and six reveal behaviours are immutable source data", () => {
  assert.deepEqual(Object.keys(TEST_HUB_TEXT_LAYOUTS), [
    "center",
    "terminal",
    "caption",
    "lower",
    "archive",
  ]);
  assert.deepEqual(Object.keys(TEST_HUB_TEXT_PALETTES), [
    "paper",
    "signal",
    "oxide",
    "amber",
    "mono",
  ]);
  assert.deepEqual(TEST_HUB_TEXT_REVEALS, [
    "register",
    "raster",
    "type",
    "mechanical",
    "slide",
    "dissolve",
  ]);
  assert.deepEqual(TEST_HUB_TEXT_BACKDROPS, [
    "archive",
    "paper",
    "oxide",
    "scene",
    "transparent",
  ]);
  assert.equal(TEST_HUB_TEXT_DURATION_SECONDS, 8);
  assert.ok(Object.isFrozen(TEST_HUB_TEXT_LAYOUTS.archive));
  assert.ok(Object.isFrozen(TEST_HUB_TEXT_PALETTES.signal));
});

test("all layouts, reveals and four document ratios render deterministic three-track frames", () => {
  for (const layoutId of Object.keys(TEST_HUB_TEXT_LAYOUTS)) {
    for (const reveal of TEST_HUB_TEXT_REVEALS) {
      for (const size of dimensions) {
        const first = recordingContext();
        const second = recordingContext();
        const options = {
          ...Object.fromEntries(
            Object.entries(copy).map(([key, value]) => [key + "Text", value]),
          ),
          layoutId,
          reveal,
          paletteId: "signal",
          timeSeconds: 2.375,
          durationSeconds: 8,
          position: 54,
          scale: 1,
        };
        const a = renderTestHubTextFrame(first.ctx, size, options);
        const b = renderTestHubTextFrame(second.ctx, size, options);
        assert.deepEqual(
          first.commands,
          second.commands,
          layoutId + " / " + reveal + " / " + size.width + "x" + size.height,
        );
        assert.deepEqual(a, b);
        assert.equal(a.layoutId, layoutId);
        assert.equal(a.reveal, reveal);
        assert.equal(a.trackCount, 3);
        assert.equal(a.width, size.width);
        assert.equal(a.height, size.height);
        assert.equal(first.commands[0][0], "save");
        assert.equal(first.commands.at(-1)[0], "restore");
        assert.ok(first.commands.some((command) => command[0] === "fillText"));
      }
    }
  }
});

test("tracks retain independent typography, opacity, tracking and reveal settings", () => {
  const { ctx, commands } = recordingContext();
  const result = renderTestHubTextFrame(
    ctx,
    { width: 1920, height: 1080 },
    {
      layoutId: "archive",
      paletteId: "oxide",
      reveal: "dissolve",
      tracks: {
        kicker: {
          text: "ARCHIVE / 001",
          fontFamily: "monospace",
          weight: "600",
          tracking: 3,
          opacity: 0.7,
        },
        primary: {
          text: "記録された言葉",
          fontFamily: '"Noto Sans JP",sans-serif',
          weight: "700",
          reveal: "type",
          tracking: 1.5,
          lineGap: 1.4,
        },
        secondary: {
          text: "A secondary line",
          fontFamily: "serif",
          weight: "400",
          opacity: 0.5,
        },
      },
      timeSeconds: 1.25,
    },
  );
  assert.equal(result.trackCount, 3);
  assert.ok(
    commands.some(
      (command) =>
        command[0] === "set" &&
        command[1] === "font" &&
        String(command[2]).includes("Noto Sans JP"),
    ),
  );
});

test("Japanese text wrapping handles unspaced text and preserves explicit paragraphs", () => {
  const { ctx } = recordingContext();
  const lines = wrapTestHubText(
    ctx,
    "あけましておめでとうございます\n\n神様、既読まだ？",
    75,
    "400 20px sans-serif",
  );
  assert.ok(lines.length > 2);
  assert.ok(lines.includes(""));
  assert.ok(lines.every((line) => typeof line === "string"));
});

test("custom MV Titler layout adapter receives authored text and typography metrics", () => {
  const calls = [];
  const { ctx } = recordingContext();
  const result = renderTestHubTextFrame(
    ctx,
    { width: 1080, height: 1920 },
    {
      primaryText: "漢字《かんじ》",
      layoutId: "center",
      wrapText: (_ctx, text, width, font, tracking) => {
        calls.push({ text, width, font, tracking });
        return [text];
      },
    },
  );
  assert.equal(result.trackCount, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, "漢字《かんじ》");
  assert.ok(calls[0].width > 0);
  assert.ok(calls[0].font.includes("Noto Sans JP"));
});

test("scene backdrop is injected as a decoded image and shared effects use explicit stages", () => {
  const { ctx, commands } = recordingContext();
  const effects = [
    {
      id: "texts-scanlines",
      type: "scanlines",
      stage: "post-composition",
      enabled: true,
      order: 1,
    },
    {
      id: "texts-halation",
      type: "halation",
      stage: "finish",
      enabled: true,
      order: 2,
    },
  ];
  const backgroundCanvas = {
    width: 1920,
    height: 1080,
    id: "scene-background",
  };
  const result = renderTestHubTextFrame(
    ctx,
    { width: 1920, height: 1080 },
    {
      backdrop: "scene",
      backgroundCanvas,
      primaryText: "JIHANKI",
      effects,
      timeSeconds: 3.5,
    },
  );
  assert.equal(result.backdrop, "scene");
  assert.ok(
    commands.some(
      (command) =>
        command[0] === "drawImage" && command[1] === backgroundCanvas,
    ),
  );
  assert.ok(commands.some((command) => command[0] === "fillRect"));
});

test("renderer validates dimensions, timing, layout, palette, reveal and controls", () => {
  const { ctx } = recordingContext();
  assert.throws(
    () => renderTestHubTextFrame(ctx, { width: 0, height: 1080 }),
    /dimensions/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { layoutId: "missing" },
      ),
    /layout/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { paletteId: "missing" },
      ),
    /palette/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { reveal: "missing" },
      ),
    /reveal/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { backdrop: "missing" },
      ),
    /backdrop/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { durationSeconds: 1 },
      ),
    /durationSeconds/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { timeSeconds: -1 },
      ),
    /timeSeconds/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { position: 101 },
      ),
    /position/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(ctx, { width: 1920, height: 1080 }, { scale: 3 }),
    /scale/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { grain: 1.1 },
      ),
    /grain/,
  );
  assert.throws(
    () =>
      renderTestHubTextFrame(
        ctx,
        { width: 1920, height: 1080 },
        { frame: "unknown" },
      ),
    /frame/,
  );
});
