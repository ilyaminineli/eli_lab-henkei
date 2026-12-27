import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { addLayer } from "../js/scene/model/add-layer.js";
import { createCompositionLayer } from "../js/scene/model/create-composition-layer.js";
import { TEST_HUB_TITLE_SCENES } from "../js/render/presets/test-hub-title-scenes.js";
import { TEST_HUB_COUNTDOWN_SCENES } from "../js/render/presets/test-hub-countdown-scenes.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { migrateProject } from "../js/core/project/migrate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";

function projectWithComposition(type, options = {}) {
  const project = createProject({
    settings: { width: 1440, height: 1080, fps: 24 },
  });
  const scene = createScene({ width: 1440, height: 1080 });
  const layer = createCompositionLayer(type, {
    width: scene.width,
    height: scene.height,
    fps: 24,
    ...options,
  });
  project.scenes.push(addLayer(scene, layer));
  return { project, layer };
}

test("creates versioned native Logo, Title and Text composition layers", () => {
  for (const [type, rendererId] of [
    ["logo", "test-hub-logo-frame"],
    ["title", "test-hub-title-frame"],
    ["text", "test-hub-text-frame"],
    ["countdown", "test-hub-countdown-frame"],
  ]) {
    const { layer } = projectWithComposition(type);
    assert.equal(layer.type, "composition");
    assert.equal(layer.compositionVersion, 1);
    assert.equal(layer.sourceLibrary, "test-hub");
    assert.equal(layer.compositionType, type);
    assert.equal(layer.rendererId, rendererId);
    assert.equal(layer.rendererVersion, 1);
    assert.equal(layer.width, 1440);
    assert.equal(layer.height, 1080);
    assert.equal(layer.durationFrames, type === "countdown" ? 1584 : 192);
    assert.deepEqual(layer.timebase, { fps: 24, startFrame: 0 });
    assert.ok(Array.isArray(layer.effects));
    if (type === "countdown") {
      assert.equal(layer.parameters.presetId, "new-year-jihanki-clock");
      assert.equal(layer.parameters.targetEpochMs, Date.UTC(2027, 0, 1));
      assert.equal(layer.parameters.timeZone, "UTC");
      assert.equal(layer.parameters.introSeconds, 6);
      assert.equal(layer.parameters.outroSeconds, 25);
    }
    if (type === "text") {
      assert.equal(layer.parameters.paletteId, "paper");
      assert.equal(layer.parameters.reveal, "register");
      assert.equal(layer.parameters.position, 61);
      assert.equal(layer.parameters.grain, 0.42);
      assert.equal(layer.parameters.frame, "full");
      assert.equal(
        layer.parameters.tracks.primary.text,
        "Happy New Year, my friends.",
      );
      assert.equal(
        layer.parameters.tracks.secondary.text,
        "あけましておめでとうございます",
      );
    }
    assert.doesNotThrow(() =>
      validateProject(projectWithComposition(type).project),
    );
  }
});

test("ELIHK v1 round-trips independent composition content, timing, effects and extensions", () => {
  const { project } = projectWithComposition("text", {
    x: 40,
    y: 80,
    durationFrames: 480,
    parameters: {
      layoutId: "terminal",
      paletteId: "oxide",
      reveal: "type",
      tracks: {
        kicker: { text: "ARCHIVE / 001", weight: "600" },
        primary: { text: "神様、既読まだ？", fontFamily: "Noto Sans JP" },
        secondary: { text: "あけましておめでとうございます" },
      },
      futureOption: { enabled: true },
    },
    effects: [
      {
        id: "text-scan",
        type: "scanlines",
        stage: "post-composition",
        enabled: false,
      },
    ],
  });
  project.scenes[0].layers[0].futureCompositionField = { preserved: true };
  const restored = parseNativeProject(serializeNativeProject(project));
  const layer = restored.scenes[0].layers[0];
  assert.equal(layer.compositionType, "text");
  assert.equal(layer.durationFrames, 480);
  assert.deepEqual(layer.parameters, project.scenes[0].layers[0].parameters);
  assert.deepEqual(layer.effects, project.scenes[0].layers[0].effects);
  assert.deepEqual(layer.futureCompositionField, { preserved: true });
});

