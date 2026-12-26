export function createProjectSaveAction({
  getProject,
  getRevision = () => 0,
  store,
  setLastProjectId = (id) => localStorage.setItem("henkei:last-project", id),
  onStatus = () => {},
  onSaved = () => {},
}) {
  let pending = false;
  return async function saveProject() {
    if (pending) return false;
    pending = true;
    onStatus("SAVING");
    try {
      const revision = getRevision();
      const project = getProject();
      project.updatedAt = new Date().toISOString();
      await store.save(project);
      setLastProjectId(project.id);
      onSaved(project);
      onStatus(getRevision() === revision ? "SAVED" : "UNSAVED");
      return true;
    } catch (error) {
      onStatus("SAVE ERROR");
      throw error;
    } finally {
      pending = false;
    }
  };
}
