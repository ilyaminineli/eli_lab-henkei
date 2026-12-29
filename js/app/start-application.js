import { createProject } from "../core/project/create-project.js";
import { createProjectStore } from "../core/storage/create-project-store.js";
import { bindProjectControls } from "./bind-project-controls.js";
import { bindWorkspaceNavigation } from "./bind-workspace-navigation.js";
import { bindSceneWorkspace } from "../scene/ui/bind-scene-workspace.js";
import { createProjectSession } from "./project/create-project-session.js";
import { renderProjectControls } from "./ui/render-project-controls.js";
import { createProjectSaveAction } from "./persistence/create-project-save-action.js";
import { restoreLastProject } from "./persistence/restore-last-project.js";
import { query } from "../shared/dom/query.js";
import { bindDocumentSettings } from "./bind-document-settings.js";
import { bindTheme } from "./bind-theme.js";
import { bindPreferences } from "./bind-preferences.js";
import { createPreferencesStore } from "./preferences/create-preferences-store.js";
import { bindMotionWorkspace } from "./bind-motion-workspace.js";
import { bindTestHubSceneLibrary } from "../scene/ui/bind-test-hub-scene-library.js";
import { createTestHubScenePlateRenderer } from "../scene/render/create-test-hub-scene-plate-renderer.js";
import { createTestHubCompositionRenderer } from "../scene/render/create-test-hub-composition-renderer.js";
import { bindOutputWorkspace } from "../output/bind-output-workspace.js";
import { bindMaterialWorkspace } from "../material/ui/bind-material-workspace.js";
import { bindAssetManagement } from "./bind-asset-management.js";
import {
  createMediaRuntime,
  createBrowserMediaRuntimeAdapters,
} from "../core/media/create-media-runtime.js";
import { createBrowserFileHandleStore } from "../core/media/create-browser-file-handle-store.js";
import { bindEditWorkspace } from "./bind-edit-workspace.js";
import { createMediaTimelinePlaybackController } from "../core/media/evaluate-media-timeline.js";
import { createSvgFrameExporter } from "../output/create-svg-frame-exporter.js";
import {
  createBrowserSvgRasterizer,
  createPngFrameExporter,
} from "../output/create-png-frame-exporter.js";
import { createProjectFrameComposer } from "../output/create-project-frame-composer.js";
import { createPngSequenceArchive } from "../output/create-png-sequence-archive.js";
import { createRenderQueueStore } from "../output/create-render-queue-store.js";
import { createPngSequenceRenderQueue } from "../output/create-png-sequence-render-queue.js";
import { createWebMVideoExporter } from "../output/create-webm-video-exporter.js";
import { inspectOutputCapabilities } from "../output/inspect-output-capabilities.js";
import { createPathsCrossingStationProject } from "../scene/samples/create-paths-crossing-station.js";

function createProjectFromPreferences(preferences) {
  const defaults = preferences.get().newProject;
  return createProject({
    settings: {
      width: defaults.width,
      height: defaults.height,
      fps: defaults.fps,
    },
    durationSeconds: defaults.durationSeconds,
  });
}

