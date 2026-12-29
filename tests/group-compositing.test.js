import test from "node:test";
import assert from "node:assert/strict";
import { createPathsCrossingStationProject } from "../js/scene/samples/create-paths-crossing-station.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeProject } from "../js/core/project/serialize-project.js";
import { normalizeRenderEffectStack } from "../js/render/effects/normalize-render-effect-stack.js";

function projectWithGroup(mutator) {
  const project = createPathsCrossingStationProject();
  mutator(project.scenes[0].layers[0]);
  return project;
}

test("group clip and vector mask validate and survive ELIHK serialization", () => {
  const project = projectWithGroup((group) => {
    group.clip = {
      version: 1,
      shape: { type: "rect", x: 0, y: 0, width: 1920, height: 1080 },
    };
    group.mask = {
      version: 1,
      mode: "alpha",
      shape: {
        type: "ellipse",
        x: 80,
        y: 60,
        width: 1760,
        height: 960,
        fill: "#fff",
        opacity: 0.9,
      },
    };
  });
  assert.doesNotThrow(() => validateProject(project));
  const saved = JSON.parse(serializeProject(project)).scenes[0].layers[0];
  assert.deepEqual(saved.clip, project.scenes[0].layers[0].clip);
  assert.deepEqual(saved.mask, project.scenes[0].layers[0].mask);
});

test("group blend and isolation retain validated compositing settings", () => {
  const project = projectWithGroup((group) => {
    group.blendMode = "multiply";
    group.isolation = "pass-through";
  });
  assert.doesNotThrow(() => validateProject(project));
  project.scenes[0].layers[0].blendMode = "not-a-blend-mode";
  assert.throws(() => validateProject(project), /blendMode is unsupported/);
});

test("group effects normalize by stage and order and accept supported SVG filters", () => {
  const effects = [
    {
      id: "shadow",
      type: "drop-shadow",
      enabled: true,
      order: 0,
      stage: "finish",
      parameters: { dx: 0, dy: 5, radius: 3, color: "#292a28", opacity: 0.3 },
    },
    {
      id: "blur",
      type: "blur",
      enabled: true,
      order: 0,
      stage: "pre-composition",
      parameters: { radius: 2 },
    },
  ];
  assert.deepEqual(
    normalizeRenderEffectStack(effects).map((effect) => effect.id),
    ["blur", "shadow"],
  );
  const project = projectWithGroup((group) => {
    group.effects = effects;
  });
  assert.doesNotThrow(() => validateProject(project));
  project.scenes[0].layers[0].effects[0].parameters.radius = 999;
  assert.throws(
    () => validateProject(project),
    /drop-shadow parameters are invalid/,
  );
});

test("malformed clips, masks and unsupported group effects are rejected", () => {
  const badClip = projectWithGroup((group) => {
    group.clip = {
      version: 1,
      shape: { type: "rect", x: 0, y: 0, width: -1, height: 10 },
    };
  });
  assert.throws(
    () => validateProject(badClip),
    /Group clip dimensions must be positive/,
  );
  const badMask = projectWithGroup((group) => {
    group.mask = {
      version: 1,
      mode: "channel",
      shape: { type: "ellipse", x: 0, y: 0, width: 10, height: 10 },
    };
  });
  assert.throws(() => validateProject(badMask), /alpha\/luminance mode/);
  const unsupported = projectWithGroup((group) => {
    group.effects = [{ id: "grain", type: "grain", parameters: {} }];
  });
  assert.throws(
    () => validateProject(unsupported),
    /Unsupported group effect type: grain/,
  );
});
