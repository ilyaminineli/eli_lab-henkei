import test from "node:test";
import assert from "node:assert/strict";
import { createTimelineTransport } from "../js/core/timeline/create-timeline-transport.js";

test("transport starts at a valid frame and exposes immutable half-open work range", () => {
  const transport = createTimelineTransport({
    durationFrames: 20,
    frame: 6,
    workRange: { startFrame: 4, endFrameExclusive: 12 },
  });
  const state = transport.getState();
  assert.deepEqual(state, {
    durationFrames: 20,
    frame: 6,
    workRange: { startFrame: 4, endFrameExclusive: 12 },
  });
  assert.equal(Object.isFrozen(state), true);
  assert.equal(Object.isFrozen(state.workRange), true);
});

test("manual frame changes and steps clamp to the active work range", () => {
  const transport = createTimelineTransport({
    durationFrames: 12,
    workRange: { startFrame: 3, endFrameExclusive: 8 },
  });
  assert.equal(transport.setFrame(0).frame, 3);
  assert.equal(transport.step(2).frame, 5);
  assert.equal(transport.step(100).frame, 7);
  assert.equal(transport.step(-100).frame, 3);
  assert.throws(() => transport.setFrame(1.5), /safe integer/);
});

test("playback wraps within the half-open work range without changing duration", () => {
  const transport = createTimelineTransport({
    durationFrames: 20,
    frame: 10,
    workRange: { startFrame: 5, endFrameExclusive: 11 },
  });
  assert.equal(transport.advancePlayback(1).frame, 5);
  assert.equal(transport.advancePlayback(8).frame, 7);
  assert.equal(transport.getState().durationFrames, 20);
});

test("changing work range clamps the playhead and rejects empty or out-of-bounds ranges", () => {
  const transport = createTimelineTransport({
    durationFrames: 20,
    frame: 15,
  });
  assert.equal(
    transport.setWorkRange({ startFrame: 2, endFrameExclusive: 8 }).frame,
    7,
  );
  assert.throws(
    () => transport.setWorkRange({ startFrame: 8, endFrameExclusive: 8 }),
    /half-open interval/,
  );
  assert.throws(
    () => transport.setWorkRange({ startFrame: 0, endFrameExclusive: 21 }),
    /half-open interval/,
  );
});

test("reconfiguration keeps a valid range or falls back to the new full duration", () => {
  const transport = createTimelineTransport({
    durationFrames: 20,
    frame: 12,
    workRange: { startFrame: 4, endFrameExclusive: 16 },
  });
  assert.equal(
    transport.reconfigure({
      durationFrames: 10,
      workRange: { startFrame: 4, endFrameExclusive: 16 },
    }).frame,
    9,
  );
  assert.deepEqual(transport.getState().workRange, {
    startFrame: 0,
    endFrameExclusive: 10,
  });
});
