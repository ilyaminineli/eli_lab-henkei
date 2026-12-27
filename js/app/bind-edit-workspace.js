import { query } from "../shared/dom/query.js";
import {
  createMediaTrack,
  createMediaClip,
  getAssetSourceTimebase,
} from "../core/media/create-media-clip.js";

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
  } else if (parts.length === 1 && /^\\d+(?:\\.\\d{1,6})?$/.test(text)) {
    const decimals = text.split(".")[1]?.length ?? 0;
    denominator = 10 ** decimals;
    numerator = Math.round(Number(text) * denominator);
  } else {
    throw new TypeError(label + " must be a decimal or rational number (n/d).");
  }
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) ||
      numerator < 0 || denominator <= 0)
    throw new RangeError(label + " must be a non-negative safe rational number.");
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
  context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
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
  const clipStart = query("#edit-clip-start");
  const clipDuration = query("#edit-clip-duration");
  const clipSourceIn = query("#edit-clip-source-in");
  const clipSourceOut = query("#edit-clip-source-out");
  const clipRate = query("#edit-clip-rate");
  const clipReverse = query("#edit-clip-reverse");
  const clipUnit = query("#edit-clip-unit");
  const clipApply = query("#edit-clip-apply");
  const clipRemove = query("#edit-clip-remove");
  const status = query("#edit-status");

  let selectedAssetId = "";
  let selectedTrackId = "";
  let selectedClipId = "";
  let previewRevision = 0;
  let activeAudioHandle = null;
  let previewObjectUrl = null;

  function projectAssets(project = getProject()) {
    return project.assets ?? [];
  }
  function mediaTracks(project = getProject()) {
    return (project.timeline?.tracks ?? []).filter((track) => track?.type === "media-track");
  }
  function findAsset(assetId, project = getProject()) {
    return projectAssets(project).find((asset) => asset.id === assetId) ?? null;
  }
  function selectedTrack(project = getProject()) {
    return mediaTracks(project).find((track) => track.id === selectedTrackId) ?? null;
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
    const disabled = !clip || !asset;
    for (const control of [clipStart, clipDuration, clipSourceIn, clipSourceOut, clipRate, clipReverse, clipApply, clipRemove])
      control.disabled = disabled;
    if (disabled) {
      clipUnit.textContent = "NO CLIP SELECTED";
      return;
    }
    clipStart.value = String(clip.startFrame);
    clipDuration.value = String(clip.durationFrames);
    clipSourceIn.value = rationalText(clip.sourceRange.in);
    clipSourceOut.value = rationalText(clip.sourceRange.out);
    clipRate.value = rationalText(clip.playbackRate);
    clipReverse.checked = clip.reverse;
    clipUnit.textContent = clip.sourceRange.unit.toUpperCase() + " / " +
      clip.sourceRange.unitsPerSecond.numerator + "/" +
      clip.sourceRange.unitsPerSecond.denominator + " UNITS PER SECOND";
  }

  function render() {
    const project = getProject();
    const assets = projectAssets(project);
    if (!assets.some((asset) => asset.id === selectedAssetId))
      selectedAssetId = assets[0]?.id ?? "";
    sourceSelect.replaceChildren(option("SELECT SOURCE", ""));
    for (const asset of assets)
      sourceSelect.append(option(asset.name + " / " + asset.kind.toUpperCase(), asset.id));
    sourceSelect.value = selectedAssetId;

    const tracks = mediaTracks(project);
    if (!tracks.some((track) => track.id === selectedTrackId))
      selectedTrackId = tracks[0]?.id ?? "";
    trackSelect.replaceChildren(option("SELECT TRACK", ""));
    for (const track of tracks)
      trackSelect.append(option(track.name + " / " + track.kind.toUpperCase(), track.id));
    trackSelect.value = selectedTrackId;

    clipList.replaceChildren();
    const track = selectedTrack(project);
    if (track) {
      for (const clip of track.clips) {
        const asset = findAsset(clip.assetId, project);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "edit-clip-item" + (clip.id === selectedClipId ? " is-selected" : "");
        button.dataset.clipId = clip.id;
        button.textContent = (asset?.name ?? clip.assetId) +
          " / F" + clip.startFrame + " / " + clip.durationFrames + "F" +
          (clip.reverse ? " / REVERSE" : "");
        clipList.append(button);
      }
    }
    if (!clipList.children.length) {
      const empty = document.createElement("p");
      empty.className = "edit-empty";
      empty.textContent = track ? "NO CLIPS ON THIS TRACK" : "CREATE A VIDEO OR AUDIO TRACK";
      clipList.append(empty);
    }
    const asset = selectedAsset(project);
    addClipButton.disabled = !asset || !["video", "audio", "image-sequence"].includes(asset.kind);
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
    const clip = selectedClip(project);
    const asset = selectedAsset(project);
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
        else await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(new Error("Image source could not be decoded."));
        });
        if (revision !== previewRevision) return;
        drawImageContain(previewContext, image, previewCanvas.width, previewCanvas.height);
        previewPlaceholder.hidden = true;
        previewInfo.textContent = asset.name + " / " + image.naturalWidth + "×" + image.naturalHeight;
        return;
      }
      if (asset.kind === "font") {
        fontPreview.hidden = false;
        fontPreview.style.fontFamily = JSON.stringify(asset.mediaMetadata?.family ?? "sans-serif");
        fontPreview.textContent = "Aa Bb Cc 0123456789 — 変形 / 日本語";
        previewPlaceholder.hidden = true;
        previewInfo.textContent = "FONT / " + (asset.mediaMetadata?.family ?? asset.name);
        return;
      }
      if (asset.kind === "audio") {
        const waveform = await mediaRuntime.getAudioWaveform(asset, { samplesPerBucket: 512 });
        if (revision !== previewRevision) return;
        previewContext.strokeStyle = "#d6d6d6";
        drawWaveform(previewContext, waveform, previewCanvas.width, previewCanvas.height);
        previewPlaceholder.hidden = true;
        audioPlay.disabled = false;
        previewInfo.textContent = asset.name + " / " + waveform.sampleRate + " HZ / " + waveform.bucketCount + " PEAK BINS";
        return;
      }
      if (asset.kind === "image-sequence") {
        const position = clip
          ? null
          : asset.source.imageSequence.frames[0]?.frameNumber;
        const result = clip
          ? await mediaRuntime.getClipVideoFrame({
              asset, clip, projectFrame: frame, projectFrameRate: project.settings.fps,
            })
          : await mediaRuntime.decodeSequenceFrame(asset, position);
        if (revision !== previewRevision) return;
        if (result.status !== "available") {
          drawMessage(result.status === "missing-gap"
            ? "MISSING FRAME " + result.frameNumber
            : "SEQUENCE FRAME UNAVAILABLE / " + result.status.toUpperCase());
          return;
        }
        drawImageContain(previewContext, result.resource, previewCanvas.width, previewCanvas.height);
        previewPlaceholder.hidden = true;
        previewInfo.textContent = asset.name + " / SOURCE FRAME " + result.frameNumber +
          (result.cached ? " / CACHED" : "");
        return;
      }
      if (asset.kind === "video") {
        let result;
        if (clip) {
          result = await mediaRuntime.getClipVideoFrame({
            asset, clip, projectFrame: frame, projectFrameRate: project.settings.fps,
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
          drawMessage("VIDEO FRAME UNAVAILABLE / " + result.status.toUpperCase());
          return;
        }
        drawImageContain(previewContext, result.resource, previewCanvas.width, previewCanvas.height);
        previewPlaceholder.hidden = true;
        previewInfo.textContent = asset.name + " / " +
          result.sourceTime.numerator + "/" + result.sourceTime.denominator + " S";
        return;
      }
      drawMessage("NO PREVIEW ADAPTER FOR " + asset.kind.toUpperCase());
    } catch (error) {
      if (revision === previewRevision) drawMessage("PREVIEW ERROR / " + error.message);
    }
  }

  function addTrack(kind) {
    const project = getProject();
    const track = createMediaTrack({
      kind,
      name: kind === "video"
        ? "VIDEO " + (mediaTracks(project).filter((item) => item.kind === "video").length + 1)
        : "AUDIO " + (mediaTracks(project).filter((item) => item.kind === "audio").length + 1),
    });
    setProject({
      ...project,
      timeline: { ...project.timeline, tracks: [...project.timeline.tracks, track] },
    });
    selectedTrackId = track.id;
    selectedClipId = "";
    render();
  }

  function addClip() {
    const project = getProject();
    const asset = findAsset(selectedAssetId, project);
    if (!asset || !["video", "audio", "image-sequence"].includes(asset.kind)) return;
    try {
      const kind = asset.kind === "audio" ? "audio" : "video";
      let track = selectedTrack(project);
      if (!track || track.kind !== kind) {
        track = createMediaTrack({
          kind,
          name: kind === "audio" ? "AUDIO " + (mediaTracks(project).filter((item) => item.kind === kind).length + 1)
            : "VIDEO " + (mediaTracks(project).filter((item) => item.kind === kind).length + 1),
        });
      }
      const startFrame = getFrame();
      const remainingFrames = project.timeline.durationFrames - startFrame;
      if (remainingFrames < 1) throw new Error("The playhead is at the end of the project.");
      const clip = createMediaClip({
        asset,
        startFrame,
        durationFrames: remainingFrames,
        projectFrameRate: project.settings.fps,
      });
      const tracks = mediaTracks(project).some((item) => item.id === track.id)
        ? project.timeline.tracks.map((item) => item.id === track.id
          ? { ...item, clips: [...item.clips, clip] } : item)
        : [...project.timeline.tracks, { ...track, clips: [clip] }];
      setProject({ ...project, timeline: { ...project.timeline, tracks } });
      selectedTrackId = track.id;
      selectedClipId = clip.id;
      setStatus("CLIP ADDED / " + asset.name + " / " + clip.durationFrames + " FRAMES");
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
    if (!track || !clip || !asset) return;
    try {
      const nextStartFrame = Number(clipStart.value);
      if (!Number.isSafeInteger(nextStartFrame) || nextStartFrame < 0 ||
          nextStartFrame >= project.timeline.durationFrames)
        throw new RangeError("Clip start must be inside the project duration.");
      const requestedDuration = Number(clipDuration.value);
      const updated = createMediaClip({
        asset,
        id: clip.id,
        startFrame: nextStartFrame,
        durationFrames: Math.min(requestedDuration, project.timeline.durationFrames - nextStartFrame),
        sourceRange: {
          in: parseRationalText(clipSourceIn.value, "Source in"),
          out: parseRationalText(clipSourceOut.value, "Source out"),
          unit: clip.sourceRange.unit,
          unitsPerSecond: clip.sourceRange.unitsPerSecond,
        },
        playbackRate: parseRationalText(clipRate.value, "Playback rate"),
        reverse: clipReverse.checked,
        projectFrameRate: project.settings.fps,
      });
      const tracks = project.timeline.tracks.map((item) => item.id === track.id
        ? { ...item, clips: item.clips.map((entry) => entry.id === clip.id ? updated : entry) }
        : item);
      setProject({ ...project, timeline: { ...project.timeline, tracks } });
      setStatus("CLIP UPDATED / DURATION CLAMPED TO " + updated.durationFrames + " FRAMES");
      render();
    } catch (error) {
      setStatus("CLIP UPDATE FAILED / " + error.message, true);
    }
  }

  function removeClip() {
    const project = getProject();
    const track = selectedTrack(project);
    if (!track || !selectedClipId) return;
    const tracks = project.timeline.tracks.map((item) => item.id === track.id
      ? { ...item, clips: item.clips.filter((clip) => clip.id !== selectedClipId) }
      : item);
    selectedClipId = "";
    setProject({ ...project, timeline: { ...project.timeline, tracks } });
    setStatus("CLIP REMOVED");
    render();
  }

  sourceSelect.addEventListener("change", () => {
    mediaRuntime.stopAudioPlayback(activeAudioHandle);
    activeAudioHandle = null;
    audioStop.disabled = true;
    selectedAssetId = sourceSelect.value;
    selectedClipId = "";
    render();
  });
  previewButton.addEventListener("click", () => renderPreview(getFrame()));
  trackSelect.addEventListener("change", () => {
    selectedTrackId = trackSelect.value;
    selectedClipId = "";
    render();
  });
  addVideoTrack.addEventListener("click", () => addTrack("video"));
  addAudioTrack.addEventListener("click", () => addTrack("audio"));
  addClipButton.addEventListener("click", addClip);
  clipList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-clip-id]");
    if (!button) return;
    selectedClipId = button.dataset.clipId;
    const clip = selectedClip();
    if (clip) selectedAssetId = clip.assetId;
    render();
  });
  clipApply.addEventListener("click", applyClipChanges);
  clipRemove.addEventListener("click", removeClip);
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
            asset, clip, projectFrame: getFrame(), projectFrameRate: project.settings.fps,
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
