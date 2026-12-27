import { query } from "../shared/dom/query.js";
import { createTimelineTransport } from "../core/timeline/create-timeline-transport.js";

function timecode(frame, fps) {
  const rate = Math.max(1, Math.round(fps));
  const totalSeconds = Math.floor(frame / rate);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const frames = frame - totalSeconds * rate;
  const pad = (value) => String(value).padStart(2, "0");
  return pad(hours) + ":" + pad(minutes) + ":" + pad(seconds) + ":" + pad(frames);
}

export function bindMotionWorkspace({
  getProject,
  setProject,
  onFrameChange = () => {},
  onPlaybackStateChange = () => {},
  requestFrame = globalThis.requestAnimationFrame?.bind(globalThis),
  cancelFrame = globalThis.cancelAnimationFrame?.bind(globalThis),
}) {
  const playButton = query("#motion-play");
  const pauseButton = query("#motion-pause");
  const backButton = query("#motion-step-back");
  const forwardButton = query("#motion-step-forward");
  const frameInput = query("#motion-frame");
  const scrubber = query("#motion-scrubber");
  const timecodeOutput = query("#motion-timecode");
  const rangeStart = query("#motion-range-start");
  const rangeEnd = query("#motion-range-end");
  const rangeStatus = query("#motion-status");
  let playing = false;
  let animationHandle = null;
  let previousTimestamp = null;
  let frameAccumulator = 0;
  let fps = Number(getProject().settings?.fps) || 30;

  const initialProject = getProject();
  let activeProjectId = initialProject.id;
  const transport = createTimelineTransport({
    durationFrames: initialProject.timeline.durationFrames,
    workRange: initialProject.timeline.workRange,
  });

  function render(snapshot = transport.getState()) {
    const project = getProject();
    fps = Number(project.settings?.fps) || 30;
    const frame = snapshot.frame;
    frameInput.max = String(snapshot.durationFrames - 1);
    frameInput.value = String(frame);
    scrubber.max = String(snapshot.durationFrames - 1);
    scrubber.value = String(frame);
    rangeStart.max = String(snapshot.durationFrames - 1);
    rangeEnd.max = String(snapshot.durationFrames);
    timecodeOutput.textContent = timecode(frame, fps);
    rangeStart.value = String(snapshot.workRange.startFrame);
    rangeEnd.value = String(snapshot.workRange.endFrameExclusive);
    rangeStatus.textContent = playing
      ? "PLAYING / WORK RANGE LOOP"
      : "PAUSED / " + snapshot.durationFrames + " FRAMES";
    playButton.disabled = playing || typeof requestFrame !== "function";
    pauseButton.disabled = !playing;
    backButton.disabled = playing || frame <= snapshot.workRange.startFrame;
    forwardButton.disabled =
      playing || frame >= snapshot.workRange.endFrameExclusive - 1;
  }

  function pause() {
    const wasPlaying = playing;
    playing = false;
    previousTimestamp = null;
    frameAccumulator = 0;
    if (animationHandle !== null && typeof cancelFrame === "function")
      cancelFrame(animationHandle);
    animationHandle = null;
    render();
    if (wasPlaying) onPlaybackStateChange(false, transport.getState().frame);
  }

  function setFrame(frame) {
    pause();
    const snapshot = transport.setFrame(frame);
    render(snapshot);
    onFrameChange(snapshot.frame);
    return snapshot;
  }

  function tick(timestamp) {
    if (!playing) return;
    if (previousTimestamp === null) previousTimestamp = timestamp;
    const elapsed = Math.max(0, timestamp - previousTimestamp);
    previousTimestamp = timestamp;
    frameAccumulator += (elapsed * fps) / 1000;
    const wholeFrames = Math.floor(frameAccumulator);
    if (wholeFrames > 0) {
      frameAccumulator -= wholeFrames;
      const snapshot = transport.advancePlayback(wholeFrames);
      render(snapshot);
      onFrameChange(snapshot.frame);
    }
    animationHandle = requestFrame(tick);
  }

  function play() {
    if (playing || typeof requestFrame !== "function") return;
    playing = true;
    previousTimestamp = null;
    frameAccumulator = 0;
    render();
    onPlaybackStateChange(true, transport.getState().frame);
    animationHandle = requestFrame(tick);
  }

  function persistWorkRange(nextRange) {
    pause();
    const project = getProject();
    setProject({
      ...project,
      timeline: {
        ...project.timeline,
        workRange: nextRange,
      },
    });
  }

  function applyRangeFromFields() {
    const startFrame = Number(rangeStart.value);
    const endFrameExclusive = Number(rangeEnd.value);
    try {
      const snapshot = transport.setWorkRange({
        startFrame,
        endFrameExclusive,
      });
      persistWorkRange(snapshot.workRange);
      render(snapshot);
      onFrameChange(snapshot.frame);
      rangeStatus.dataset.state = "normal";
    } catch (error) {
      rangeStatus.dataset.state = "error";
      rangeStatus.textContent = error.message;
    }
  }

  playButton.addEventListener("click", play);
  pauseButton.addEventListener("click", pause);
  backButton.addEventListener("click", () => setFrame(transport.getState().frame - 1));
  forwardButton.addEventListener("click", () => setFrame(transport.getState().frame + 1));
  frameInput.addEventListener("change", () => {
    const value = Number(frameInput.value);
    if (Number.isSafeInteger(value)) setFrame(value);
    else render();
  });
  scrubber.addEventListener("input", () => {
    const value = Number(scrubber.value);
    if (Number.isSafeInteger(value)) setFrame(value);
  });

  query("#motion-set-in").addEventListener("click", () => {
    const state = transport.getState();
    const startFrame = state.frame;
    const endFrameExclusive = Math.max(
      startFrame + 1,
      state.workRange.endFrameExclusive,
    );
    if (endFrameExclusive <= state.durationFrames)
      persistWorkRange({ startFrame, endFrameExclusive });
  });
  query("#motion-set-out").addEventListener("click", () => {
    const state = transport.getState();
    const endFrameExclusive = state.frame + 1;
    const startFrame = Math.min(
      state.workRange.startFrame,
      endFrameExclusive - 1,
    );
    if (endFrameExclusive > startFrame)
      persistWorkRange({ startFrame, endFrameExclusive });
  });
  query("#motion-full-range").addEventListener("click", () => {
    const state = transport.getState();
    persistWorkRange({
      startFrame: 0,
      endFrameExclusive: state.durationFrames,
    });
  });
  query("#motion-apply-range").addEventListener("click", applyRangeFromFields);

  function syncProject(project = getProject()) {
    const changedProject = project.id !== activeProjectId;
    if (changedProject && playing) pause();
    activeProjectId = project.id;
    const durationFrames = Number(project.timeline?.durationFrames) || 1;
    let snapshot = transport.reconfigure({
      durationFrames,
      workRange: project.timeline?.workRange,
    });
    fps = Number(project.settings?.fps) || 30;
    if (changedProject) {
      snapshot = transport.setFrame(snapshot.workRange.startFrame);
      onFrameChange(snapshot.frame);
    }
    render(snapshot);
  }

  render();
  onFrameChange(transport.getState().frame);

  return Object.freeze({
    getFrame: () => transport.getState().frame,
    syncProject,
    pause,
    play,
    render,
  });
}
