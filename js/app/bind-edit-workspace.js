import { query } from "../shared/dom/query.js";
import {
  createMediaTrack,
  createMediaClip,
  getAssetSourceTimebase,
} from "../core/media/create-media-clip.js";
import { evaluateMediaTimelineAtFrame } from "../core/media/evaluate-media-timeline.js";
import { resolveHENKEIProjectFrameRate } from "../core/media/rational-time-conversion.js";
import {
  splitClipAtProjectFrame,
  duplicateMediaClip,
  snapProjectFrameToClipEdges,
  moveMediaClips,
  reorderMediaTrack,
  updateMediaTrack,
} from "../core/media/edit-media-timeline.js";

function option(label, value) {
  const item = document.createElement("option");
  item.value = value;
  item.textContent = label;
  return item;
}
function rationalText(value) {
  return value.numerator + "/" + value.denominator;
}
function parseRationalText(value, label) {
  const text = String(value).trim();
  const parts = text.split("/");
  let numerator, denominator;
  if (parts.length === 2) {
    numerator = Number(parts[0]);
    denominator = Number(parts[1]);
  } else if (parts.length === 1 && /^\d+(?:\.\d{1,6})?$/.test(text)) {
    const decimals = text.split(".")[1]?.length ?? 0;
    denominator = 10 ** decimals;
    numerator = Math.round(Number(text) * denominator);
  } else {
    throw new TypeError(label + " must be a decimal or rational number (n/d).");
  }
  if (
    !Number.isSafeInteger(numerator) ||
    !Number.isSafeInteger(denominator) ||
    numerator < 0 ||
    denominator <= 0
  )
    throw new RangeError(
      label + " must be a non-negative safe rational number.",
    );
  return { numerator, denominator };
}
function drawImageContain(context, image, width, height) {
  context.clearRect(0, 0, width, height);
  const sourceWidth = image.width ?? image.naturalWidth;
  const sourceHeight = image.height ?? image.naturalHeight;
  if (!sourceWidth || !sourceHeight) return;
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  context.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}
function drawWaveform(context, waveform, width, height) {
  context.clearRect(0, 0, width, height);
  const peaks = waveform.peaks;
  const middle = height / 2;
  const bucketWidth = width / Math.max(1, waveform.bucketCount);
  context.beginPath();
  for (let index = 0; index < waveform.bucketCount; index += 1) {
    const min = peaks[index * 2];
    const max = peaks[index * 2 + 1];
    const x = index * bucketWidth;
    context.moveTo(x, middle - max * middle);
    context.lineTo(x, middle - min * middle);
  }
  context.stroke();
}

