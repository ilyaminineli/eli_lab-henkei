import test from "node:test";
import assert from "node:assert/strict";
import {
  formatReiwaDate,
  renderTestHubTitleFrame,
  TEST_HUB_TITLE_DURATION_SECONDS,
  TEST_HUB_TITLE_MOTIONS,
  TEST_HUB_TITLE_SVG_MOTIONS,
} from "../js/render/composition/test-hub-title-frame.js";
import { TEST_HUB_TITLE_PRESETS } from "../js/render/presets/test-hub-title-presets.js";
import { TEST_HUB_TITLE_PALETTES } from "../js/render/palettes/test-hub-title-palettes.js";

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
          if (key === "measureText")
            return { width: String(args[0]).length * 32 };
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

const artwork = Object.freeze({
  width: 600,
  height: 240,
  id: "test-svg-image",
});
const dimensions = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 1080 },
  { width: 1080, height: 1080 },
  { width: 1080, height: 1920 },
];

test("Test Hub title presets and semantic palettes are retained as immutable data", () => {
  assert.deepEqual(Object.keys(TEST_HUB_TITLE_PRESETS), [
    "broadcast-slate",
    "jihanki-terminal",
    "archive-plate",
    "identity-signal",
    "new-year-jihanki",
  ]);
  assert.deepEqual(Object.keys(TEST_HUB_TITLE_PALETTES), [
    "signal",
    "paper",
    "oxide",
    "mono",
    "cobalt",
    "amber",
    "nonbinary",
  ]);
  assert.ok(Object.isFrozen(TEST_HUB_TITLE_PRESETS["archive-plate"]));
  assert.ok(Object.isFrozen(TEST_HUB_TITLE_PALETTES.nonbinary));
  assert.equal(TEST_HUB_TITLE_DURATION_SECONDS, 8);
});

test("Reiwa date formatting handles era start, first year, leap days and invalid dates", () => {
  assert.equal(formatReiwaDate("2019-04-30"), "");
  assert.equal(formatReiwaDate("2019-05-01"), "令和元年5月1日");
  assert.equal(formatReiwaDate("2024-02-29"), "令和6年2月29日");
  assert.equal(formatReiwaDate("2023-02-29"), "");
  assert.equal(formatReiwaDate("not-a-date"), "");
  assert.equal(formatReiwaDate(""), "");
});

test("all title presets render deterministically at four document aspect ratios", () => {
  for (const presetId of Object.keys(TEST_HUB_TITLE_PRESETS)) {
    for (const size of dimensions) {
      const first = recordingContext();
      const second = recordingContext();
      const options = {
        timeSeconds: 2.375,
        presetId,
        titleText: "Новогоднее Обращение",
        subtitleText: "New Year Address",
        yearText: "2027",
        dateIso: "2026-12-31",
        artwork,
      };
      const a = renderTestHubTitleFrame(first.ctx, size, options);
      const b = renderTestHubTitleFrame(second.ctx, size, options);
      assert.deepEqual(
        first.commands,
        second.commands,
        presetId + " / " + size.width + "x" + size.height,
      );
      assert.deepEqual(a, b);
      assert.equal(a.presetId, presetId);
      assert.equal(a.width, size.width);
      assert.equal(a.height, size.height);
      assert.equal(a.hasArtwork, true);
      assert.ok(first.commands.some((command) => command[0] === "drawImage"));
      assert.equal(first.commands[0][0], "save");
      assert.equal(first.commands.at(-1)[0], "restore");
    }
  }
});

test("title and SVG motion behaviours are independently selectable", () => {
  for (const titleMotion of TEST_HUB_TITLE_MOTIONS) {
    for (const svgMotion of TEST_HUB_TITLE_SVG_MOTIONS) {
      const { ctx, commands } = recordingContext();
      const result = renderTestHubTitleFrame(
        ctx,
        { width: 1920, height: 1080 },
        {
          presetId: "identity-signal",
          paletteId: "nonbinary",
          titleMotion,
          svgMotion,
          titleText: "神様、既読まだ？",
          subtitleText: "A Japanese title test",
          dateIso: "2026-12-31",
          yearText: "2027",
          artwork,
          timeSeconds: 1.75,
        },
      );
      assert.equal(result.titleMotion, titleMotion);
      assert.equal(result.svgMotion, svgMotion);
      assert.ok(commands.some((command) => command[0] === "fillText"));
      assert.ok(commands.some((command) => command[0] === "drawImage"));
    }
  }
});

test("title renderer accepts shared staged effects and produces repeatable output", () => {
  const effects = [
    {
      id: "title-scanlines",
      type: "scanlines",
      stage: "post-composition",
      enabled: true,
      order: 1,
    },
    {
      id: "title-halation",
      type: "halation",
      stage: "finish",
      enabled: true,
      order: 2,
    },
  ];
  const first = recordingContext();
  const second = recordingContext();
  const options = {
    presetId: "jihanki-terminal",
    titleText: "JIHANKI",
    effects,
    timeSeconds: 3.5,
  };
  const a = renderTestHubTitleFrame(
    first.ctx,
    { width: 1920, height: 1080 },
    options,
  );
  const b = renderTestHubTitleFrame(
    second.ctx,
    { width: 1920, height: 1080 },
    options,
  );
  assert.deepEqual(first.commands, second.commands);
  assert.deepEqual(a, b);
});

test("title renderer rejects invalid dimensions, dates-independent timing and motion parameters", () => {
  const { ctx } = recordingContext();
  assert.throws(
    () => renderTestHubTitleFrame(ctx, { width: 0, height: 1080 }),
    /dimensions/,
  );
  assert.throws(
    () =>
      renderTestHubTitleFrame(
        ctx,
        { width: 1920, height: 1080 },
        { presetId: "missing" },
      ),
    /preset/,
  );
  assert.throws(
    () =>
      renderTestHubTitleFrame(
        ctx,
        { width: 1920, height: 1080 },
        { paletteId: "missing" },
      ),
    /palette/,
  );
  assert.throws(
    () =>
      renderTestHubTitleFrame(
        ctx,
        { width: 1920, height: 1080 },
        { titleMotion: "missing" },
      ),
    /title motion/,
  );
  assert.throws(
    () =>
      renderTestHubTitleFrame(
        ctx,
        { width: 1920, height: 1080 },
        { svgMotion: "missing" },
      ),
    /SVG motion/,
  );
  assert.throws(
    () =>
      renderTestHubTitleFrame(
        ctx,
        { width: 1920, height: 1080 },
        { timeSeconds: -1 },
      ),
    /timeSeconds/,
  );
  assert.throws(
    () =>
      renderTestHubTitleFrame(
        ctx,
        { width: 1920, height: 1080 },
        { svgScale: 0 },
      ),
    /svgScale/,
  );
});
