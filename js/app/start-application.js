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
import { bindTestHubSceneLibrary } from "../scene/ui/bind-test-hub-scene-library.js";
import { createTestHubScenePlateRenderer } from "../scene/render/create-test-hub-scene-plate-renderer.js";
import { createTestHubCompositionRenderer } from "../scene/render/create-test-hub-composition-renderer.js";
import { bindOutputWorkspace } from "../output/bind-output-workspace.js";
import { bindMaterialWorkspace } from "../material/ui/bind-material-workspace.js";
import { bindAssetManagement } from "./bind-asset-management.js";
import { createSvgFrameExporter } from "../output/create-svg-frame-exporter.js";
import {
  createBrowserSvgRasterizer,
  createPngFrameExporter,
} from "../output/create-png-frame-exporter.js";
import { createPathsCrossingStationProject } from "../scene/samples/create-paths-crossing-station.js";
export function startApplication() {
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
  let sceneWorkspace, outputWorkspace, materialWorkspace, assetManagement;
  const session = createProjectSession(createProject(), (project, history) => {
    renderProjectControls(project, history);
    sceneWorkspace?.render();
    outputWorkspace?.render();
    materialWorkspace?.render();
    assetManagement?.render();
    query("#save-status").textContent = "UNSAVED";
    query("#save-status").dataset.state = "unsaved";
  });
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
    scenePlateRenderer,
    compositionRenderer,
    onSelectionChange: () => materialWorkspace?.render(),
  });
  materialWorkspace = bindMaterialWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
    getSelectedLayer: sceneWorkspace.getSelectedLayer,
  });
  assetManagement = bindAssetManagement({
    getProject: session.getProject,
    setProject: session.commitProject,
  });
  query("#load-sample").addEventListener("click", () => {
    if (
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
    createNewProject: session.createNewProject,
    history: session.getHistory(),
    renderHeader: () =>
      renderProjectControls(session.getProject(), session.getHistory()),
    saveProject,
  });
  bindWorkspaceNavigation();
  bindTestHubSceneLibrary({
    getProject: session.getProject,
    setProject: session.commitProject,
    onSelect: sceneWorkspace.selectLayer,
  });
  bindDocumentSettings({
    getProject: session.getProject,
    setProject: session.commitProject,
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
  outputWorkspace = bindOutputWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
    exportSvgFrame,
    exportPngFrame,
  });
  bindTheme();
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
    } catch (error) {
      query("#save-status").textContent = "LOCAL STORAGE ERROR";
      console.error(error);
    }
  }
  restore();
  return session;
}
