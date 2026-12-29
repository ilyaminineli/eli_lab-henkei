import { query } from "../shared/dom/query.js";
import { createId } from "../shared/id/create-id.js";
import { createTimelineTransport } from "../core/timeline/create-timeline-transport.js";
import { evaluateAnimationTracks } from "../core/timeline/evaluate-animation-tracks.js";
import {
  removeAnimationKeyframe,
  setAnimationKeyframe,
  updateAnimationKeyframe,
} from "../core/timeline/create-animation-track.js";

function timecode(frame, fps) {
  const rate = Math.max(1, Math.round(fps));
  const totalSeconds = Math.floor(frame / rate);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const frames = frame - totalSeconds * rate;
  const pad = (value) => String(value).padStart(2, "0");
  return (
    pad(hours) + ":" + pad(minutes) + ":" + pad(seconds) + ":" + pad(frames)
  );
}
function flattenLayers(layers, depth = 0, result = []) {
  for (const layer of layers ?? []) {
    result.push({ layer, depth });
    if (layer.type === "group" && Array.isArray(layer.children))
      flattenLayers(layer.children, depth + 1, result);
  }
  return result;
}
function basePropertyValue(layer, property) {
  if (layer?.[property] != null) return layer[property];
  if (property === "rotation") return 0;
  if (property === "opacity") return 1;
  return null;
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
  const layerSelect = query("#motion-layer-select");
  const propertySelect = query("#motion-property-select");
  const addKeyframeButton = query("#motion-add-keyframe");
  const keyframeList = query("#motion-keyframe-list");
  const keyframeValue = query("#motion-keyframe-value");
  const keyframeInterpolation = query("#motion-keyframe-interpolation");
  const updateKeyframeButton = query("#motion-update-keyframe");
  const deleteKeyframeButton = query("#motion-delete-keyframe");
  const animationStatus = query("#motion-animation-status");
  let selectedKeyframeId = "";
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

  function activeScene(project = getProject()) {
    return project.scenes?.[0] ?? null;
  }
  function activeTrack(project = getProject()) {
    const scene = activeScene(project);
    return (
      (project.timeline?.animationTracks ?? []).find(
        (track) =>
          track.sceneId === scene?.id &&
          track.layerId === layerSelect.value &&
          track.property === propertySelect.value,
      ) ?? null
    );
  }
  function renderAnimationEditor(
    project = getProject(),
    frame = transport.getState().frame,
  ) {
    const scene = activeScene(project);
    const previousLayerId = layerSelect.value;
    const layers = flattenLayers(scene?.layers ?? []);
    layerSelect.replaceChildren();
    if (!layers.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "NO SCENE OBJECTS";
      layerSelect.append(option);
      layerSelect.disabled = true;
    } else {
      layerSelect.disabled = false;
      for (const { layer, depth } of layers) {
        const option = document.createElement("option");
        option.value = layer.id;
        option.textContent = "  ".repeat(depth) + (layer.name || layer.id);
        layerSelect.append(option);
      }
      layerSelect.value = layers.some(
        (item) => item.layer.id === previousLayerId,
      )
        ? previousLayerId
        : layers[0].layer.id;
    }
    const track = activeTrack(project);
    const selectedKey =
      track?.keyframes.find((item) => item.id === selectedKeyframeId) ??
      track?.keyframes.find((item) => item.frame === frame) ??
      track?.keyframes[0] ??
      null;
    selectedKeyframeId = selectedKey?.id ?? "";
    keyframeList.replaceChildren();
    if (!track?.keyframes.length) {
      const empty = document.createElement("p");
      empty.className = "motion-keyframe-empty";
      empty.textContent = "NO KEYFRAMES / ADD A KEY AT THE CURRENT PLAYHEAD";
      keyframeList.append(empty);
      animationStatus.textContent = scene
        ? "SELECT AN OBJECT PROPERTY TO BEGIN"
        : "NO SCENE AVAILABLE";
    } else {
      for (const key of track.keyframes) {
        const button = document.createElement("button");
        button.type = "button";
        button.className =
          "motion-keyframe-item" +
          (key.id === selectedKeyframeId ? " is-selected" : "") +
          (key.frame === frame ? " is-at-playhead" : "");
        button.dataset.keyframeId = key.id;
        button.setAttribute(
          "aria-pressed",
          String(key.id === selectedKeyframeId),
        );
        const position = document.createElement("span");
        position.className = "motion-keyframe-frame";
        position.textContent = "F " + String(key.frame).padStart(4, "0");
        const value = document.createElement("span");
        value.className = "motion-keyframe-number";
        value.textContent = String(Number(key.value.toFixed(3)));
        const mode = document.createElement("span");
        mode.className = "motion-keyframe-mode";
        mode.textContent = key.interpolation.toUpperCase();
        button.append(position, value, mode);
        keyframeList.append(button);
      }
      animationStatus.textContent =
        track.keyframes.length +
        " KEYFRAME" +
        (track.keyframes.length === 1 ? "" : "S") +
        " / " +
        propertySelect.value.toUpperCase();
    }
    keyframeValue.disabled = !selectedKey;
    keyframeInterpolation.disabled = !selectedKey;
    updateKeyframeButton.disabled = !selectedKey;
    deleteKeyframeButton.disabled = !selectedKey;
    keyframeValue.value = selectedKey ? String(selectedKey.value) : "";
    keyframeInterpolation.value = selectedKey?.interpolation ?? "linear";
    addKeyframeButton.disabled = !scene || !layerSelect.value;
  }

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
    renderAnimationEditor(project, frame);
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
      timeline: { ...project.timeline, workRange: nextRange },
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
  function reportAnimationError(error) {
    animationStatus.dataset.state = "error";
    animationStatus.textContent = error.message;
  }
  function addKeyframe() {
    try {
      if (playing) pause();
      const project = getProject();
      const scene = activeScene(project);
      const layer = flattenLayers(scene?.layers ?? []).find(
        (item) => item.layer.id === layerSelect.value,
      )?.layer;
      const property = propertySelect.value;
      if (!scene || !layer) throw new Error("Select a scene object first.");
      const frame = transport.getState().frame;
      const currentTrack = activeTrack(project);
      const evaluated = evaluateAnimationTracks(
        project.timeline.animationTracks ?? [],
        {
          sceneId: scene.id,
          frame,
        },
      ).find((item) => item.layerId === layer.id);
      const value =
        evaluated?.properties[property] ?? basePropertyValue(layer, property);
      if (!Number.isFinite(value))
        throw new Error(
          "The selected object has no finite " + property + " value.",
        );
      const keyAtFrame = currentTrack?.keyframes.find(
        (item) => item.frame === frame,
      );
      const keyframeId = keyAtFrame?.id ?? createId("keyframe");
      const nextTimeline = setAnimationKeyframe(project.timeline, {
        trackId: currentTrack?.id ?? createId("animation-track"),
        keyframeId,
        sceneId: scene.id,
        layerId: layer.id,
        property,
        frame,
        value,
        interpolation: keyAtFrame?.interpolation ?? "linear",
      });
      selectedKeyframeId = keyframeId;
      setProject({ ...project, timeline: nextTimeline });
      animationStatus.dataset.state = "normal";
      animationStatus.textContent = "KEYFRAME SET / F " + frame;
    } catch (error) {
      reportAnimationError(error);
    }
  }
  function updateKeyframe() {
    try {
      const project = getProject();
      const track = activeTrack(project);
      if (!track || !selectedKeyframeId)
        throw new Error("Select a keyframe to edit.");
      const value = Number(keyframeValue.value);
      if (!Number.isFinite(value))
        throw new Error("Keyframe value must be a finite number.");
      const timeline = updateAnimationKeyframe(
        project.timeline,
        track.id,
        selectedKeyframeId,
        {
          value,
          interpolation: keyframeInterpolation.value,
        },
      );
      setProject({ ...project, timeline });
      animationStatus.dataset.state = "normal";
      animationStatus.textContent = "KEYFRAME UPDATED";
    } catch (error) {
      reportAnimationError(error);
    }
  }
  function deleteKeyframe() {
    try {
      const project = getProject();
      const track = activeTrack(project);
      if (!track || !selectedKeyframeId)
        throw new Error("Select a keyframe to delete.");
      const timeline = removeAnimationKeyframe(
        project.timeline,
        track.id,
        selectedKeyframeId,
      );
      selectedKeyframeId = "";
      setProject({ ...project, timeline });
      animationStatus.dataset.state = "normal";
      animationStatus.textContent = "KEYFRAME REMOVED";
    } catch (error) {
      reportAnimationError(error);
    }
  }

  playButton.addEventListener("click", play);
  pauseButton.addEventListener("click", pause);
  backButton.addEventListener("click", () =>
    setFrame(transport.getState().frame - 1),
  );
  forwardButton.addEventListener("click", () =>
    setFrame(transport.getState().frame + 1),
  );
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
    const endFrameExclusive = Math.max(
      state.frame + 1,
      state.workRange.endFrameExclusive,
    );
    if (endFrameExclusive <= state.durationFrames)
      persistWorkRange({ startFrame: state.frame, endFrameExclusive });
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
  layerSelect.addEventListener("change", () => {
    selectedKeyframeId = "";
    renderAnimationEditor();
  });
  propertySelect.addEventListener("change", () => {
    selectedKeyframeId = "";
    renderAnimationEditor();
  });
  addKeyframeButton.addEventListener("click", addKeyframe);
  updateKeyframeButton.addEventListener("click", updateKeyframe);
  deleteKeyframeButton.addEventListener("click", deleteKeyframe);
  keyframeList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-keyframe-id]");
    if (!button) return;
    const keyframe = activeTrack()?.keyframes.find(
      (item) => item.id === button.dataset.keyframeId,
    );
    if (!keyframe) return;
    selectedKeyframeId = keyframe.id;
    setFrame(keyframe.frame);
  });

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
      selectedKeyframeId = "";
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
