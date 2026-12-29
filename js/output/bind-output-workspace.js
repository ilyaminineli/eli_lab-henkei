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
  "outputNameTemplate",
  "backgroundColor",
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
  renderQueueStore = null,
  inspectCapabilities = null,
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
  const renderHistory = query("#output-render-history");
  const capabilityReport = query("#output-capabilities-report");
  const storageReport = query("#output-storage-report");
  const diagnosticsRefresh = query("#output-diagnostics-refresh");
  const storagePersist = query("#output-storage-persist");
  const cleanupHistory = query("#output-render-cleanup");
  let renderController = null;
  let renderBusy = false;
  let lastRenderJobId = null;
  let lastRenderJobStatus = null;
  const field = Object.fromEntries(
    PROFILE_FIELDS.map((name) => [
      name,
      query(
        "#output-profile-" +
          ({
            colorSpace: "color-space",
            outputNameTemplate: "name-template",
            backgroundColor: "background",
          }[name] ?? name),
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
    field.outputNameTemplate.value =
      profile.outputNameTemplate ??
      "{project}-{profile}-{scene}-f{start}-{end}";
    field.backgroundColor.value =
      profile.backgroundColor ?? (profile.alpha ? "transparent" : "#000000");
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
      profileNote.textContent =
        "AVAILABLE — PNG sequence rendering uses the composed project-frame renderer and resumable frame checkpoints.";
      query("#output-profile-encoder-status").textContent = "AVAILABLE";
    } else if (profile.format === "webm-video") {
      const available = Boolean(exportWebMVideo?.supported);
      profileNote.textContent = available
        ? "BROWSER ENCODER AVAILABLE — WebM records composed video frames and optional mixed timeline audio."
        : "WEBM UNAVAILABLE — this browser does not expose MediaRecorder.";
      query("#output-profile-encoder-status").textContent = available
        ? "AVAILABLE"
        : "PLANNED";
    } else {
      profileNote.textContent =
        "AVAILABLE — SVG still export uses the canonical scene-frame renderer.";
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
    const supportedFormat =
      (profile?.format === "png-sequence" && Boolean(renderQueue)) ||
      (profile?.format === "webm-video" && Boolean(exportWebMVideo?.supported));
    renderStart.disabled = renderBusy || !supportedFormat;
    renderCancel.disabled = !renderBusy;
    renderResume.disabled =
      renderBusy ||
      !lastRenderJobId ||
      !["paused", "failed", "rendering", "interrupted"].includes(
        lastRenderJobStatus,
      ) ||
      profile?.format !== "png-sequence";
    renderClear.disabled = renderBusy || !lastRenderJobId;
  }

  function formatBytes(value) {
    if (!Number.isFinite(value)) return "UNKNOWN";
    const units = ["B", "KB", "MB", "GB"];
    let size = value,
      index = 0;
    while (size >= 1024 && index < units.length - 1) {
      size /= 1024;
      index += 1;
    }
    return size.toFixed(index === 0 ? 0 : 1) + " " + units[index];
  }

  function renderJobHistory(jobs) {
    renderHistory.replaceChildren();
    if (!jobs.length) {
      const empty = document.createElement("p");
      empty.className = "output-history-empty";
      empty.textContent = "NO RENDER JOB HISTORY.";
      renderHistory.append(empty);
      return;
    }
    for (const job of jobs.slice(0, 30)) {
      const row = document.createElement("article");
      row.className = "output-history-item";
      const info = document.createElement("div");
      info.className = "output-history-info";
      const title = document.createElement("strong");
      title.textContent =
        (job.profileSnapshot?.name ?? job.type ?? "RENDER") +
        " / " +
        String(job.status ?? "unknown").toUpperCase();
      const meta = document.createElement("small");
      meta.textContent =
        (job.completedFrames ?? 0) +
        " / " +
        (job.totalFrames ?? 0) +
        " FRAMES · " +
        new Date(job.updatedAt ?? job.createdAt ?? Date.now()).toLocaleString();
      info.append(title, meta);
      row.append(info);
      if (
        job.type === "webm-video" &&
        job.recoverable &&
        typeof exportWebMVideo?.recover === "function"
      ) {
        const recover = document.createElement("button");
        recover.type = "button";
        recover.className = "quiet-button";
        recover.textContent = "RECOVER PARTIAL";
        recover.addEventListener("click", async () => {
          recover.disabled = true;
          try {
            const result = await exportWebMVideo.recover(job.id);
            renderStatus.textContent =
              "RECOVERED PARTIAL WEBM / " + result.filename;
            renderStatus.dataset.state = "success";
          } catch (error) {
            renderStatus.textContent = "RECOVERY FAILED / " + error.message;
            renderStatus.dataset.state = "error";
          } finally {
            await refreshRenderJobs();
          }
        });
        row.append(recover);
      }
      if (
        job.type === "png-sequence" &&
        ["paused", "failed", "interrupted", "rendering"].includes(job.status)
      ) {
        const resume = document.createElement("button");
        resume.type = "button";
        resume.className = "quiet-button";
        resume.textContent = "RESUME";
        resume.addEventListener("click", () => {
          lastRenderJobId = job.id;
          lastRenderJobStatus = job.status;
          void startRender({
            resume: true,
            jobId: job.id,
            profileOverride: job.profileSnapshot,
            sceneIdOverride: job.sceneId,
          });
        });
        row.append(resume);
      }
      if (!["rendering", "recording"].includes(job.status)) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "quiet-button";
        remove.textContent = "DELETE";
        remove.addEventListener("click", async () => {
          try {
            await (renderQueueStore ?? renderQueue)?.deleteJob(job.id);
            if (lastRenderJobId === job.id) {
              lastRenderJobId = null;
              lastRenderJobStatus = null;
            }
            await refreshRenderJobs();
          } catch (error) {
            renderStatus.textContent = "DELETE FAILED / " + error.message;
            renderStatus.dataset.state = "error";
          }
        });
        row.append(remove);
      }
      renderHistory.append(row);
    }
  }

  async function refreshRenderJobs() {
    const queue = renderQueueStore ?? renderQueue;
    if (!queue?.listJobs) {
      updateRenderControls();
      renderJobHistory([]);
      return;
    }
    try {
      const jobs = await queue.listJobs();
      const matching = jobs
        .filter(
          (job) =>
            job.type === "png-sequence" &&
            job.profileSnapshot?.id === selectedProfileId &&
            job.sceneId === sceneSelect.value,
        )
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      if (matching.length) {
        lastRenderJobId = matching[0].id;
        lastRenderJobStatus = matching[0].status;
      } else {
        lastRenderJobId = null;
        lastRenderJobStatus = null;
      }
      renderJobHistory(jobs);
    } catch (error) {
      renderStatus.textContent = "CHECKPOINT LOOKUP FAILED / " + error.message;
      renderStatus.dataset.state = "error";
    }
    updateRenderControls();
  }

  async function refreshDiagnostics() {
    try {
      const capabilities = inspectCapabilities
        ? await inspectCapabilities()
        : null;
      capabilityReport.textContent = capabilities
        ? [
            "MEDIACORDER " + (capabilities.mediaRecorder ? "YES" : "NO"),
            "WEBM " +
              (capabilities.webmCodecs?.length
                ? capabilities.webmCodecs.join(", ")
                : "none"),
            "CANVAS CAPTURE " + (capabilities.canvasCapture ? "YES" : "NO"),
            "AUDIO CAPTURE " + (capabilities.audioCapture ? "YES" : "NO"),
            "INDEXEDDB " + (capabilities.indexedDB ? "YES" : "NO"),
            "DISPLAY-P3 " + (capabilities.displayP3Canvas ? "YES" : "NO"),
          ].join(" · ")
        : "BROWSER CAPABILITY INSPECTION UNAVAILABLE.";
      if (renderQueueStore?.getStorageDiagnostics) {
        const details = await renderQueueStore.getStorageDiagnostics();
        storageReport.textContent = [
          details.mode.toUpperCase(),
          "USAGE " + formatBytes(details.usageBytes),
          "QUOTA " + formatBytes(details.quotaBytes),
          "AVAILABLE " + formatBytes(details.availableBytes),
          "PERSISTENCE " +
            (details.persistenceGranted === true
              ? "GRANTED"
              : details.persistenceGranted === false
                ? "NOT GRANTED"
                : "UNKNOWN"),
          details.lastError ? "LAST ERROR " + details.lastError.message : "",
        ]
          .filter(Boolean)
          .join(" · ");
        storagePersist.disabled =
          !details.persistentStorageRequestAvailable ||
          details.persistenceGranted === true;
      } else {
        storageReport.textContent = checkpointPersistent
          ? "INDEXEDDB CHECKPOINTING AVAILABLE."
          : "SESSION-ONLY CHECKPOINTS.";
        storagePersist.disabled = true;
      }
    } catch (error) {
      storageReport.textContent =
        "STORAGE DIAGNOSTICS FAILED / " + error.message;
      storageReport.dataset.state = "error";
    }
  }

  function reportRenderProgress(progress) {
    const total = progress.total ?? 1;
    renderProgress.max = total;
    renderProgress.value = progress.completed ?? 0;
    if (progress.jobId) lastRenderJobId = progress.jobId;
    if (progress.status) lastRenderJobStatus = progress.status;
    if (progress.status === "rendering")
      renderStatus.textContent =
        "RENDERING FRAME " +
        progress.frame +
        " / " +
        progress.completed +
        " OF " +
        total;
    else if (progress.status === "paused")
      renderStatus.textContent =
        "PAUSED / " +
        progress.completed +
        " OF " +
        total +
        " FRAMES CHECKPOINTED";
    else if (progress.status === "completed")
      renderStatus.textContent = "EXPORTED " + progress.filename;
    else if (progress.status === "cancelled")
      renderStatus.textContent = "VIDEO EXPORT CANCELLED";
    else if (progress.status === "interrupted")
      renderStatus.textContent =
        "RECORDING INTERRUPTED / PARTIAL WEBM MAY BE RECOVERED FROM HISTORY";
    else if (progress.status === "failed")
      renderStatus.textContent = "RENDER FAILED / " + progress.error;
    renderStatus.dataset.state = ["failed", "cancelled"].includes(
      progress.status,
    )
      ? "error"
      : progress.status === "completed"
        ? "success"
        : "working";
    updateRenderControls();
  }

  async function startRender({
    resume = false,
    jobId = null,
    profileOverride = null,
    sceneIdOverride = null,
  } = {}) {
    const project = getProject();
    const profile = profileOverride ?? selectedProfile(project);
    if (!profile || renderBusy) return;
    renderController = new AbortController();
    renderBusy = true;
    renderStatus.dataset.state = "working";
    let storageLabel = checkpointPersistent
      ? "INDEXEDDB CHECKPOINTS"
      : "SESSION-ONLY CHECKPOINTS";
    try {
      const diagnostics = await renderQueueStore?.getStorageDiagnostics?.();
      storageLabel = diagnostics?.indexedDBOpen
        ? "INDEXEDDB CHECKPOINTS"
        : "SESSION-ONLY CHECKPOINTS";
    } catch {
      /* the queue will continue using its memory fallback */
    }
    renderStatus.textContent =
      (resume ? "RESUMING FRAME CHECKPOINTS…" : "PREPARING RENDER…") +
      " / " +
      storageLabel;
    renderProgress.value = 0;
    updateRenderControls();
    try {
      const options = {
        project,
        profile,
        sceneId: sceneIdOverride ?? sceneSelect.value,
        signal: renderController.signal,
        onProgress: reportRenderProgress,
      };
      if (profile.format === "png-sequence") {
        if (!renderQueue)
          throw new Error("PNG sequence render queue is unavailable.");
        const result = resume
          ? await renderQueue.resumePngSequence({
              ...options,
              jobId: jobId ?? lastRenderJobId,
            })
          : await renderQueue.renderPngSequence(options);
        lastRenderJobId = result.jobId;
        lastRenderJobStatus = result.status;
        if (result.status === "paused") {
          renderStatus.textContent =
            "PAUSED / " +
            result.completed +
            " OF " +
            result.total +
            " FRAMES CHECKPOINTED";
          renderStatus.dataset.state = "idle";
        }
      } else if (profile.format === "webm-video") {
        if (!exportWebMVideo?.supported)
          throw new Error("WebM MediaRecorder is unavailable in this browser.");
        const result = await exportWebMVideo(options);
        lastRenderJobId = result.jobId ?? null;
        lastRenderJobStatus = "completed";
        renderStatus.textContent =
          "EXPORTED " + result.filename + " / " + result.frameCount + " FRAMES";
        renderStatus.dataset.state = "success";
      } else {
        throw new Error("Select a PNG sequence or WebM video profile.");
      }
    } catch (error) {
      const interrupted = lastRenderJobStatus === "interrupted";
      renderStatus.textContent = interrupted
        ? "RECORDING INTERRUPTED / PARTIAL WEBM MAY BE RECOVERED FROM HISTORY"
        : error.name === "AbortError"
          ? "VIDEO EXPORT CANCELLED"
          : "RENDER FAILED / " + error.message;
      renderStatus.dataset.state =
        interrupted || error.name === "AbortError" ? "idle" : "error";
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
      outputNameTemplate: field.outputNameTemplate.value.trim(),
      backgroundColor: field.backgroundColor.value.trim(),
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
        profileNote.textContent =
          "AVAILABLE — PNG sequence rendering uses the composed project-frame renderer and resumable frame checkpoints.";
        query("#output-profile-encoder-status").textContent = "AVAILABLE";
      } else if (updated.format === "webm-video") {
        const available = Boolean(exportWebMVideo?.supported);
        profileNote.textContent = available
          ? "BROWSER ENCODER AVAILABLE — WebM records composed video frames and optional mixed timeline audio."
          : "WEBM UNAVAILABLE — this browser does not expose MediaRecorder.";
        query("#output-profile-encoder-status").textContent = available
          ? "AVAILABLE"
          : "PLANNED";
      } else {
        profileNote.textContent =
          "AVAILABLE — SVG still export uses the canonical scene-frame renderer.";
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

  sceneSelect.addEventListener("change", () => void refreshRenderJobs());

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
  field.alpha.addEventListener("change", () => {
    if (!draftProfile) return;
    const previousBackground =
      draftProfile.backgroundColor ??
      (draftProfile.alpha ? "transparent" : "#000000");
    if (field.backgroundColor.value.trim() === previousBackground)
      field.backgroundColor.value = field.alpha.checked
        ? "transparent"
        : "#000000";
    previewDraft();
  });

  for (const name of [
    "fps",
    "width",
    "height",
    "colorSpace",
    "outputNameTemplate",
    "backgroundColor",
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
    if (!lastRenderJobId || !(renderQueueStore ?? renderQueue)) return;
    await (renderQueueStore ?? renderQueue).deleteJob(lastRenderJobId);
    lastRenderJobId = null;
    lastRenderJobStatus = null;
    renderProgress.value = 0;
    renderStatus.textContent = "FRAME CHECKPOINT DELETED";
    renderStatus.dataset.state = "idle";
    updateRenderControls();
  });

  diagnosticsRefresh.addEventListener("click", () => void refreshDiagnostics());
  storagePersist.addEventListener("click", async () => {
    storagePersist.disabled = true;
    const granted = await renderQueueStore?.requestPersistentStorage?.();
    storageReport.textContent = granted
      ? "PERSISTENT STORAGE GRANTED."
      : "PERSISTENT STORAGE NOT GRANTED OR UNAVAILABLE.";
    await refreshDiagnostics();
  });
  cleanupHistory.addEventListener("click", async () => {
    if (!renderQueueStore?.cleanup) return;
    cleanupHistory.disabled = true;
    try {
      const result = await renderQueueStore.cleanup();
      renderStatus.textContent =
        "CLEANUP REMOVED " +
        result.deleted.length +
        " TERMINAL JOBS / " +
        result.retained +
        " RETAINED";
      renderStatus.dataset.state = "success";
      await refreshRenderJobs();
      await refreshDiagnostics();
    } catch (error) {
      renderStatus.textContent = "CLEANUP FAILED / " + error.message;
      renderStatus.dataset.state = "error";
    } finally {
      cleanupHistory.disabled = false;
    }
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
        background:
          (selectedProfile(project) ?? draftProfile)?.backgroundColor ===
          "transparent"
            ? null
            : ((selectedProfile(project) ?? draftProfile)?.backgroundColor ??
              null),
        profile: selectedProfile(project) ?? draftProfile,
        colorSpace:
          (selectedProfile(project) ?? draftProfile)?.colorSpace ?? "srgb",
      });
      status.dataset.state = "success";
      status.textContent = `EXPORTED ${result.filename} · ${result.width} × ${result.height} PNG · FRAME ${result.frameContext.frame}`;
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
  void refreshDiagnostics();
  return Object.freeze({ render, refreshDiagnostics, refreshRenderJobs });
}
