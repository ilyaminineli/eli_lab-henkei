import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import {
  VIDEO_EDITOR_TICKS_PER_SECOND,
  normalizeRational,
  rationalFromDecimal,
  frameDurationTicksExact,
  ticksToProjectFramePosition,
  ticksToExactProjectFrame,
  projectFrameToExactTicks,
  ticksToSourcePosition,
  sourcePositionToExactTicks,
  ticksToSecondsRational,
  secondsToExactTicks,
  mapTickedPointsToFramePositions,
  mapTimeRemapPointsToHENKEI,
  resolveHENKEIProjectFrameRate,
} from "../js/core/media/rational-time-conversion.js";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import {
  createMediaClip,
  createMediaTrack,
} from "../js/core/media/create-media-clip.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(
  fs.readFileSync(
    path.join(root, "../interchange/fixtures/rational-time-conversion-v1.json"),
    "utf8",
  ),
);
const RATE_2997 = { numerator: 30000, denominator: 1001 };
const RATE_23976 = { numerator: 24000, denominator: 1001 };
const RATE_48K = { numerator: 48000, denominator: 1 };

function sourceVideo() {
  return {
    id: "source-asset",
    kind: "video",
    mimeType: "video/mp4",
    source: {
      id: "source-record",
      kind: "external",
      availability: "available",
      locator: { type: "browser-file", name: "source.mp4" },
      provenance: {},
    },
    mediaMetadata: {
      version: 1,
      kind: "video",
      duration: { numerator: 1001, denominator: 100 },
      frameRate: RATE_23976,
    },
  };
}

test("Video Editor tick clock has exact common fractional frame durations", () => {
  assert.equal(VIDEO_EDITOR_TICKS_PER_SECOND, 141120000);
  assert.equal(
    frameDurationTicksExact({ numerator: 30, denominator: 1 }),
    4704000,
  );
  assert.equal(frameDurationTicksExact(RATE_2997), 4708704);
  assert.equal(frameDurationTicksExact(RATE_23976), 5885880);
  assert.equal(
    frameDurationTicksExact({ numerator: 24, denominator: 1 }),
    5880000,
  );
  assert.throws(
    () => frameDurationTicksExact({ numerator: 29, denominator: 1 }),
    /no integral frame duration/,
  );
});

test("tick to project-frame and frame to tick conversions are exact inverses", () => {
  const frame120Ticks = 565044480;
  assert.deepEqual(ticksToProjectFramePosition(frame120Ticks, RATE_2997), {
    numerator: 120,
    denominator: 1,
  });
  assert.equal(ticksToExactProjectFrame(frame120Ticks, RATE_2997), 120);
  assert.equal(projectFrameToExactTicks(120, RATE_2997), frame120Ticks);
  assert.deepEqual(ticksToProjectFramePosition(frame120Ticks / 2, RATE_2997), {
    numerator: 60,
    denominator: 1,
  });
  assert.equal(
    projectFrameToExactTicks(29, { numerator: 29, denominator: 1 }),
    141120000,
  );
});

test("sub-frame tick coordinates remain rational and are never silently rounded", () => {
  assert.deepEqual(ticksToProjectFramePosition(4708705, RATE_2997), {
    numerator: 4708705,
    denominator: 4708704,
  });
  assert.throws(
    () => ticksToExactProjectFrame(4708705, RATE_2997),
    /rounding is not permitted/,
  );
  assert.throws(
    () => projectFrameToExactTicks(1, { numerator: 29, denominator: 1 }),
    /rounding is not permitted/,
  );
});

test("source frames and audio samples map through rational units-per-second", () => {
  assert.deepEqual(ticksToSourcePosition(4708704, RATE_23976), {
    numerator: 4,
    denominator: 5,
  });
  assert.deepEqual(ticksToSourcePosition(5885880, RATE_23976), {
    numerator: 1,
    denominator: 1,
  });
  assert.equal(
    sourcePositionToExactTicks({ numerator: 1, denominator: 1 }, RATE_23976),
    5885880,
  );
  assert.deepEqual(ticksToSourcePosition(2940, RATE_48K), {
    numerator: 1,
    denominator: 1,
  });
  assert.equal(
    sourcePositionToExactTicks({ numerator: 1, denominator: 1 }, RATE_48K),
    2940,
  );
  assert.deepEqual(
    ticksToSourcePosition(3200, { numerator: 44100, denominator: 1 }),
    { numerator: 1, denominator: 1 },
  );
});

test("seconds stay rational and conversion rejects sub-tick boundaries", () => {
  assert.deepEqual(ticksToSecondsRational(70560000), {
    numerator: 1,
    denominator: 2,
  });
  assert.equal(secondsToExactTicks({ numerator: 1, denominator: 3 }), 47040000);
  assert.throws(
    () => secondsToExactTicks({ numerator: 1, denominator: 1000000000 }),
    /rounding is not permitted/,
  );
});

test("automation and motion point times map to frame positions without changing source IDs", () => {
  const points = [
    { id: "auto-a", time: 0, value: 0, interpolation: "linear" },
    { id: "auto-b", time: 565044480, value: 640, interpolation: "linear" },
  ];
  const mapped = mapTickedPointsToFramePositions(points, {
    timeField: "time",
    frameRate: RATE_2997,
  });
  assert.equal(mapped.frameAligned, true);
  assert.deepEqual(
    mapped.points.map(({ id, framePosition }) => ({ id, framePosition })),
    [
      { id: "auto-a", framePosition: { numerator: 0, denominator: 1 } },
      { id: "auto-b", framePosition: { numerator: 120, denominator: 1 } },
    ],
  );
  assert.equal(points[1].framePosition, undefined);
});

