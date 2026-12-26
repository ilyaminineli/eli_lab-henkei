import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { handleAddCompositionLayer } from "../js/scene/ui/handle-add-composition-layer.js";
import { handleCompositionChange } from "../js/scene/ui/handle-composition-change.js";

function emptyProject() {
  const project = createProject({
    settings: { width: 1080, height: 1920, fps: 30 },
  });
  project.scenes.push(createScene({ width: 1080, height: 1920 }));
  return project;
}

test("SCENE composition insertion uses active document dimensions and the shared project setter", () => {
  const project = emptyProject();
  let current = project;
  let selected = null;
  const layer = handleAddCompositionLayer({
    compositionType: "text",
    project: current,
    setProject: (next) => {
      current = next;
    },
    onSelect: (id) => {
      selected = id;
    },
  });
  assert.equal(selected, layer.id);
  assert.equal(current.scenes[0].layers[0].id, layer.id);
  assert.equal(layer.width, 1080);
  assert.equal(layer.height, 1920);
  assert.equal(layer.timebase.fps, 30);
});

test("composition inspector updates nested track data immutably and updates duration frames", () => {
  const project = emptyProject();
  let current = project;
  const layer = handleAddCompositionLayer({
    compositionType: "text",
    project: current,
    setProject: (next) => {
      current = next;
    },
    onSelect: () => {},
  });
  const updated = handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.tracks.primary.text",
    value: "神様、既読まだ？",
  });
  assert.equal(updated.parameters.tracks.primary.text, "神様、既読まだ？");
  assert.equal(
    layer.parameters.tracks.primary.text,
    "Happy New Year, my friends.",
  );
  handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.durationSeconds",
    value: 12,
  });
  assert.equal(current.scenes[0].layers[0].durationFrames, 360);
});

test("composition inspector rejects invalid paths and duration without mutating project", () => {
  const project = emptyProject();
  let current = project;
  const layer = handleAddCompositionLayer({
    compositionType: "logo",
    project,
    setProject: (next) => {
      current = next;
    },
    onSelect: () => {},
  });
  const before = current;
  assert.throws(
    () =>
      handleCompositionChange({
        project: current,
        setProject: (next) => {
          current = next;
        },
        layerId: layer.id,
        key: "parameters.__proto__.polluted",
        value: true,
      }),
    /property path/,
  );
  assert.throws(
    () =>
      handleCompositionChange({
        project: current,
        setProject: (next) => {
          current = next;
        },
        layerId: layer.id,
        key: "parameters.durationSeconds",
        value: 1,
      }),
    /duration/,
  );
  assert.equal(current, before);
});

test("Countdown inspector persists explicit UTC targets, timezone and preset-driven sequence timing", () => {
  const project = emptyProject();
  let current = project;
  const layer = handleAddCompositionLayer({
    compositionType: "countdown",
    project,
    setProject: (next) => {
      current = next;
    },
    onSelect: () => {},
  });
  const target = handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.targetUtc",
    value: "2027-01-01T09:00:00+09:00",
  });
  assert.equal(target.parameters.targetEpochMs, Date.UTC(2027, 0, 1));
  handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.timeZone",
    value: "Asia/Tokyo",
  });
  handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.presetId",
    value: "split-flap",
  });
  const updated = current.scenes[0].layers[0];
  assert.equal(updated.parameters.paletteId, "paper");
  assert.equal(updated.parameters.format, "mmss");
  assert.equal(updated.parameters.introSeconds, 0);
  assert.equal(updated.parameters.outroSeconds, 0);
  assert.equal(updated.durationFrames, 1050);
  handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.countdownSeconds",
    value: 60,
  });
  assert.equal(current.scenes[0].layers[0].durationFrames, 1950);
});

test("Countdown target input rejects local timestamps without an explicit UTC offset", () => {
  const project = emptyProject();
  let current = project;
  const layer = handleAddCompositionLayer({
    compositionType: "countdown",
    project,
    setProject: (next) => {
      current = next;
    },
    onSelect: () => {},
  });
  const before = current;
  assert.throws(
    () =>
      handleCompositionChange({
        project: current,
        setProject: (next) => {
          current = next;
        },
        layerId: layer.id,
        key: "parameters.targetUtc",
        value: "2027-01-01T00:00:00",
      }),
    /explicit Z or UTC offset/,
  );
  assert.equal(current, before);
});

test("Countdown inspector loads the retained source scene template and marks subsequent edits custom", () => {
  const project = emptyProject();
  let current = project;
  const layer = handleAddCompositionLayer({
    compositionType: "countdown",
    project,
    setProject: (next) => {
      current = next;
    },
    onSelect: () => {},
  });
  handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.sceneTemplateId",
    value: "new-year-2027",
  });
  let updated = current.scenes[0].layers[0];
  assert.equal(updated.parameters.countdownSeconds, 600);
  assert.equal(updated.parameters.presetId, "signal-digital");
  assert.equal(updated.parameters.paletteId, "signal");
  assert.equal(updated.durationFrames, 18150);
  handleCompositionChange({
    project: current,
    setProject: (next) => {
      current = next;
    },
    layerId: layer.id,
    key: "parameters.countdownSeconds",
    value: 300,
  });
  updated = current.scenes[0].layers[0];
  assert.equal(updated.parameters.sceneTemplateId, "custom");
  assert.equal(updated.parameters.countdownSeconds, 300);
  assert.equal(updated.durationFrames, 9150);
});
