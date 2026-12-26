import test from "node:test";
import assert from "node:assert/strict";
import {
  renderTestHubCountdownFrame,
  evaluateTestHubCountdownSequence,
  formatTestHubCountdownTime,
  formatTestHubCountdownTarget,
  TEST_HUB_COUNTDOWN_FORMATS,
  TEST_HUB_COUNTDOWN_RATIOS,
} from "../js/render/composition/test-hub-countdown-frame.js";
import { TEST_HUB_COUNTDOWN_PRESETS } from "../js/render/presets/test-hub-countdown-presets.js";
import { TEST_HUB_COUNTDOWN_PALETTES } from "../js/render/palettes/test-hub-countdown-palettes.js";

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
            return { width: Array.from(String(value)).length * size * 0.55 };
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

const dimensions = {
  "16:9": { width: 1920, height: 1080 },
  "4:3": { width: 1440, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
};
const base = {
  targetEpochMs: Date.UTC(2027, 0, 1),
  timeZone: "Asia/Tokyo",
  countdownSeconds: 30,
  holdSeconds: 5,
  introSeconds: 6,
  outroSeconds: 25,
  timeSeconds: 12.375,
  showTarget: true,
};

test("Countdown retains eight source presets, seven palettes and three document ratios", () => {
  assert.deepEqual(Object.keys(TEST_HUB_COUNTDOWN_PRESETS), [
    "signal-digital",
    "jihanki-terminal",
    "new-year-jihanki",
    "split-flap",
    "archive-timecode",
    "analog-broadcast",
    "analog-classic",
    "new-year-jihanki-clock",
  ]);
  assert.deepEqual(Object.keys(TEST_HUB_COUNTDOWN_PALETTES), [
    "signal",
    "paper",
    "oxide",
    "mono",
    "cobalt",
    "amber",
    "nonbinary",
  ]);
  assert.deepEqual(TEST_HUB_COUNTDOWN_RATIOS, ["16:9", "4:3", "9:16"]);
  assert.deepEqual(TEST_HUB_COUNTDOWN_FORMATS, [
    "auto",
    "mmss",
    "hhmmss",
    "ddhhmmss",
  ]);
  assert.ok(
    Object.isFrozen(TEST_HUB_COUNTDOWN_PRESETS["new-year-jihanki-clock"]),
  );
});

test("all presets render deterministic frames at every source ratio", () => {
  for (const presetId of Object.keys(TEST_HUB_COUNTDOWN_PRESETS)) {
    for (const ratio of TEST_HUB_COUNTDOWN_RATIOS) {
      const first = recordingContext();
      const second = recordingContext();
      const options = {
        ...base,
        presetId,
        paletteId: TEST_HUB_COUNTDOWN_PRESETS[presetId].palette,
      };
      const a = renderTestHubCountdownFrame(
        first.ctx,
        dimensions[ratio],
        options,
      );
      const b = renderTestHubCountdownFrame(
        second.ctx,
        dimensions[ratio],
        options,
      );
      assert.deepEqual(
        first.commands,
        second.commands,
        presetId + " / " + ratio,
      );
      assert.deepEqual(a, b);
      assert.equal(a.presetId, presetId);
      assert.equal(a.width, dimensions[ratio].width);
      assert.equal(a.height, dimensions[ratio].height);
      assert.equal(a.remainingSeconds, 24);
      assert.equal(a.totalDurationSeconds, 66);
      assert.ok(first.commands.some((command) => command[0] === "fillText"));
      assert.equal(first.commands[0][0], "save");
      assert.equal(first.commands.at(-1)[0], "restore");
    }
  }
});

test("sequence evaluator separates intro, countdown, zero hold, finale and outro", () => {
  const atStart = evaluateTestHubCountdownSequence({ timeSeconds: 0 });
  assert.equal(atStart.introProgress, 0);
  assert.equal(atStart.remainingSeconds, 30);
  assert.equal(atStart.totalDurationSeconds, 66);
  const atCountdown = evaluateTestHubCountdownSequence({ timeSeconds: 6 });
  assert.equal(atCountdown.introProgress, -1);
  assert.equal(atCountdown.remainingSeconds, 30);
  const oneSecondIn = evaluateTestHubCountdownSequence({ timeSeconds: 7 });
  assert.equal(oneSecondIn.remainingSeconds, 29);
  const atZero = evaluateTestHubCountdownSequence({ timeSeconds: 36 });
  assert.equal(atZero.remainingSeconds, 0);
  assert.equal(atZero.holdElapsedSeconds, 0);
  assert.equal(atZero.finaleProgress, 0);
  const hold = evaluateTestHubCountdownSequence({ timeSeconds: 36.6 });
  assert.ok(Math.abs(hold.finaleProgress - 0.5) < 1e-9);
  const afterHold = evaluateTestHubCountdownSequence({ timeSeconds: 41.5 });
  assert.equal(afterHold.finaleProgress, 1);
  assert.ok(Math.abs(afterHold.outroProgress - 0.02) < 1e-9);
  const complete = evaluateTestHubCountdownSequence({ timeSeconds: 66 });
  assert.equal(complete.outroProgress, 1);
});

test("time formatting preserves source automatic, minute, hour and day modes", () => {
  assert.equal(formatTestHubCountdownTime(30, "auto"), "00:30");
  assert.equal(formatTestHubCountdownTime(3600, "auto"), "01:00:00");
  assert.equal(formatTestHubCountdownTime(86400, "auto"), "01:00:00:00");
  assert.equal(formatTestHubCountdownTime(3661, "hhmmss"), "01:01:01");
  assert.equal(formatTestHubCountdownTime(90061, "ddhhmmss"), "01:01:01:01");
  assert.equal(formatTestHubCountdownTime(3600, "mmss"), "60:00");
});

test("Japanese calendar labels use the explicit target timezone and Reiwa era boundary", () => {
  const reiwaStart = Date.UTC(2019, 4, 1, 0, 0, 0);
  const tokyo = formatTestHubCountdownTarget(reiwaStart, "Asia/Tokyo");
  const utc = formatTestHubCountdownTarget(reiwaStart, "UTC");
  assert.ok(tokyo.includes("令和元年"));
  assert.ok(tokyo.includes("09:00"));
  assert.ok(utc.includes("令和元年"));
  assert.ok(utc.includes("00:00"));
  assert.notEqual(tokyo, utc);
  const target = formatTestHubCountdownTarget(
    Date.UTC(2027, 0, 1),
    "Asia/Tokyo",
  );
  assert.ok(target.includes("令和9年"));
});

test("target timezone changes analog clock labels without consulting the machine timezone", () => {
  const { ctx } = recordingContext();
  const tokyo = renderTestHubCountdownFrame(ctx, dimensions["16:9"], {
    ...base,
    presetId: "new-year-jihanki-clock",
    timeSeconds: 6,
  });
  const { ctx: ctx2 } = recordingContext();
  const utc = renderTestHubCountdownFrame(ctx2, dimensions["16:9"], {
    ...base,
    presetId: "new-year-jihanki-clock",
    timeZone: "UTC",
    timeSeconds: 6,
  });
  assert.notEqual(tokyo.targetLabel, utc.targetLabel);
  assert.equal(tokyo.timeZone, "Asia/Tokyo");
  assert.equal(utc.timeZone, "UTC");
});

test("shared effect stages integrate with Countdown rendering", () => {
  const { ctx, commands } = recordingContext();
  const result = renderTestHubCountdownFrame(ctx, dimensions["16:9"], {
    ...base,
    presetId: "jihanki-terminal",
    effects: [
      {
        id: "countdown-scan",
        type: "scanlines",
        stage: "finish",
        enabled: true,
        order: 1,
      },
    ],
  });
  assert.equal(result.presetId, "jihanki-terminal");
  assert.ok(commands.some((command) => command[0] === "fillRect"));
});

test("Countdown validates target epoch, timezone, durations, preset, palette and format", () => {
  const { ctx } = recordingContext();
  const size = dimensions["16:9"];
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, { ...base, targetEpochMs: NaN }),
    /targetEpochMs/,
  );
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, {
        ...base,
        timeZone: "Mars/Olympus",
      }),
    /timezone/,
  );
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, { ...base, countdownSeconds: 0 }),
    /duration/,
  );
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, {
        ...base,
        countdownSeconds: 86401,
      }),
    /duration/,
  );
  assert.throws(
    () => renderTestHubCountdownFrame(ctx, size, { ...base, holdSeconds: 0 }),
    /hold/,
  );
  assert.throws(
    () => renderTestHubCountdownFrame(ctx, size, { ...base, introSeconds: 61 }),
    /intro/,
  );
  assert.throws(
    () => renderTestHubCountdownFrame(ctx, size, { ...base, outroSeconds: 61 }),
    /outro/,
  );
  assert.throws(
    () => renderTestHubCountdownFrame(ctx, size, { ...base, timeSeconds: -1 }),
    /timeSeconds/,
  );
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, { ...base, presetId: "missing" }),
    /preset/,
  );
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, { ...base, paletteId: "missing" }),
    /palette/,
  );
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, { ...base, format: "missing" }),
    /format/,
  );
  assert.throws(
    () =>
      renderTestHubCountdownFrame(ctx, size, {
        ...base,
        label: "x".repeat(49),
      }),
    /label/,
  );
});
