export const TEST_HUB_COUNTDOWN_PRESETS = Object.freeze({
  "signal-digital": Object.freeze({ label: "Signal / Digital", layout: "center", display: "digital", screen_profile: "clean", palette: "signal", display_format: "auto" }),
  "jihanki-terminal": Object.freeze({ label: "JIHANKI CRT / Terminal", layout: "terminal", display: "terminal", screen_profile: "crt", palette: "amber", display_format: "hhmmss" }),
  "new-year-jihanki": Object.freeze({ label: "New Year / JIHANKI", layout: "jihanki", display: "digital", screen_profile: "crt", palette: "amber", display_format: "mmss" }),
  "split-flap": Object.freeze({ label: "Split-Flap / Mechanical", layout: "center", display: "flap", screen_profile: "clean", palette: "paper", display_format: "mmss" }),
  "archive-timecode": Object.freeze({ label: "Archive / Timecode", layout: "archive", display: "archive", screen_profile: "crt", palette: "mono", display_format: "ddhhmmss" }),
  "analog-broadcast": Object.freeze({ label: "Analog / Broadcast Clock", layout: "center", display: "analog", screen_profile: "clean", palette: "paper", display_format: "mmss" }),
  "analog-classic": Object.freeze({ label: "Analog / Classic Dial", layout: "center", display: "analog", screen_profile: "clean", palette: "mono", display_format: "mmss" }),
  "new-year-jihanki-clock": Object.freeze({ label: "New Year / JIHANKI Clock", layout: "jihanki", display: "analog", screen_profile: "crt", palette: "amber", display_format: "mmss", intro_seconds: 6, outro_seconds: 25 }),
});

export const TEST_HUB_COUNTDOWN_FORMATS = Object.freeze(["auto", "mmss", "hhmmss", "ddhhmmss"]);
export const TEST_HUB_COUNTDOWN_RATIOS = Object.freeze(["16:9", "4:3", "9:16"]);
export const TEST_HUB_COUNTDOWN_DEFAULTS = Object.freeze({
  sceneTemplateId: "new-year-jihanki-clock",
  presetId: "new-year-jihanki-clock",
  paletteId: "amber",
  format: "mmss",
  countdownSeconds: 30,
  holdSeconds: 5,
  introSeconds: 6,
  outroSeconds: 25,
  label: "NEW YEAR 2027",
  targetEpochMs: Date.UTC(2027, 0, 1, 0, 0, 0),
  timeZone: "UTC",
  showTarget: true,
});
