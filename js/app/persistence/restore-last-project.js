import { migrateProject } from "../../core/project/migrate-project.js";

export async function restoreLastProject(store) {
  const id = localStorage.getItem("henkei:last-project");
  const saved = id ? await store.load(id) : null;
  return saved ? migrateProject(saved) : null;
}
