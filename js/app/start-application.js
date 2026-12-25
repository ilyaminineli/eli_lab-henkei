import { createProject } from "../core/project/create-project.js";
import { createProjectStore } from "../core/storage/create-project-store.js";
import { bindProjectControls } from "./bind-project-controls.js";
import { bindWorkspaceNavigation } from "./bind-workspace-navigation.js";
import { bindSceneWorkspace } from "../scene/ui/bind-scene-workspace.js";
import { createProjectSession } from "./project/create-project-session.js";
import { renderProjectControls } from "./ui/render-project-controls.js";
import { createProjectAutosave } from "./persistence/create-project-autosave.js";
import { restoreLastProject } from "./persistence/restore-last-project.js";
import { query } from "../shared/dom/query.js";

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

  let sceneWorkspace;
  let scheduleSave;
  const session = createProjectSession(createProject(), (project, history) => {
    renderProjectControls(project, history);
    sceneWorkspace?.render();
    scheduleSave?.();
  });
  scheduleSave = createProjectAutosave({
    getProject: session.getProject,
    store,
  });
  sceneWorkspace = bindSceneWorkspace({
    getProject: session.getProject,
    setProject: session.commitProject,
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
    scheduleSave,
  });
  bindWorkspaceNavigation();

  async function restore() {
    try {
      const saved = await restoreLastProject(store);
      if (saved) session.replaceProject(saved);
      else scheduleSave();
    } catch (error) {
      query("#save-status").textContent = "LOCAL STORAGE ERROR";
      console.error(error);
    }
  }
  restore();
  return session;
}