export function startApplication() {
  const preferences = createPreferencesStore();
  let store;
  try {
    store = createProjectStore();
  } catch (error) {
    store = {
      load: async () => null,
      save: async () => {
        throw error;
      },
    };
  }

  let sceneWorkspace,
    motionWorkspace,
    outputWorkspace,
    materialWorkspace,
    assetManagement,
    editWorkspace;
  let mediaRuntime;
  let timelinePlayback;
  const fileHandleStore = createBrowserFileHandleStore();
  const session = createProjectSession(
    createProjectFromPreferences(preferences),
    (project, history) => {
      renderProjectControls(project, history);
      motionWorkspace?.syncProject(project);
      sceneWorkspace?.render(motionWorkspace?.getFrame() ?? 0);
      outputWorkspace?.render();
      materialWorkspace?.render();
      assetManagement?.render();
      editWorkspace?.render();
      query("#save-status").textContent = "UNSAVED";
      query("#save-status").dataset.state = "unsaved";
    },
  );

  const saveProject = createProjectSaveAction({
    getProject: session.getProject,
    getRevision: session.getRevision,
    store,
    onStatus: (status) => {
      query("#save-project").disabled = status === "SAVING";
      query("#save-status").textContent = status;
      query("#save-status").dataset.state =
        status === "SAVE ERROR"
          ? "error"
          : status === "SAVED"
            ? "saved"
            : "unsaved";
      if (status !== "SAVING") query("#save-project").disabled = false;
    },
  });

  const createCanvas = () => document.createElement("canvas");
  const scenePlateRenderer = createTestHubScenePlateRenderer({ createCanvas });
  const compositionRenderer = createTestHubCompositionRenderer({
    createCanvas,
  });

  sceneWorkspace = bindSceneWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
    getFrame: () => motionWorkspace?.getFrame() ?? 0,
    scenePlateRenderer,
    compositionRenderer,
    onSelectionChange: () => materialWorkspace?.render(),
  });

  motionWorkspace = bindMotionWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
    onFrameChange: (frame) => {
      sceneWorkspace.renderFrame(frame);
      editWorkspace?.renderPreview(frame);
      timelinePlayback?.updateFrame(frame);
    },
    onPlaybackStateChange: (playing, frame) =>
      timelinePlayback?.setPlaying(playing, frame),
  });

  materialWorkspace = bindMaterialWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
    getSelectedLayer: sceneWorkspace.getSelectedLayer,
  });
  mediaRuntime = createMediaRuntime({
    adapters: createBrowserMediaRuntimeAdapters({
      resolveSource: async (asset) =>
        assetManagement?.getResolvedExternalSource(asset.source.id) ?? null,
      resolveFrame: async (_locator, asset, frame) => {
        const source = assetManagement?.getResolvedExternalSource(
          asset.source.id,
        );
        return source instanceof Map ? (source.get(frame.name) ?? null) : null;
      },
    }),
  });
  timelinePlayback = createMediaTimelinePlaybackController({
    getProject: session.getProject,
    mediaRuntime,
    onStatus: (message) => {
      const output = query("#edit-status");
      output.textContent = message;
      output.dataset.state = "error";
    },
  });
  assetManagement = bindAssetManagement({
    getProject: session.getProject,
    setProject: session.commitProject,
    registerRuntimeSource: (sourceId, resource) =>
      mediaRuntime.registerSource(sourceId, resource),
    unregisterRuntimeSource: (sourceId) =>
      mediaRuntime.unregisterSource(sourceId),
    fileHandleStore,
  });
  editWorkspace = bindEditWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
    getFrame: () => motionWorkspace?.getFrame() ?? 0,
    mediaRuntime,
    getResolvedExternalSource: (sourceId) =>
      assetManagement?.getResolvedExternalSource(sourceId) ?? null,
  });

  query("#load-sample").addEventListener("click", () => {
    if (
      preferences.get().confirmBeforeReplace &&
      !confirm(
        "Load the Paths Crossing / Station sample? The current project will be replaced.",
      )
    )
      return;
    session.replaceProject(createPathsCrossingStationProject());
  });

  bindProjectControls({
    getProject: session.getProject,
    setProject: session.commitProject,
    replaceProject: session.replaceProject,
    restoreProject: session.restoreProject,
    createNewProject: () => {
      const defaults = preferences.get().newProject;
      session.createNewProject({
        settings: {
          width: defaults.width,
          height: defaults.height,
          fps: defaults.fps,
        },
        durationSeconds: defaults.durationSeconds,
      });
    },
    getPreferences: preferences.get,
    history: session.getHistory(),
    renderHeader: () =>
      renderProjectControls(session.getProject(), session.getHistory()),
    saveProject,
  });

  bindWorkspaceNavigation({
    initialWorkspace: preferences.get().startupWorkspace,
  });
  bindTestHubSceneLibrary({
    getProject: session.getProject,
    setProject: session.commitProject,
    onSelect: sceneWorkspace.selectLayer,
  });
  bindDocumentSettings({
    getProject: session.getProject,
    setProject: session.commitProject,
  });

  const themeController = bindTheme({ preferences });
  bindPreferences({
    store: preferences,
    setTheme: themeController.setTheme,
  });

  const exportSvgFrame = createSvgFrameExporter({
    renderScenePlate: scenePlateRenderer,
    renderComposition: compositionRenderer,
    createSvg: () =>
      document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    serializeSvg: (svg) => new XMLSerializer().serializeToString(svg),
    download: (content, filename, type) => {
      const url = URL.createObjectURL(new Blob([content], { type }));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    },
  });
  const rasterizeSvg = createBrowserSvgRasterizer({
    createImage: () => new Image(),
    createCanvas,
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => URL.revokeObjectURL(url),
  });
  const exportPngFrame = createPngFrameExporter({
    renderScenePlate: scenePlateRenderer,
    renderComposition: compositionRenderer,
    createSvg: () =>
      document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    serializeSvg: (svg) => new XMLSerializer().serializeToString(svg),
    rasterizeSvg,
    download: (blob, filename) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    },
  });
  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const decodeImageBitmap = async (blob) => {
    if (typeof globalThis.createImageBitmap === "function")
      return globalThis.createImageBitmap(blob);
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () =>
          reject(new Error("Browser could not decode a rendered PNG frame."));
        image.src = url;
      });
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  const renderProjectPngFrame = createProjectFrameComposer({
    exportScenePngFrame: exportPngFrame,
    mediaRuntime,
    createCanvas,
    createImageBitmap: decodeImageBitmap,
    download: downloadBlob,
    onDiagnostic: (message) => {
      query("#output-render-status").textContent = message;
    },
  });
  const renderQueueStore = createRenderQueueStore();
  const renderQueue = createPngSequenceRenderQueue({
    renderFrame: renderProjectPngFrame,
    createArchive: createPngSequenceArchive,
    download: downloadBlob,
    store: renderQueueStore,
  });
  const exportWebMVideo = createWebMVideoExporter({
    renderFrame: renderProjectPngFrame,
    mediaRuntime,
    createCanvas,
    createImageBitmap: (blob) => globalThis.createImageBitmap(blob),
    store: renderQueueStore,
    createMediaRecorder:
      typeof globalThis.MediaRecorder === "function"
        ? (stream, options) => new globalThis.MediaRecorder(stream, options)
        : null,
    createAudioContext: () => {
      const AudioContextConstructor =
        globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioContextConstructor)
        throw new Error("Web Audio is unavailable in this browser.");
      return new AudioContextConstructor();
    },
    download: downloadBlob,
  });
  outputWorkspace = bindOutputWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
    exportSvgFrame,
    exportPngFrame: renderProjectPngFrame,
    renderQueue,
    exportWebMVideo,
    checkpointPersistent: renderQueueStore.supported,
    renderQueueStore,
    inspectCapabilities: inspectOutputCapabilities,
  });
  void renderQueueStore
    .recoverInterruptedJobs()
    .then(() => outputWorkspace?.render());

  async function restore() {
    try {
      const saved = await restoreLastProject(store);
      if (saved) {
        session.replaceProject(saved);
        query("#save-status").textContent = "SAVED";
        query("#save-status").dataset.state = "saved";
      } else {
        query("#save-status").textContent = "UNSAVED";
        query("#save-status").dataset.state = "unsaved";
      }
      await assetManagement?.restorePersistentSources({
        requestPermission: false,
      });
    } catch (error) {
      query("#save-status").textContent = "LOCAL STORAGE ERROR";
      console.error(error);
    }
  }

  restore();
  return Object.freeze({
    ...session,
    mediaRuntime,
    fileHandleStore,
    editWorkspace,
    timelinePlayback,
    renderQueueStore,
    async dispose() {
      timelinePlayback.dispose();
      editWorkspace.dispose();
      mediaRuntime.dispose();
      await fileHandleStore.close();
      await renderQueueStore.close();
    },
  });
}
