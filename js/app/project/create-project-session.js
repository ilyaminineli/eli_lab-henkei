import { clone } from "../../shared/clone.js";
import { createProject } from "../../core/project/create-project.js";
import { createHistory } from "../../core/history/create-history.js";
import { ensureProjectScene } from "./ensure-project-scene.js";
export function createProjectSession(initialProject, onChange = () => {}) {
  let project = ensureProjectScene(clone(initialProject)),
    history = createHistory(project);
  function getProject() {
    return clone(project);
  }
  function commitProject(next) {
    project = clone(next);
    history.push(project);
    onChange(project, history);
    return getProject();
  }
  function replaceProject(next) {
    project = ensureProjectScene(clone(next));
    history.clear(project);
    onChange(project, history);
    return getProject();
  }
  function restoreProject(next) {
    project = clone(next);
    onChange(project, history);
    return getProject();
  }
  function createNewProject() {
    return replaceProject(createProject());
  }
  function undo() {
    if (history.canUndo()) restoreProject(history.undo());
  }
  function redo() {
    if (history.canRedo()) restoreProject(history.redo());
  }
  return Object.freeze({
    getProject,
    commitProject,
    replaceProject,
    restoreProject,
    createNewProject,
    undo,
    redo,
    getHistory: () => history,
  });
}
