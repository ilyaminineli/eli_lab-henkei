import { mapClipProjectFrameToSourcePosition } from "./create-media-clip.js";
import { resolveHENKEIProjectFrameRate } from "./rational-time-conversion.js";

export function evaluateMediaTimelineAtFrame(project, frame) {
  if (!project || !Number.isSafeInteger(frame) || frame < 0)
    throw new TypeError(
      "Timeline evaluation requires a project and non-negative integer frame.",
    );
  const durationFrames = project.timeline?.durationFrames ?? 0;
  if (frame >= durationFrames)
    return Object.freeze({
      frame,
      activeClips: Object.freeze([]),
      activeVideoClips: Object.freeze([]),
      activeAudioClips: Object.freeze([]),
      activeVideoClip: null,
    });
  const activeClips = [];
  const activeVideoClips = [];
  const activeAudioClips = [];
  const tracks = project.timeline?.tracks ?? [];
  for (let trackIndex = 0; trackIndex < tracks.length; trackIndex += 1) {
    const track = tracks[trackIndex];
    if (track?.type !== "media-track" || track.hidden) continue;
    for (
      let clipIndex = 0;
      clipIndex < (track.clips ?? []).length;
      clipIndex += 1
    ) {
      const clip = track.clips[clipIndex];
      const sourcePosition = mapClipProjectFrameToSourcePosition({
        clip,
        projectFrame: frame,
        projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
      });
      if (!sourcePosition) continue;
      const asset = (project.assets ?? []).find(
        (item) => item.id === clip.assetId && item.source?.id === clip.sourceId,
      );
      if (!asset) continue;
      const item = Object.freeze({
        trackId: track.id,
        trackIndex,
        clipIndex,
        track,
        clip,
        asset,
        sourcePosition,
      });
      activeClips.push(item);
      if (track.kind === "video") activeVideoClips.push(item);
      else if (track.kind === "audio" && !track.muted)
        activeAudioClips.push(item);
    }
  }
  return Object.freeze({
    frame,
    activeClips: Object.freeze(activeClips),
    activeVideoClips: Object.freeze(activeVideoClips),
    activeAudioClips: Object.freeze(activeAudioClips),
    // Later tracks and later clips in the same track are topmost.
    activeVideoClip: activeVideoClips[activeVideoClips.length - 1] ?? null,
  });
}

/** Schedule active audio clips without blocking the project-frame renderer. */
export function createMediaTimelinePlaybackController({
  getProject,
  mediaRuntime,
  onStatus = () => {},
}) {
  let playing = false;
  let lastFrame = null;
  let generation = 0;
  const active = new Map();
  const pending = new Map();
  const failedSources = new Set();

  function stopClip(clipId) {
    const handle = active.get(clipId);
    if (handle) mediaRuntime.stopAudioPlayback(handle);
    active.delete(clipId);
  }
  function stopAll() {
    generation += 1;
    for (const clipId of active.keys()) stopClip(clipId);
    pending.clear();
    lastFrame = null;
  }

  async function startClip(item, frame, token) {
    const { clip, asset } = item;
    const sourceId = asset.source.id;
    if (
      failedSources.has(sourceId) ||
      pending.has(clip.id) ||
      active.has(clip.id)
    )
      return;
    pending.set(clip.id, token);
    try {
      let project = getProject();
      let position = await mediaRuntime.getClipAudioPosition({
        asset,
        clip,
        projectFrame: frame,
        projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
      });
      if (!position || !playing || token !== generation) return;
      project = getProject();
      const current = evaluateMediaTimelineAtFrame(project, lastFrame ?? frame);
      const currentItem = current.activeAudioClips.find(
        (entry) => entry.clip.id === clip.id,
      );
      if (!currentItem) return;
      if (lastFrame !== frame) {
        position = await mediaRuntime.getClipAudioPosition({
          asset: currentItem.asset,
          clip: currentItem.clip,
          projectFrame: lastFrame,
          projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
        });
      }
      if (!position || !playing || token !== generation) return;
      const handle = await mediaRuntime.playAudioBuffer(currentItem.asset, {
        samplePosition: position.samplePosition,
        playbackRate: position.playbackRate,
        reverse: position.reverse,
        durationSeconds: position.durationSeconds,
      });
      if (!playing || token !== generation) {
        if (handle) mediaRuntime.stopAudioPlayback(handle);
        return;
      }
      if (handle) active.set(clip.id, handle);
    } catch (error) {
      failedSources.add(sourceId);
      onStatus(
        "AUDIO SOURCE SKIPPED / " +
          (asset.name ?? asset.id) +
          " / " +
          error.message,
      );
    } finally {
      if (pending.get(clip.id) === token) pending.delete(clip.id);
    }
  }

  function updateFrame(frame) {
    if (!playing) return;
    if (lastFrame !== null && frame < lastFrame) stopAll();
    lastFrame = frame;
    const token = generation;
    let evaluation;
    try {
      evaluation = evaluateMediaTimelineAtFrame(getProject(), frame);
    } catch (error) {
      onStatus("TIMELINE EVALUATION FAILED / " + error.message);
      return;
    }
    const desired = new Set(
      evaluation.activeAudioClips.map((item) => item.clip.id),
    );
    for (const clipId of active.keys())
      if (!desired.has(clipId)) stopClip(clipId);
    for (const item of evaluation.activeAudioClips)
      void startClip(item, frame, token);
  }

  function setPlaying(nextPlaying, frame = 0) {
    if (!nextPlaying) {
      playing = false;
      stopAll();
      return;
    }
    if (playing) return;
    playing = true;
    lastFrame = null;
    failedSources.clear();
    updateFrame(frame);
  }

  return Object.freeze({
    setPlaying,
    updateFrame,
    stop: () => setPlaying(false),
    getState: () =>
      Object.freeze({
        playing,
        activeAudioClips: active.size,
        pendingAudioClips: pending.size,
        failedSources: failedSources.size,
      }),
    dispose() {
      playing = false;
      stopAll();
      failedSources.clear();
    },
  });
}
