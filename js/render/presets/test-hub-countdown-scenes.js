import { TEST_HUB_COUNTDOWN_DEFAULTS } from "./test-hub-countdown-presets.js";

export const TEST_HUB_COUNTDOWN_SCENES = Object.freeze({
  "new-year-2027": Object.freeze({
    label: "NEW YEAR 2027",
    targetEpochMs: Date.UTC(2027, 0, 1, 0, 0, 0),
    timeZone: "UTC",
    countdownSeconds: 600,
    holdSeconds: 5,
    introSeconds: 0,
    outroSeconds: 0,
    format: "auto",
    presetId: "signal-digital",
    paletteId: "signal",
    showTarget: true,
    aspect: "16:9",
    fps: 30,
  }),
});

export const TEST_HUB_COUNTDOWN_SCENE_TEMPLATES = Object.freeze({
  custom: Object.freeze({ label: "Custom", parameters: Object.freeze({}) }),
  "new-year-2027": Object.freeze({
    label: "Source / New Year 2027",
    parameters: Object.freeze({
      label: TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].label,
      targetEpochMs: TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].targetEpochMs,
      timeZone: TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].timeZone,
      countdownSeconds:
        TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].countdownSeconds,
      holdSeconds: TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].holdSeconds,
      introSeconds: 0,
      outroSeconds: 0,
      format: TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].format,
      presetId: TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].presetId,
      paletteId: TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].paletteId,
      showTarget: true,
    }),
  }),
  "new-year-jihanki-clock": Object.freeze({
    label: "JIHANKI / Analog New Year",
    parameters: Object.freeze({ ...TEST_HUB_COUNTDOWN_DEFAULTS }),
  }),
});
