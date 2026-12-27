function positiveInteger(value, label) {
  if (!Number.isSafeInteger(value) || value < 1)
    throw new RangeError(label + " must be a positive safe integer.");
  return value;
}

function normalizeRange(range, durationFrames) {
  const candidate = range ?? {
    startFrame: 0,
    endFrameExclusive: durationFrames,
  };
  const startFrame = candidate.startFrame;
  const endFrameExclusive = candidate.endFrameExclusive;
  if (
    !Number.isSafeInteger(startFrame) ||
    !Number.isSafeInteger(endFrameExclusive) ||
    startFrame < 0 ||
    endFrameExclusive <= startFrame ||
    endFrameExclusive > durationFrames
  ) {
    throw new RangeError(
      "Work range must be a valid half-open frame interval inside the timeline.",
    );
  }
  return Object.freeze({ startFrame, endFrameExclusive });
}

function freezeState(state) {
  return Object.freeze({
    durationFrames: state.durationFrames,
    frame: state.frame,
    workRange: state.workRange,
  });
}

/**
 * Transient transport state for interactive playback and scrubbing.
 * Only the work range belongs to the ELIHK timeline; the playhead and playing
 * state stay in the workspace/runtime and are never committed to the project.
 */
export function createTimelineTransport({
  durationFrames,
  frame = 0,
  workRange = null,
  onChange = () => {},
} = {}) {
  let duration = positiveInteger(durationFrames, "durationFrames");
  let range = normalizeRange(workRange, duration);
  let currentFrame = Number.isSafeInteger(frame)
    ? Math.min(range.endFrameExclusive - 1, Math.max(range.startFrame, frame))
    : range.startFrame;

  function state() {
    return freezeState({
      durationFrames: duration,
      frame: currentFrame,
      workRange: range,
    });
  }

  function publish() {
    const snapshot = state();
    onChange(snapshot);
    return snapshot;
  }

  function setFrame(nextFrame) {
    if (!Number.isSafeInteger(nextFrame))
      throw new TypeError("Playhead frame must be a safe integer.");
    currentFrame = Math.min(
      range.endFrameExclusive - 1,
      Math.max(range.startFrame, nextFrame),
    );
    return publish();
  }

  function step(amount) {
    if (!Number.isSafeInteger(amount))
      throw new TypeError("Frame step must be a safe integer.");
    return setFrame(currentFrame + amount);
  }

  function advancePlayback(amount) {
    if (!Number.isSafeInteger(amount) || amount < 0)
      throw new TypeError("Playback advance must be a non-negative integer.");
    const length = range.endFrameExclusive - range.startFrame;
    currentFrame =
      range.startFrame +
      ((currentFrame - range.startFrame + amount) % length);
    return publish();
  }

  function setWorkRange(nextRange) {
    range = normalizeRange(nextRange, duration);
    currentFrame = Math.min(
      range.endFrameExclusive - 1,
      Math.max(range.startFrame, currentFrame),
    );
    return publish();
  }

  function reconfigure({
    durationFrames: nextDuration = duration,
    workRange: nextRange = range,
  } = {}) {
    duration = positiveInteger(nextDuration, "durationFrames");
    try {
      range = normalizeRange(nextRange, duration);
    } catch {
      range = normalizeRange(null, duration);
    }
    currentFrame = Math.min(
      range.endFrameExclusive - 1,
      Math.max(range.startFrame, currentFrame),
    );
    return publish();
  }

  return Object.freeze({
    getState: state,
    setFrame,
    step,
    advancePlayback,
    setWorkRange,
    reconfigure,
  });
}
