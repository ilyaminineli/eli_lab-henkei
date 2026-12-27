import { query } from "../shared/dom/query.js";
import {
  createOutputProfile,
  updateOutputProfile,
  deleteOutputProfile,
} from "./model/output-profile.js";

const PROFILE_FIELDS = Object.freeze([
  "name",
  "format",
  "fps",
  "width",
  "height",
  "colorSpace",
  "start",
  "end",
  "frame-count",
  "duration",
  "alpha",
  "audio",
  "container",
  "mime",
  "video-codec",
  "audio-codec",
  "video-bitrate",
  "audio-bitrate",
]);

function readNullableNumber(input) {
  if (input.value.trim() === "") return null;
  const value = Number(input.value);
  return Number.isFinite(value) ? value : Number.NaN;
}

export function bindOutputWorkspace({
  getProject,
  setProject,
  exportSvgFrame,
  exportPngFrame,
  renderQueue = null,
  exportWebMVideo = null,
  checkpointPersistent = false,
}) {
  if (
    typeof getProject !== "function" ||
    typeof setProject !== "function" ||
    typeof exportSvgFrame !== "function" ||
    typeof exportPngFrame !== "function"
  ) {
    throw new TypeError(
      "Output workspace requires project read/write plus SVG and PNG export functions",
    );
  }
  const sceneSelect = query("#output-scene");
  const frameInput = query("#output-frame");
  const exportButton = query("#output-export-svg");
  const exportPngButton = query("#output-export-png");
  const pngScale = query("#output-png-scale");
  let pngExporting = false;
  const status = query("#output-status");
  const profileSelect = query("#output-profile-select");
  const profileNew = query("#output-profile-new");
  const profileDelete = query("#output-profile-delete");
  const profileSave = query("#output-profile-save");
  const profileNote = query("#output-profile-note");
  const renderStart = query("#output-render-start");
  const renderCancel = query("#output-render-cancel");
  const renderResume = query("#output-render-resume");
  const renderClear = query("#output-render-clear");
  const renderProgress = query("#output-render-progress");
  const renderStatus = query("#output-render-status");
  let renderController = null;
  let renderBusy = false;
  let lastRenderJobId = null;
  let lastRenderJobStatus = null;
  const field = Object.fromEntries(
    PROFILE_FIELDS.map((name) => [
      name,
      query(
        "#output-profile-" + (name === "colorSpace" ? "color-space" : name),
      ),
    ]),
  );

  let selectedProfileId = "";
  let draftProfile = null;

  function selectedProfile(project = getProject()) {
    return (
      (project.outputProfiles ?? []).find(
        (profile) => profile.id === selectedProfileId,
      ) ?? null
    );
  }

  function renderProfileFields(profile) {
    draftProfile = profile ? structuredClone(profile) : null;
    const disabled = !profile;
    for (const name of PROFILE_FIELDS) field[name].disabled = disabled;
    profileSave.disabled = disabled;
    profileDelete.disabled = disabled;
    if (!profile) {
      profileNote.textContent =
        "Create a profile to preserve exact frame range, FPS, duration and encoder metadata.";
      return;
    }
    field.name.value = profile.name;
    field.format.value = profile.format;
    field.fps.value = String(profile.fps);
    field.width.value = String(profile.width);
    field.height.value = String(profile.height);
    field.colorSpace.value = profile.colorSpace;
    field.start.value = String(profile.frameRange.startFrame);
    field.end.value = String(profile.frameRange.endFrameExclusive);
    field.alpha.checked = profile.alpha;
    field.audio.checked = profile.audio;
    field.container.value = profile.encoder.container;
    field.mime.value = profile.encoder.mimeType;
    field["video-codec"].value = profile.encoder.videoCodec ?? "";
    field["audio-codec"].value = profile.encoder.audioCodec ?? "";
    field["video-bitrate"].value =
      profile.encoder.videoBitrateBps == null
        ? ""
        : String(profile.encoder.videoBitrateBps);
    field["audio-bitrate"].value =
      profile.encoder.audioBitrateBps == null
        ? ""
        : String(profile.encoder.audioBitrateBps);
    field["frame-count"].textContent = String(profile.frameCount);
    field.duration.textContent = profile.durationSeconds
      .toFixed(6)
      .replace(/0+$/, "")
      .replace(/\.$/, "");
    if (profile.format === "png-sequence") {
      profileNote.textContent = "AVAILABLE — PNG sequence rendering uses the composed project-frame renderer and resumable frame checkpoints.";
      query("#output-profile-encoder-status").textContent = "AVAILABLE";
    } else if (profile.format === "webm-video") {
      const available = Boolean(exportWebMVideo?.supported);
      profileNote.textContent = available
        ? "BROWSER ENCODER AVAILABLE — WebM records composed video frames and optional mixed timeline audio."
        : "WEBM UNAVAILABLE — this browser does not expose MediaRecorder.";
      query("#output-profile-encoder-status").textContent = available ? "AVAILABLE" : "PLANNED";
    } else {
      profileNote.textContent = "AVAILABLE — SVG still export uses the canonical scene-frame renderer.";
      query("#output-profile-encoder-status").textContent = "AVAILABLE";
    }
  }

  function renderProfiles(project = getProject()) {
    const profiles = project.outputProfiles ?? [];
    const previous = selectedProfileId || profileSelect.value;
    profileSelect.replaceChildren();
    for (const profile of profiles) {
      const option = document.createElement("option");
      option.value = profile.id;
      option.textContent = profile.name + " / " + profile.format.toUpperCase();
      profileSelect.append(option);
    }
    const current =
      profiles.find((profile) => profile.id === previous) ??
      profiles[0] ??
      null;
    selectedProfileId = current?.id ?? "";
    profileSelect.value = selectedProfileId;
    profileSelect.disabled = profiles.length === 0;
    profileNew.disabled = false;
    renderProfileFields(current);
  }

  function render() {
    const project = getProject();
    const scenes = project.scenes ?? [];
    const previousSceneId = sceneSelect.value;
    sceneSelect.replaceChildren();
    for (const scene of scenes) {
      const option = document.createElement("option");
      option.value = scene.id;
      option.textContent = scene.name;
      sceneSelect.append(option);
    }
    const selected = scenes.find((scene) => scene.id === previousSceneId);
    sceneSelect.value = selected?.id ?? scenes[0]?.id ?? "";
    const duration = Math.max(1, Number(project.timeline?.durationFrames) || 1);
    frameInput.max = String(duration - 1);
    const current = Number(frameInput.value);
    const fallback = Number(project.timeline?.currentFrame) || 0;
    const frame =
      Number.isInteger(current) && current >= 0 && current < duration
        ? current
        : Math.min(duration - 1, fallback);
    frameInput.value = String(frame);
    sceneSelect.disabled = scenes.length === 0;
    frameInput.disabled = scenes.length === 0;
    exportButton.disabled = scenes.length === 0;
    if (scenes.length === 0)
      status.textContent = "Add a scene before exporting.";
    renderProfiles(project);
    updateRenderControls();
    void refreshRenderJobs();
  }

  function updateRenderControls() {
    const profile = selectedProfile();
    const supportedFormat = (profile?.format === "png-sequence" && Boolean(renderQueue)) ||
      (profile?.format === "webm-video" && Boolean(exportWebMVideo?.supported));
    renderStart.disabled = renderBusy || !supportedFormat;
    renderCancel.disabled = !renderBusy;
    renderResume.disabled = renderBusy || !lastRenderJobId ||
      !["paused", "failed", "rendering"].includes(lastRenderJobStatus) ||
      profile?.format !== "png-sequence";
    renderClear.disabled = renderBusy || !lastRenderJobId;
  }

  async function refreshRenderJobs() {
    if (!renderQueue) {
      updateRenderControls();
      return;
    }
    try {
      const jobs = await renderQueue.listJobs();
      const matching = jobs
        .filter((job) => job.type === "png-sequence" &&
          job.profileSnapshot?.id === selectedProfileId)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      if (matching.length) {
        lastRenderJobId = matching[0].id;
        lastRenderJobStatus = matching[0].status;
      } else {
        lastRenderJobId = null;
        lastRenderJobStatus = null;
      }
    } catch (error) {
      renderStatus.textContent = "CHECKPOINT LOOKUP FAILED / " + error.message;
      renderStatus.dataset.state = "error";
    }
    updateRenderControls();
  }

  function reportRenderProgress(progress) {
    const total = progress.total ?? 1;
    renderProgress.max = total;
    renderProgress.value = progress.completed ?? 0;
    if (progress.jobId) lastRenderJobId = progress.jobId;
    if (progress.status) lastRenderJobStatus = progress.status;
    if (progress.status === "rendering")
      renderStatus.textContent = "RENDERING FRAME " + progress.frame +
        " / " + progress.completed + " OF " + total;
    else if (progress.status === "paused")
      renderStatus.textContent = "PAUSED / " + progress.completed + " OF " + total +
        " FRAMES CHECKPOINTED";
    else if (progress.status === "completed")
      renderStatus.textContent = "EXPORTED " + progress.filename;
    else if (progress.status === "cancelled")
      renderStatus.textContent = "VIDEO EXPORT CANCELLED";
    else if (progress.status === "failed")
      renderStatus.textContent = "RENDER FAILED / " + progress.error;
    renderStatus.dataset.state = ["failed", "cancelled"].includes(progress.status)
      ? "error" : progress.status === "completed" ? "success" : "working";
    updateRenderControls();
  }

  async function startRender({ resume = false } = {}) {
    const project = getProject();
    const profile = selectedProfile(project);
    if (!profile || renderBusy) return;
    renderController = new AbortController();
    renderBusy = true;
    renderStatus.dataset.state = "working";
    renderStatus.textContent = (resume ? "RESUMING FRAME CHECKPOINTS…" : "PREPARING RENDER…") +
      (checkpointPersistent ? " / INDEXEDDB CHECKPOINTS" : " / SESSION-ONLY CHECKPOINTS");
    renderProgress.value = 0;
    updateRenderControls();
    try {
      const options = {
        project,
        profile,
        sceneId: sceneSelect.value,
        signal: renderController.signal,
        onProgress: reportRenderProgress,
      };
      if (profile.format === "png-sequence") {
        if (!renderQueue) throw new Error("PNG sequence render queue is unavailable.");
        const result = resume
          ? await renderQueue.resumePngSequence({ ...options, jobId: lastRenderJobId })
          : await renderQueue.renderPngSequence(options);
        lastRenderJobId = result.jobId;
        lastRenderJobStatus = result.status;
        if (result.status === "paused") {
          renderStatus.textContent = "PAUSED / " + result.completed + " OF " + result.total +
            " FRAMES CHECKPOINTED";
          renderStatus.dataset.state = "idle";
        }
      } else if (profile.format === "webm-video") {
        if (!exportWebMVideo?.supported)
          throw new Error("WebM MediaRecorder is unavailable in this browser.");
        const result = await exportWebMVideo(options);
        renderStatus.textContent = "EXPORTED " + result.filename + " / " +
          result.frameCount + " FRAMES";
        renderStatus.dataset.state = "success";
      } else {
        throw new Error("Select a PNG sequence or WebM video profile.");
      }
    } catch (error) {
      renderStatus.textContent = error.name === "AbortError"
        ? "VIDEO EXPORT CANCELLED" : "RENDER FAILED / " + error.message;
      renderStatus.dataset.state = error.name === "AbortError" ? "idle" : "error";
    } finally {
      renderBusy = false;
      renderController = null;
      updateRenderControls();
      void refreshRenderJobs();
    }
  }

  function readPatch() {
    const videoBitrateBps = readNullableNumber(field["video-bitrate"]);
    const audioBitrateBps = readNullableNumber(field["audio-bitrate"]);
    return {
      name: field.name.value.trim(),
      format: field.format.value,
      fps: Number(field.fps.value),
      width: Number(field.width.value),
      height: Number(field.height.value),
      colorSpace: field.colorSpace.value.trim(),
      frameRange: {
        startFrame: Number(field.start.value),
        endFrameExclusive: Number(field.end.value),
      },
      alpha: field.alpha.checked,
      audio: field.audio.checked,
      encoder: {
        container: field.container.value,
        mimeType: field.mime.value,
        videoCodec: field["video-codec"].value.trim() || null,
        audioCodec: field["audio-codec"].value.trim() || null,
        videoBitrateBps,
        audioBitrateBps,
      },
    };
  }

  function previewDraft() {
    if (!draftProfile) return;
    try {
      const updated = updateOutputProfile(
        draftProfile,
        readPatch(),
        getProject(),
      );
      draftProfile = updated;
      field["frame-count"].textContent = String(updated.frameCount);
      field.duration.textContent = updated.durationSeconds
        .toFixed(6)
        .replace(/0+$/, "")
        .replace(/\.$/, "");
      query("#output-profile-encoder-status").textContent =
        updated.encoder.status.toUpperCase();
      if (updated.format === "png-sequence") {
        profileNote.textContent = "AVAILABLE — PNG sequence rendering uses the composed project-frame renderer and resumable frame checkpoints.";
        query("#output-profile-encoder-status").textContent = "AVAILABLE";
      } else if (updated.format === "webm-video") {
        const available = Boolean(exportWebMVideo?.supported);
        profileNote.textContent = available
          ? "BROWSER ENCODER AVAILABLE — WebM records composed video frames and optional mixed timeline audio."
          : "WEBM UNAVAILABLE — this browser does not expose MediaRecorder.";
        query("#output-profile-encoder-status").textContent = available ? "AVAILABLE" : "PLANNED";
      } else {
        profileNote.textContent = "AVAILABLE — SVG still export uses the canonical scene-frame renderer.";
        query("#output-profile-encoder-status").textContent = "AVAILABLE";
      }
      status.dataset.state = "idle";
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    }
  }

  function commitProfile(profile) {
    const project = structuredClone(getProject());
    const profiles = [...(project.outputProfiles ?? [])];
    const index = profiles.findIndex((item) => item.id === profile.id);
    if (index < 0) profiles.push(profile);
    else profiles[index] = profile;
    project.outputProfiles = profiles;
    setProject(project);
    selectedProfileId = profile.id;
    render();
  }

  profileSelect.addEventListener("change", () => {
    selectedProfileId = profileSelect.value;
    lastRenderJobId = null;
    lastRenderJobStatus = null;
    renderProfileFields(selectedProfile());
    void refreshRenderJobs();
  });

  profileNew.addEventListener("click", () => {
    try {
      const project = getProject();
      const frame = Math.max(
        0,
        Math.min(
          project.timeline.durationFrames - 1,
          Number(frameInput.value) || 0,
        ),
      );
      const profile = createOutputProfile(project, {
        format: "svg-still",
        frameRange: { startFrame: frame, endFrameExclusive: frame + 1 },
      });
      commitProfile(profile);
      status.dataset.state = "success";
      status.textContent = "Created output profile: " + profile.name;
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    }
  });

  profileDelete.addEventListener("click", () => {
    const project = structuredClone(getProject());
    project.outputProfiles = deleteOutputProfile(
      project.outputProfiles ?? [],
      selectedProfileId,
    );
    setProject(project);
    selectedProfileId = project.outputProfiles[0]?.id ?? "";
    render();
  });

  profileSave.addEventListener("click", () => {
    if (!draftProfile) return;
    try {
      const updated = updateOutputProfile(
        draftProfile,
        readPatch(),
        getProject(),
      );
      commitProfile(updated);
      status.dataset.state = "success";
      status.textContent = "Saved output profile: " + updated.name;
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    }
  });

  field.format.addEventListener("change", () => {
    if (!draftProfile) return;
    try {
      draftProfile = updateOutputProfile(
        draftProfile,
        { format: field.format.value },
        getProject(),
      );
      renderProfileFields(draftProfile);
      void refreshRenderJobs();
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    }
  });
  field.audio.addEventListener("change", () => {
    if (!draftProfile) return;
    try {
      draftProfile = updateOutputProfile(
        draftProfile,
        { audio: field.audio.checked },
        getProject(),
      );
      renderProfileFields(draftProfile);
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    }
  });

  for (const name of [
    "fps",
    "width",
    "height",
    "colorSpace",
    "start",
    "end",
    "alpha",
    "video-codec",
    "audio-codec",
    "video-bitrate",
    "audio-bitrate",
    "name",
  ]) {
    field[name].addEventListener("input", previewDraft);
    field[name].addEventListener("change", previewDraft);
  }

  renderStart.addEventListener("click", () => startRender());
  renderCancel.addEventListener("click", () => {
    renderController?.abort();
    renderStatus.textContent = "CANCELLING AFTER CURRENT FRAME…";
  });
  renderResume.addEventListener("click", () => startRender({ resume: true }));
  renderClear.addEventListener("click", async () => {
    if (!lastRenderJobId || !renderQueue) return;
    await renderQueue.deleteJob(lastRenderJobId);
    lastRenderJobId = null;
    lastRenderJobStatus = null;
    renderProgress.value = 0;
    renderStatus.textContent = "FRAME CHECKPOINT DELETED";
    renderStatus.dataset.state = "idle";
    updateRenderControls();
  });

  exportPngButton.addEventListener("click", async () => {
    const project = getProject();
    const frame = Number(frameInput.value);
    if (
      !Number.isInteger(frame) ||
      frame < 0 ||
      frame >= project.timeline.durationFrames
    ) {
      status.dataset.state = "error";
      status.textContent = "Frame must be inside the project duration.";
      frameInput.focus();
      return;
    }
    pngExporting = true;
    exportPngButton.disabled = true;
    pngScale.disabled = true;
    status.dataset.state = "working";
    status.textContent = "RENDERING PNG FRAME…";
    try {
      const scale = Number(pngScale.value) || 1;
      const result = await exportPngFrame({
        project,
        sceneId: sceneSelect.value,
        frame,
        scale,
        background: null,
      });
      status.dataset.state = "success";
      status.textContent =
        `EXPORTED ${result.filename} · ${result.width} × ${result.height} PNG · FRAME ${result.frameContext.frame}`;
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    } finally {
      pngExporting = false;
      exportPngButton.disabled = (getProject().scenes ?? []).length === 0;
      pngScale.disabled = (getProject().scenes ?? []).length === 0;
    }
  });

  exportButton.addEventListener("click", () => {
    const project = getProject();
    const frame = Number(frameInput.value);
    if (
      !Number.isInteger(frame) ||
      frame < 0 ||
      frame >= project.timeline.durationFrames
    ) {
      status.dataset.state = "error";
      status.textContent = "Frame must be inside the project duration.";
      frameInput.focus();
      return;
    }
    try {
      const result = exportSvgFrame({
        project,
        sceneId: sceneSelect.value,
        frame,
      });
      status.dataset.state = "success";
      status.textContent = `EXPORTED ${result.filename} · ${result.frameContext.width} × ${result.frameContext.height} · FRAME ${result.frameContext.frame}`;
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    }
  });

  render();
  return Object.freeze({ render });
}