test("piecewise reverse time-remap points map to exact frame and source positions and remain extension data", () => {
  const result = mapTimeRemapPointsToHENKEI(
    [
      {
        id: "remap-a",
        localTicks: 0,
        sourceTicks: 565044479,
        interpolation: "linear",
      },
      {
        id: "remap-b",
        localTicks: 565044480,
        sourceTicks: 0,
        interpolation: "linear",
      },
    ],
    {
      projectFrameRate: RATE_2997,
      sourceUnitsPerSecond: RATE_23976,
    },
  );
  assert.equal(result.localFrameAligned, true);
  assert.equal(result.requiresExtension, true);
  assert.deepEqual(
    result.points.map(({ localFramePosition, sourcePosition }) => ({
      localFramePosition,
      sourcePosition,
    })),
    [
      {
        localFramePosition: { numerator: 0, denominator: 1 },
        sourcePosition: { numerator: 565044479, denominator: 5885880 },
      },
      {
        localFramePosition: { numerator: 120, denominator: 1 },
        sourcePosition: { numerator: 0, denominator: 1 },
      },
    ],
  );
});

test("project settings retain an exact rational rate while keeping numeric FPS compatible", () => {
  const project = createProject({
    settings: { fps: 29.97, frameRate: RATE_2997 },
  });
  assert.deepEqual(project.settings.frameRate, RATE_2997);
  assert.equal(project.settings.fps, 30000 / 1001);
  assert.deepEqual(resolveHENKEIProjectFrameRate(project.settings), RATE_2997);
  assert.doesNotThrow(() => validateProject(project));
  const invalid = structuredClone(project);
  invalid.settings.fps = 29.97;
  assert.throws(
    () => validateProject(invalid),
    /must match its exact rational frameRate/,
  );
});

test("legacy numeric FPS is interpreted as its exact decimal spelling, not rounded to thousandths", () => {
  assert.deepEqual(rationalFromDecimal(29.97), {
    numerator: 2997,
    denominator: 100,
  });
  assert.deepEqual(rationalFromDecimal(23.976), {
    numerator: 2997,
    denominator: 125,
  });
  assert.deepEqual(resolveHENKEIProjectFrameRate({ fps: 29.97 }), {
    numerator: 2997,
    denominator: 100,
  });
});

test("rational normalization is deterministic and invalid inputs fail closed", () => {
  assert.deepEqual(
    normalizeRational({ numerator: 60000, denominator: 2002 }),
    RATE_2997,
  );
  assert.throws(
    () => normalizeRational({ numerator: 1, denominator: 0 }),
    /positive denominator/,
  );
  assert.throws(
    () => ticksToProjectFramePosition(-1, RATE_2997),
    /non-negative safe integer/,
  );
  assert.throws(
    () =>
      sourcePositionToExactTicks({ numerator: 1, denominator: 0 }, RATE_23976),
    /positive denominator/,
  );
});

test("HENKEI media-track validation receives the exact rational project rate", () => {
  const project = createProject({ settings: { frameRate: RATE_2997 } });
  const asset = sourceVideo();
  project.assets.push(asset);
  const track = createMediaTrack({ kind: "video" });
  track.clips.push(
    createMediaClip({
      asset,
      projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
      startFrame: 0,
    }),
  );
  project.timeline.tracks.push(track);
  assert.doesNotThrow(() => validateProject(project));
});

test("source-pinned I1.3 fixture agrees with every exact project and source vector", () => {
  assert.equal(fixture.format, "ELI-LAB-RATIONAL-TIME-CONVERSION");
  assert.equal(fixture.formatVersion, 1);
  assert.equal(fixture.source.ticksPerSecond, VIDEO_EDITOR_TICKS_PER_SECOND);
  assert.equal(fixture.target.format, "ELIHK");
  for (const vector of fixture.projectVectors) {
    assert.deepEqual(
      ticksToProjectFramePosition(
        vector.ticks,
        vector.frameRate,
        fixture.source.ticksPerSecond,
      ),
      vector.expectedFramePosition,
      vector.id,
    );
    if (vector.exactFrame === null) {
      assert.throws(
        () =>
          ticksToExactProjectFrame(
            vector.ticks,
            vector.frameRate,
            fixture.source.ticksPerSecond,
          ),
        /rounding is not permitted/,
      );
    } else {
      assert.equal(
        ticksToExactProjectFrame(
          vector.ticks,
          vector.frameRate,
          fixture.source.ticksPerSecond,
        ),
        vector.exactFrame,
        vector.id,
      );
      assert.equal(
        projectFrameToExactTicks(
          vector.exactFrame,
          vector.frameRate,
          fixture.source.ticksPerSecond,
        ),
        vector.ticks,
        vector.id,
      );
    }
  }
  for (const vector of fixture.sourceVectors) {
    assert.deepEqual(
      ticksToSourcePosition(
        vector.ticks,
        vector.unitsPerSecond,
        fixture.source.ticksPerSecond,
      ),
      vector.expectedPosition,
      vector.id,
    );
  }
  const remap = mapTimeRemapPointsToHENKEI(fixture.timeRemap.points, {
    projectFrameRate: fixture.target.projectFrameRate,
    sourceUnitsPerSecond: fixture.timeRemap.sourceUnitsPerSecond,
    ticksPerSecond: fixture.source.ticksPerSecond,
  });
  assert.deepEqual(
    remap.points.map(({ id, localFramePosition, sourcePosition }) => ({
      id,
      localFramePosition,
      sourcePosition,
    })),
    fixture.timeRemap.expected,
  );
  assert.equal(remap.requiresExtension, true);
  assert.throws(
    () =>
      frameDurationTicksExact(
        fixture.nonIntegralFrameRate.frameRate,
        fixture.source.ticksPerSecond,
      ),
    /no integral frame duration/,
  );
});