export function bindEditWorkspace({
  getProject,
  setProject,
  getFrame = () => 0,
  mediaRuntime,
  getResolvedExternalSource = () => null,
}) {
  const sourceSelect = query("#edit-source-select");
  const previewButton = query("#edit-preview-source");
  const previewModeButton = query("#edit-preview-mode");
  const previewCanvas = query("#edit-preview-canvas");
  const previewContext = previewCanvas.getContext("2d");
  const previewPlaceholder = query("#edit-preview-placeholder");
  const previewInfo = query("#edit-preview-info");
  const fontPreview = query("#edit-font-preview");
  const audioPlay = query("#edit-audio-play");
  const audioStop = query("#edit-audio-stop");
  const trackSelect = query("#edit-track-select");
  const addVideoTrack = query("#edit-add-video-track");
  const addAudioTrack = query("#edit-add-audio-track");
  const addClipButton = query("#edit-add-clip");
  const clipList = query("#edit-clip-list");
  const timelineRuler = query("#edit-timeline-ruler");
  const snapToggle = query("#edit-snap-toggle");
  const trackName = query("#edit-track-name");
  const trackRename = query("#edit-track-rename");
  const trackUp = query("#edit-track-up");
  const trackDown = query("#edit-track-down");
  const trackMute = query("#edit-track-mute");
  const trackHide = query("#edit-track-hide");
  const trackLock = query("#edit-track-lock");
  const clipStart = query("#edit-clip-start");
  const clipDuration = query("#edit-clip-duration");
  const clipSourceIn = query("#edit-clip-source-in");
  const clipSourceOut = query("#edit-clip-source-out");
  const clipRate = query("#edit-clip-rate");
  const clipReverse = query("#edit-clip-reverse");
  const clipUnit = query("#edit-clip-unit");
  const clipApply = query("#edit-clip-apply");
  const clipSplit = query("#edit-clip-split");
  const clipDuplicate = query("#edit-clip-duplicate");
  const clipRemove = query("#edit-clip-remove");
  const status = query("#edit-status");

  let selectedAssetId = "";
  let selectedTrackId = "";
  let selectedClipId = "";
  const selectedClipIds = new Set();
  let previewRevision = 0;
  let previewMode = "program";
  let activeAudioHandle = null;
  let previewObjectUrl = null;
  let clipGesture = null;
  let suppressNextClipClick = false;

  function projectAssets(project = getProject()) {
    return project.assets ?? [];
  }
  function mediaTracks(project = getProject()) {
    return (project.timeline?.tracks ?? []).filter(
      (track) => track?.type === "media-track",
    );
  }
  function findAsset(assetId, project = getProject()) {
    return projectAssets(project).find((asset) => asset.id === assetId) ?? null;
  }
  function selectedTrack(project = getProject()) {
    return (
      mediaTracks(project).find((track) => track.id === selectedTrackId) ?? null
    );
  }
  function selectedClip(project = getProject()) {
    const track = selectedTrack(project);
    return track?.clips.find((clip) => clip.id === selectedClipId) ?? null;
  }
  function selectedAsset(project = getProject()) {
    const clip = selectedClip(project);
    return findAsset(clip?.assetId ?? selectedAssetId, project);
  }
  function setStatus(message, isError = false) {
    status.textContent = message;
    status.dataset.state = isError ? "error" : "normal";
  }

  function renderClipInspector() {
    const clip = selectedClip();
    const asset = clip ? findAsset(clip.assetId) : null;
    const track = selectedTrack();
    const disabled = !clip || !asset || track?.locked;
    for (const control of [
      clipStart,
      clipDuration,
      clipSourceIn,
      clipSourceOut,
      clipRate,
      clipReverse,
      clipApply,
      clipSplit,
      clipDuplicate,
      clipRemove,
    ])
      control.disabled = disabled;
    if (!clip || !asset) {
      clipUnit.textContent = "NO CLIP SELECTED";
      return;
    }
    clipStart.value = String(clip.startFrame);
    clipDuration.value = String(clip.durationFrames);
    clipSourceIn.value = rationalText(clip.sourceRange.in);
    clipSourceOut.value = rationalText(clip.sourceRange.out);
    clipRate.value = rationalText(clip.playbackRate);
    clipReverse.checked = clip.reverse;
    clipUnit.textContent =
      (track?.locked ? "TRACK LOCKED / " : "") +
      clip.sourceRange.unit.toUpperCase() +
      " / " +
      clip.sourceRange.unitsPerSecond.numerator +
      "/" +
      clip.sourceRange.unitsPerSecond.denominator +
      " UNITS PER SECOND";
  }

  function renderTrackControls() {
    const track = selectedTrack();
    const disabled = !track;
    for (const control of [
      trackName,
      trackRename,
      trackUp,
      trackDown,
      trackMute,
      trackHide,
      trackLock,
    ])
      control.disabled = disabled;
    if (!track) {
      trackName.value = "";
      return;
    }
    trackName.value = track.name;
    trackMute.textContent = track.muted ? "UNMUTE" : "MUTE";
    trackHide.textContent = track.hidden ? "SHOW" : "HIDE";
    trackLock.textContent = track.locked ? "UNLOCK" : "LOCK";
  }

  function renderTimeline(project, frame) {
    const duration = project.timeline.durationFrames;
    timelineRuler.replaceChildren();
    for (let index = 0; index <= 10; index += 1) {
      const mark = document.createElement("span");
      mark.className = "edit-ruler-mark";
      mark.style.left = index * 10 + "%";
      mark.textContent = String(Math.round((duration * index) / 10));
      timelineRuler.append(mark);
    }
    const playheadPosition = Math.max(
      0,
      Math.min(100, (frame / duration) * 100),
    );
    const rulerPlayhead = document.createElement("span");
    rulerPlayhead.className = "edit-playhead-marker";
    rulerPlayhead.style.left = playheadPosition + "%";
    timelineRuler.append(rulerPlayhead);

    clipList.replaceChildren();
    const tracks = mediaTracks(project);
    for (const track of tracks) {
      const lane = document.createElement("section");
      lane.className =
        "edit-track-lane" +
        (track.muted ? " is-muted" : "") +
        (track.hidden ? " is-hidden" : "");
      lane.dataset.trackId = track.id;
      const heading = document.createElement("div");
      heading.className = "edit-track-lane-head";
      heading.textContent =
        track.name +
        " / " +
        track.kind.toUpperCase() +
        (track.locked ? " / LOCKED" : "");
      lane.append(heading);
      const canvas = document.createElement("div");
      canvas.className = "edit-track-lane-canvas";
      canvas.dataset.trackId = track.id;
      for (const clip of track.clips) {
        const asset = findAsset(clip.assetId, project);
        const block = document.createElement("button");
        block.type = "button";
        block.className =
          "edit-clip-block" +
          (selectedClipIds.has(clip.id) ? " is-selected" : "") +
          (selectedClipIds.size > 1 && selectedClipIds.has(clip.id)
            ? " is-multi-selected"
            : "");
        block.dataset.clipId = clip.id;
        block.dataset.trackId = track.id;
        block.style.left = (clip.startFrame / duration) * 100 + "%";
        block.style.width =
          Math.max(0.4, (clip.durationFrames / duration) * 100) + "%";
        block.textContent = asset?.name ?? clip.assetId;
        block.title =
          (asset?.name ?? clip.assetId) +
          " / " +
          clip.startFrame +
          "–" +
          (clip.startFrame + clip.durationFrames) +
          " / " +
          clip.durationFrames +
          " FRAMES";
        canvas.append(block);
      }
      const marker = document.createElement("span");
      marker.className = "edit-playhead-marker";
      marker.style.left = playheadPosition + "%";
      canvas.append(marker);
      lane.append(canvas);
      clipList.append(lane);
    }
    if (!tracks.length) {
      const empty = document.createElement("p");
      empty.className = "edit-track-empty";
      empty.textContent = "CREATE A VIDEO OR AUDIO TRACK";
      clipList.append(empty);
    }
  }

  function render() {
    const project = getProject();
    const assets = projectAssets(project);
    if (!assets.some((asset) => asset.id === selectedAssetId))
      selectedAssetId = assets[0]?.id ?? "";
    sourceSelect.replaceChildren(option("SELECT SOURCE", ""));
    for (const asset of assets)
      sourceSelect.append(
        option(asset.name + " / " + asset.kind.toUpperCase(), asset.id),
      );
    sourceSelect.value = selectedAssetId;

    const tracks = mediaTracks(project);
    if (!tracks.some((track) => track.id === selectedTrackId))
      selectedTrackId = tracks[0]?.id ?? "";
    trackSelect.replaceChildren(option("SELECT TRACK", ""));
    for (const track of tracks)
      trackSelect.append(
        option(track.name + " / " + track.kind.toUpperCase(), track.id),
      );
    trackSelect.value = selectedTrackId;
    const activeTrack = selectedTrack(project);
    if (activeTrack) {
      const validIds = new Set(activeTrack.clips.map((clip) => clip.id));
      for (const id of selectedClipIds)
        if (!validIds.has(id)) selectedClipIds.delete(id);
      if (!validIds.has(selectedClipId))
        selectedClipId = selectedClipIds.values().next().value ?? "";
    } else {
      selectedClipIds.clear();
      selectedClipId = "";
    }
    renderTrackControls();
    renderTimeline(project, getFrame());
    const asset = selectedAsset(project);
    addClipButton.disabled =
      !asset || !["video", "audio", "image-sequence"].includes(asset.kind);
    renderClipInspector();
    void renderPreview(getFrame());
  }

  function drawMessage(message) {
    previewContext.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    previewPlaceholder.hidden = false;
    previewPlaceholder.textContent = message;
    fontPreview.hidden = true;
    audioPlay.disabled = true;
    audioStop.disabled = !activeAudioHandle;
    previewInfo.textContent = message;
  }

  async function renderPreview(frame = getFrame()) {
    const revision = ++previewRevision;
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    const project = getProject();
    const selected = selectedClip(project);
    const evaluation = evaluateMediaTimelineAtFrame(project, frame);
    const timelineClip =
      evaluation.activeVideoClip?.clip ??
      evaluation.activeAudioClips[0]?.clip ??
      null;
    const clip = previewMode === "program" ? timelineClip : selected;
    const asset = clip
      ? findAsset(clip.assetId, project)
      : findAsset(selectedAssetId, project);
    previewModeButton.textContent =
      previewMode === "program" ? "PROGRAM MONITOR" : "SOURCE MONITOR";
    const playheadPercent = Math.max(
      0,
      Math.min(100, (frame / project.timeline.durationFrames) * 100),
    );
    for (const marker of [timelineRuler, clipList].flatMap((root) => [
      ...root.querySelectorAll(".edit-playhead-marker"),
    ]))
      marker.style.left = playheadPercent + "%";
    if (asset?.kind !== "audio" && activeAudioHandle) {
      mediaRuntime.stopAudioPlayback(activeAudioHandle);
      activeAudioHandle = null;
    }
    previewContext.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    previewPlaceholder.hidden = false;
    fontPreview.hidden = true;
    audioPlay.disabled = true;
    audioStop.disabled = !activeAudioHandle;
    if (!asset) {
      drawMessage("SELECT A PROJECT SOURCE");
      return;
    }
    try {
      if (asset.kind === "image" || asset.kind === "vector") {
        let imageSource = asset.data ?? null;
        if (!imageSource) {
          const resource = getResolvedExternalSource(asset.source?.id);
          if (resource) {
            previewObjectUrl = URL.createObjectURL(resource);
            imageSource = previewObjectUrl;
          }
        }
        if (!imageSource) {
          drawMessage("IMAGE SOURCE UNAVAILABLE / RELINK SOURCE");
          return;
        }
        const image = new Image();
        image.src = imageSource;
        if (typeof image.decode === "function") await image.decode();
        else
          await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = () =>
              reject(new Error("Image source could not be decoded."));
          });
        if (revision !== previewRevision) return;
        drawImageContain(
          previewContext,
          image,
          previewCanvas.width,
          previewCanvas.height,
        );
        previewPlaceholder.hidden = true;
        previewInfo.textContent =
          asset.name + " / " + image.naturalWidth + "×" + image.naturalHeight;
        return;
      }
      if (asset.kind === "font") {
        fontPreview.hidden = false;
        fontPreview.style.fontFamily = JSON.stringify(
          asset.mediaMetadata?.family ?? "sans-serif",
        );
        fontPreview.textContent = "Aa Bb Cc 0123456789 — 変形 / 日本語";
        previewPlaceholder.hidden = true;
        previewInfo.textContent =
          "FONT / " + (asset.mediaMetadata?.family ?? asset.name);
        return;
      }
      if (asset.kind === "audio") {
        const waveform = await mediaRuntime.getAudioWaveform(asset, {
          samplesPerBucket: 512,
        });
        if (revision !== previewRevision) return;
        previewContext.strokeStyle = "#d6d6d6";
        drawWaveform(
          previewContext,
          waveform,
          previewCanvas.width,
          previewCanvas.height,
        );
        previewPlaceholder.hidden = true;
        audioPlay.disabled = false;
        previewInfo.textContent =
          asset.name +
          " / " +
          waveform.sampleRate +
          " HZ / " +
          waveform.bucketCount +
          " PEAK BINS";
        return;
      }
      if (asset.kind === "image-sequence") {
        const position = clip
          ? null
          : asset.source.imageSequence.frames[0]?.frameNumber;
        const result = clip
          ? await mediaRuntime.getClipVideoFrame({
              asset,
              clip,
              projectFrame: frame,
              projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
            })
          : await mediaRuntime.decodeSequenceFrame(asset, position);
        if (revision !== previewRevision) return;
        if (result.status !== "available") {
          drawMessage(
            result.status === "missing-gap"
              ? "MISSING FRAME " + result.frameNumber
              : "SEQUENCE FRAME UNAVAILABLE / " + result.status.toUpperCase(),
          );
          return;
        }
        drawImageContain(
          previewContext,
          result.resource,
          previewCanvas.width,
          previewCanvas.height,
        );
        previewPlaceholder.hidden = true;
        previewInfo.textContent =
          asset.name +
          " / SOURCE FRAME " +
          result.frameNumber +
          (result.cached ? " / CACHED" : "");
        return;
      }
      if (asset.kind === "video") {
        let result;
        if (clip) {
          result = await mediaRuntime.getClipVideoFrame({
            asset,
            clip,
            projectFrame: frame,
            projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
          });
        } else {
          const timebase = getAssetSourceTimebase(asset);
          result = await mediaRuntime.decodeVideoFrame(asset, {
            unit: timebase.unit,
            position: timebase.sourceIn,
          });
        }
        if (revision !== previewRevision) return;
        if (result.status !== "available") {
          drawMessage(
            "VIDEO FRAME UNAVAILABLE / " + result.status.toUpperCase(),
          );
          return;
        }
        drawImageContain(
          previewContext,
          result.resource,
          previewCanvas.width,
          previewCanvas.height,
        );
        previewPlaceholder.hidden = true;
        previewInfo.textContent =
          asset.name +
          " / " +
          result.sourceTime.numerator +
          "/" +
          result.sourceTime.denominator +
          " S";
        return;
      }
      drawMessage("NO PREVIEW ADAPTER FOR " + asset.kind.toUpperCase());
    } catch (error) {
      if (revision === previewRevision)
        drawMessage("PREVIEW ERROR / " + error.message);
    }
  }

  function addTrack(kind) {
    const project = getProject();
    const track = createMediaTrack({
      kind,
      name:
        kind === "video"
          ? "VIDEO " +
            (mediaTracks(project).filter((item) => item.kind === "video")
              .length +
              1)
          : "AUDIO " +
            (mediaTracks(project).filter((item) => item.kind === "audio")
              .length +
              1),
    });
    setProject({
      ...project,
      timeline: {
        ...project.timeline,
        tracks: [...project.timeline.tracks, track],
      },
    });
    selectedTrackId = track.id;
    selectedClipId = "";
    selectedClipIds.clear();
    render();
  }

  function addClip() {
    const project = getProject();
    const asset = findAsset(selectedAssetId, project);
    if (!asset || !["video", "audio", "image-sequence"].includes(asset.kind))
      return;
    try {
      const kind = asset.kind === "audio" ? "audio" : "video";
      let track = selectedTrack(project);
      if (!track || track.kind !== kind || track.locked) {
        track = createMediaTrack({
          kind,
          name:
            kind === "audio"
              ? "AUDIO " +
                (mediaTracks(project).filter((item) => item.kind === kind)
                  .length +
                  1)
              : "VIDEO " +
                (mediaTracks(project).filter((item) => item.kind === kind)
                  .length +
                  1),
        });
      }
      const requestedStart = getFrame();
      const startFrame = snapToggle.checked
        ? snapProjectFrameToClipEdges({
            frame: requestedStart,
            tracks: project.timeline.tracks,
            threshold: 3,
          })
        : requestedStart;
      const remainingFrames = project.timeline.durationFrames - startFrame;
      if (remainingFrames < 1)
        throw new Error("The playhead is at the end of the project.");
      const clip = createMediaClip({
        asset,
        startFrame,
        durationFrames: remainingFrames,
        projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
      });
      const tracks = mediaTracks(project).some((item) => item.id === track.id)
        ? project.timeline.tracks.map((item) =>
            item.id === track.id
              ? { ...item, clips: [...item.clips, clip] }
              : item,
          )
        : [...project.timeline.tracks, { ...track, clips: [clip] }];
      setProject({ ...project, timeline: { ...project.timeline, tracks } });
      selectedTrackId = track.id;
      selectedClipId = clip.id;
      previewMode = "program";
      selectedClipIds.clear();
      selectedClipIds.add(clip.id);
      setStatus(
        "CLIP ADDED / " + asset.name + " / " + clip.durationFrames + " FRAMES",
      );
      render();
    } catch (error) {
      setStatus("CLIP ADD FAILED / " + error.message, true);
    }
  }

  function applyClipChanges() {
    const project = getProject();
    const track = selectedTrack(project);
    const clip = selectedClip(project);
    const asset = clip ? findAsset(clip.assetId, project) : null;
    if (!track || !clip || !asset || track.locked) return;
    try {
      const rawStartFrame = Number(clipStart.value);
      const nextStartFrame = snapToggle.checked
        ? snapProjectFrameToClipEdges({
            frame: rawStartFrame,
            tracks: project.timeline.tracks,
            threshold: 3,
            excludeClipId: clip.id,
          })
        : rawStartFrame;
      if (
        !Number.isSafeInteger(nextStartFrame) ||
        nextStartFrame < 0 ||
        nextStartFrame >= project.timeline.durationFrames
      )
        throw new RangeError("Clip start must be inside the project duration.");
      const requestedDuration = Number(clipDuration.value);
      const updated = createMediaClip({
        asset,
        id: clip.id,
        startFrame: nextStartFrame,
        durationFrames: Math.min(
          requestedDuration,
          project.timeline.durationFrames - nextStartFrame,
        ),
        sourceRange: {
          in: parseRationalText(clipSourceIn.value, "Source in"),
          out: parseRationalText(clipSourceOut.value, "Source out"),
          unit: clip.sourceRange.unit,
          unitsPerSecond: clip.sourceRange.unitsPerSecond,
        },
        playbackRate: parseRationalText(clipRate.value, "Playback rate"),
        reverse: clipReverse.checked,
        projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
      });
      const tracks = project.timeline.tracks.map((item) =>
        item.id === track.id
          ? {
              ...item,
              clips: item.clips.map((entry) =>
                entry.id === clip.id ? updated : entry,
              ),
            }
          : item,
      );
      setProject({ ...project, timeline: { ...project.timeline, tracks } });
      setStatus(
        "CLIP UPDATED / DURATION CLAMPED TO " +
          updated.durationFrames +
          " FRAMES",
      );
      render();
    } catch (error) {
      setStatus("CLIP UPDATE FAILED / " + error.message, true);
    }
  }

  function removeClip() {
    const project = getProject();
    const track = selectedTrack(project);
    if (!track || track.locked || !selectedClipIds.size) return;
    const removed = new Set(selectedClipIds);
    const tracks = project.timeline.tracks.map((item) =>
      item.id === track.id
        ? { ...item, clips: item.clips.filter((clip) => !removed.has(clip.id)) }
        : item,
    );
    selectedClipIds.clear();
    selectedClipId = "";
    setProject({ ...project, timeline: { ...project.timeline, tracks } });
    setStatus("REMOVED " + removed.size + " CLIP(S)");
    render();
  }

  function splitSelectedClip() {
    const project = getProject();
    const track = selectedTrack(project);
    if (!track || track.locked || !selectedClipIds.size) return;
    const playhead = getFrame();
    const splitIds = new Set();
    const nextClips = [];
    let splitCount = 0;
    try {
      for (const clip of track.clips) {
        if (!selectedClipIds.has(clip.id)) {
          nextClips.push(clip);
          continue;
        }
        const asset = findAsset(clip.assetId, project);
        const parts = splitClipAtProjectFrame({
          clip,
          asset,
          projectFrame: playhead,
          projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
        });
        if (!parts) {
          nextClips.push(clip);
          continue;
        }
        nextClips.push(parts.left, parts.right);
        splitIds.add(parts.right.id);
        splitCount += 1;
      }
      if (!splitCount) {
        setStatus("MOVE THE PLAYHEAD INSIDE A SELECTED CLIP TO SPLIT");
        return;
      }
      const tracks = project.timeline.tracks.map((item) =>
        item.id === track.id ? { ...item, clips: nextClips } : item,
      );
      selectedClipIds.clear();
      for (const id of splitIds) selectedClipIds.add(id);
      selectedClipId = splitIds.values().next().value ?? "";
      setProject({ ...project, timeline: { ...project.timeline, tracks } });
      setStatus("SPLIT " + splitCount + " CLIP(S) AT FRAME " + playhead);
      render();
    } catch (error) {
      setStatus("CLIP SPLIT FAILED / " + error.message, true);
    }
  }

  function duplicateSelectedClips() {
    const project = getProject();
    const track = selectedTrack(project);
    if (!track || track.locked || !selectedClipIds.size) return;
    try {
      const duplicates = [];
      for (const clip of track.clips) {
        if (!selectedClipIds.has(clip.id)) continue;
        const startFrame = clip.startFrame + clip.durationFrames;
        if (startFrame + clip.durationFrames > project.timeline.durationFrames)
          throw new RangeError(
            "There is not enough project duration after " +
              clip.id +
              " to duplicate it.",
          );
        duplicates.push(
          duplicateMediaClip({
            clip,
            asset: findAsset(clip.assetId, project),
            startFrame,
            projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
          }),
        );
      }
      if (!duplicates.length) return;
      const tracks = project.timeline.tracks.map((item) =>
        item.id === track.id
          ? { ...item, clips: [...item.clips, ...duplicates] }
          : item,
      );
      selectedClipIds.clear();
      for (const clip of duplicates) selectedClipIds.add(clip.id);
      selectedClipId = duplicates[0].id;
      setProject({ ...project, timeline: { ...project.timeline, tracks } });
      setStatus("DUPLICATED " + duplicates.length + " CLIP(S)");
      render();
    } catch (error) {
      setStatus("CLIP DUPLICATION FAILED / " + error.message, true);
    }
  }

  function renameTrack() {
    const track = selectedTrack();
    if (!track) return;
    try {
      const project = updateMediaTrack(getProject(), track.id, {
        name: trackName.value,
      });
      setProject(project);
      setStatus("TRACK RENAMED");
      render();
    } catch (error) {
      setStatus("TRACK RENAME FAILED / " + error.message, true);
    }
  }

  function changeTrack(patch) {
    const track = selectedTrack();
    if (!track) return;
    try {
      setProject(updateMediaTrack(getProject(), track.id, patch));
      render();
    } catch (error) {
      setStatus("TRACK UPDATE FAILED / " + error.message, true);
    }
  }

  function moveActiveTrack(direction) {
    const track = selectedTrack();
    if (!track) return;
    try {
      setProject(reorderMediaTrack(getProject(), track.id, direction));
      render();
    } catch (error) {
      setStatus("TRACK REORDER FAILED / " + error.message, true);
    }
  }

  function moveClipGestureDelta(state, clientX) {
    return Math.round(
      ((clientX - state.startClientX) / state.laneWidth) * state.durationFrames,
    );
  }

  function previewClipGesture(state, deltaFrames) {
    const result = moveMediaClips({
      project: state.project,
      trackId: state.trackId,
      clipIds: state.clipIds,
      deltaFrames,
      snapThreshold: snapToggle.checked ? 3 : 0,
    });
    state.appliedDelta = result.appliedDelta;
    const sourceTrack = mediaTracks(state.project).find(
      (track) => track.id === state.trackId,
    );
    for (const id of state.clipIds) {
      const sourceClip = sourceTrack?.clips.find((clip) => clip.id === id);
      const block = [...clipList.querySelectorAll("[data-clip-id]")].find(
        (item) => item.dataset.clipId === id,
      );
      if (!sourceClip || !block) continue;
      block.style.left =
        ((sourceClip.startFrame + result.appliedDelta) / state.durationFrames) *
          100 +
        "%";
      block.classList.toggle("is-dragging", result.appliedDelta !== 0);
    }
  }

  function beginClipGesture(event) {
    if (event.button !== 0) return;
    const button = event.target.closest("[data-clip-id]");
    if (!button) return;
    const project = getProject();
    const trackId = button.dataset.trackId;
    const track = mediaTracks(project).find((item) => item.id === trackId);
    const clip = track?.clips.find((item) => item.id === button.dataset.clipId);
    const lane = button.closest(".edit-track-lane-canvas");
    const laneBounds = lane?.getBoundingClientRect();
    if (!track || track.locked || !clip || !laneBounds?.width) return;

    let ids;
    if (selectedTrackId === trackId && selectedClipIds.has(clip.id)) {
      ids = [...selectedClipIds];
    } else if (event.shiftKey && selectedTrackId === trackId) {
      ids = [...new Set([...selectedClipIds, clip.id])];
    } else {
      ids = [clip.id];
    }
    clipGesture = {
      pointerId: event.pointerId,
      button,
      project,
      trackId,
      primaryClipId: clip.id,
      clipIds: ids,
      startClientX: event.clientX,
      laneWidth: laneBounds.width,
      durationFrames: project.timeline.durationFrames,
      active: false,
      appliedDelta: 0,
    };
    button.setPointerCapture?.(event.pointerId);
  }

  function updateClipGesture(event) {
    const state = clipGesture;
    if (!state || state.pointerId !== event.pointerId) return;
    const distance = Math.abs(event.clientX - state.startClientX);
    if (!state.active && distance < 3) return;
    state.active = true;
    try {
      previewClipGesture(state, moveClipGestureDelta(state, event.clientX));
    } catch (error) {
      setStatus("CLIP MOVE FAILED / " + error.message, true);
    }
  }

  function finishClipGesture(event) {
    const state = clipGesture;
    if (!state || state.pointerId !== event.pointerId) return;
    clipGesture = null;
    if (!state.active) return;

    try {
      const result = moveMediaClips({
        project: state.project,
        trackId: state.trackId,
        clipIds: state.clipIds,
        deltaFrames: moveClipGestureDelta(state, event.clientX),
        snapThreshold: snapToggle.checked ? 3 : 0,
      });
      if (result.appliedDelta !== 0) setProject(result.project);
      selectedTrackId = state.trackId;
      selectedClipIds.clear();
      for (const id of state.clipIds) selectedClipIds.add(id);
      selectedClipId = state.primaryClipId;
      const primaryClip = mediaTracks(state.project)
        .find((track) => track.id === state.trackId)
        ?.clips.find((clip) => clip.id === state.primaryClipId);
      if (primaryClip) selectedAssetId = primaryClip.assetId;
      setStatus(
        result.appliedDelta === 0
          ? "CLIP POSITION UNCHANGED"
          : "MOVED " +
              state.clipIds.length +
              " CLIP(S) / " +
              (result.appliedDelta > 0 ? "+" : "") +
              result.appliedDelta +
              " FRAMES",
      );
      suppressNextClipClick = true;
      setTimeout(() => {
        suppressNextClipClick = false;
      }, 0);
      render();
    } catch (error) {
      setStatus("CLIP MOVE FAILED / " + error.message, true);
      render();
    }
  }

  clipList.addEventListener("pointerdown", beginClipGesture);
  clipList.addEventListener("pointermove", updateClipGesture);
  clipList.addEventListener("pointerup", finishClipGesture);
  clipList.addEventListener("pointercancel", () => {
    if (!clipGesture) return;
    clipGesture = null;
    render();
  });

  sourceSelect.addEventListener("change", () => {
    mediaRuntime.stopAudioPlayback(activeAudioHandle);
    activeAudioHandle = null;
    audioStop.disabled = true;
    selectedAssetId = sourceSelect.value;
    previewMode = "source";
    selectedClipId = "";
    selectedClipIds.clear();
    render();
  });
  previewButton.addEventListener("click", () => {
    previewMode = "source";
    renderPreview(getFrame());
  });
  previewModeButton.addEventListener("click", () => {
    previewMode = previewMode === "program" ? "source" : "program";
    renderPreview(getFrame());
  });
  trackSelect.addEventListener("change", () => {
    selectedTrackId = trackSelect.value;
    selectedClipId = "";
    selectedClipIds.clear();
    render();
  });
  addVideoTrack.addEventListener("click", () => addTrack("video"));
  addAudioTrack.addEventListener("click", () => addTrack("audio"));
  addClipButton.addEventListener("click", addClip);
  clipList.addEventListener("click", (event) => {
    if (suppressNextClipClick) {
      suppressNextClipClick = false;
      return;
    }
    const button = event.target.closest("[data-clip-id]");
    if (!button) return;
    const trackId = button.dataset.trackId;
    if (selectedTrackId !== trackId) {
      selectedTrackId = trackId;
      selectedClipIds.clear();
    }
    const clipId = button.dataset.clipId;
    if (event.shiftKey) {
      if (selectedClipIds.has(clipId)) selectedClipIds.delete(clipId);
      else selectedClipIds.add(clipId);
    } else {
      selectedClipIds.clear();
      selectedClipIds.add(clipId);
    }
    selectedClipId = selectedClipIds.has(clipId)
      ? clipId
      : (selectedClipIds.values().next().value ?? "");
    const clip = selectedClip();
    if (clip) selectedAssetId = clip.assetId;
    render();
  });
  clipApply.addEventListener("click", applyClipChanges);
  clipSplit.addEventListener("click", splitSelectedClip);
  clipDuplicate.addEventListener("click", duplicateSelectedClips);
  clipRemove.addEventListener("click", removeClip);
  trackRename.addEventListener("click", renameTrack);
  trackName.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      renameTrack();
    }
  });
  trackUp.addEventListener("click", () => moveActiveTrack(-1));
  trackDown.addEventListener("click", () => moveActiveTrack(1));
  trackMute.addEventListener("click", () => {
    const track = selectedTrack();
    if (track) changeTrack({ muted: !track.muted });
  });
  trackHide.addEventListener("click", () => {
    const track = selectedTrack();
    if (track) changeTrack({ hidden: !track.hidden });
  });
  trackLock.addEventListener("click", () => {
    const track = selectedTrack();
    if (track) changeTrack({ locked: !track.locked });
  });
  document.addEventListener("keydown", (event) => {
    const panel = query('[data-workspace-panel="edit"]');
    if (panel.hidden) return;
    const target = event.target;
    if (
      target?.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName)
    )
      return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
      event.preventDefault();
      duplicateSelectedClips();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeClip();
    } else if (event.key.toLowerCase() === "s") {
      event.preventDefault();
      splitSelectedClip();
    }
  });
  audioPlay.addEventListener("click", async () => {
    const asset = selectedAsset();
    if (!asset || asset.kind !== "audio") return;
    try {
      const clip = selectedClip();
      const project = getProject();
      mediaRuntime.stopAudioPlayback(activeAudioHandle);
      activeAudioHandle = null;
      const position = clip
        ? await mediaRuntime.getClipAudioPosition({
            asset,
            clip,
            projectFrame: getFrame(),
            projectFrameRate: resolveHENKEIProjectFrameRate(project.settings),
          })
        : {
            samplePosition: { numerator: 0, denominator: 1 },
            playbackRate: { numerator: 1, denominator: 1 },
            reverse: false,
            durationSeconds: null,
          };
      if (!position) {
        setStatus("PLAYHEAD IS OUTSIDE THE SELECTED AUDIO CLIP");
        return;
      }
      activeAudioHandle = await mediaRuntime.playAudioBuffer(asset, {
        samplePosition: position.samplePosition,
        playbackRate: position.playbackRate,
        reverse: position.reverse,
        durationSeconds: position.durationSeconds,
      });
      audioStop.disabled = !activeAudioHandle;
      setStatus("AUDIO PREVIEW PLAYING / " + asset.name);
    } catch (error) {
      setStatus("AUDIO PREVIEW FAILED / " + error.message, true);
    }
  });
  audioStop.addEventListener("click", () => {
    mediaRuntime.stopAudioPlayback(activeAudioHandle);
    activeAudioHandle = null;
    audioStop.disabled = true;
    setStatus("AUDIO PREVIEW STOPPED");
  });

  render();
  return Object.freeze({
    render,
    renderPreview,
    getSelectedClip: () => selectedClip(),
    dispose() {
      previewRevision += 1;
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      mediaRuntime.stopAudioPlayback(activeAudioHandle);
      activeAudioHandle = null;
    },
  });
}
