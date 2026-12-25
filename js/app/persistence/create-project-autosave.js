import { query } from "../../shared/dom/query.js";
export function createProjectAutosave({
  getProject,
  store,
  onSaved = () => {},
}) {
  let timer;
  return function scheduleProjectSave() {
    clearTimeout(timer);
    query("#save-status").textContent = "UNSAVED";
    timer = setTimeout(async () => {
      try {
        const project = getProject();
        project.updatedAt = new Date().toISOString();
        await store.save(project);
        localStorage.setItem("henkei:last-project", project.id);
        query("#save-status").textContent = "SAVED";
        onSaved(project);
      } catch (error) {
        query("#save-status").textContent = "SAVE ERROR";
        console.error(error);
      }
    }, 300);
  };
}