test("composition factory and project validator reject unsupported or non-serializable state", () => {
  assert.throws(
    () => createCompositionLayer("missing"),
    /Unknown Test Hub composition type/,
  );
  assert.throws(() => createCompositionLayer("logo", { width: 0 }), /width/);
  assert.throws(
    () =>
      createCompositionLayer("text", { parameters: { durationSeconds: 121 } }),
    /duration/,
  );
  assert.throws(
    () =>
      createCompositionLayer("countdown", {
        parameters: { presetId: "unknown" },
      }),
    /preset/,
  );
  const title = createCompositionLayer("title");
  assert.equal(
    title.parameters.titleText,
    TEST_HUB_TITLE_SCENES["new-year-address-2027"].titleText,
  );
  assert.equal(title.parameters.subtitleText, "New Year Address");
  assert.equal(title.parameters.dateIso, "2026-12-31");
  assert.equal(
    TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].countdownSeconds,
    600,
  );
  assert.equal(TEST_HUB_COUNTDOWN_SCENES["new-year-2027"].holdSeconds, 5);
  const sourceCountdown = createCompositionLayer("countdown", {
    parameters: { sceneTemplateId: "new-year-2027" },
  });
  assert.equal(sourceCountdown.parameters.countdownSeconds, 600);
  assert.equal(sourceCountdown.parameters.presetId, "signal-digital");
  assert.equal(sourceCountdown.parameters.paletteId, "signal");
  assert.equal(sourceCountdown.durationFrames, 18150);
  assert.equal(sourceCountdown.parameters.sceneTemplateId, "new-year-2027");
  assert.throws(
    () => createCompositionLayer("text", { parameters: { callback() {} } }),
    /structuredClone|could not be cloned/i,
  );
  const { project } = projectWithComposition("logo");
  const invalid = structuredClone(project);
  invalid.scenes[0].layers[0].rendererId = "unknown";
  assert.throws(() => validateProject(invalid), /renderer identity/);
  const invalidParameters = structuredClone(project);
  invalidParameters.scenes[0].layers[0].parameters.bad = Number.NaN;
  assert.throws(() => validateProject(invalidParameters), /JSON-compatible/);
  const invalidTimebase = structuredClone(project);
  invalidTimebase.scenes[0].layers[0].timebase.startFrame = -1;
  assert.throws(() => validateProject(invalidTimebase), /timebase/);
});

test("Countdown native layer round-trips explicit target timezone and sequence parameters", () => {
  const { project } = projectWithComposition("countdown");
  const restored = parseNativeProject(serializeNativeProject(project));
  const layer = restored.scenes[0].layers[0];
  assert.equal(layer.compositionType, "countdown");
  assert.equal(layer.parameters.targetEpochMs, Date.UTC(2027, 0, 1));
  assert.equal(layer.parameters.timeZone, "UTC");
  assert.equal(layer.durationFrames, 1584);
  const invalid = structuredClone(project);
  invalid.scenes[0].layers[0].parameters.timeZone = "Mars/Olympus";
  assert.throws(() => validateProject(invalid), /IANA timezone/);
  const invalidTarget = structuredClone(project);
  invalidTarget.scenes[0].layers[0].parameters.targetEpochMs =
    "not-a-timestamp";
  assert.throws(() => validateProject(invalidTarget), /targetEpochMs/);
});

test("legacy Countdown layers migrate to the custom scene template without changing timing", () => {
  const { project } = projectWithComposition("countdown");
  delete project.scenes[0].layers[0].parameters.sceneTemplateId;
  project.schemaVersion = 1;
  const migrated = migrateProject(project);
  const layer = migrated.scenes[0].layers[0];
  assert.equal(layer.parameters.sceneTemplateId, "custom");
  assert.equal(layer.durationFrames, 1584);
  validateProject(migrated);
});
