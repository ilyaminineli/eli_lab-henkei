import { clone } from "../../shared/clone.js";
import { createProject } from "../../core/project/create-project.js";
import { validateProject } from "../../core/project/validate-project.js";
import { createHistory } from "../../core/history/create-history.js";
import { ensureProjectScene } from "./ensure-project-scene.js";
import { createProjectTransactionCoordinator } from "./create-project-transaction-coordinator.js";

export function createProjectSession(initialProject, onChange = () => {}) {
  let project = ensureProjectScene(clone(initialProject)),
    history = createHistory(project),
    revision = 0;
  function getProject() {
    return clone(project);
  }
  function commitProject(next) {
    project = clone(next);
    revision += 1;
    history.push(project);
    onChange(project, history);
    return getProject();
  }
  function replaceProject(next) {
    project = ensureProjectScene(clone(next));
    revision += 1;
    history.clear(project);
    onChange(project, history);
    return getProject();
  }
  function restoreProject(next) {
    project = clone(next);
    revision += 1;
    onChange(project, history);
    return getProject();
  }
  function createNewProject(options = {}) {
    return replaceProject(createProject(options));
  }
  function undo() {
    if (history.canUndo()) restoreProject(history.undo());
  }
  function redo() {
    if (history.canRedo()) restoreProject(history.redo());
  }
  const transactions = createProjectTransactionCoordinator(
    {
      getProject,
      getRevision: () => revision,
      commitProject,
    },
    { validate: validateProject },
  );
  return Object.freeze({
    getProject,
    getRevision: () => revision,
    commitProject,
    replaceProject,
    restoreProject,
    createNewProject,
    undo,
    redo,
    beginTransaction: transactions.beginTransaction,
    getHistory: () => history,
  });
}
