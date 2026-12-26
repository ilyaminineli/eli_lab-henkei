import { clone } from "../../shared/clone.js";
import { createIndexedDBAdapter } from "./create-indexeddb-adapter.js";
export function createProjectStore({
  adapter = createIndexedDBAdapter(),
} = {}) {
  return Object.freeze({
    async save(project) {
      if (!project || typeof project.id !== "string" || !project.id.trim())
        throw new TypeError("A project id is required.");
      await adapter.set(project.id, clone(project));
      return project.id;
    },
    async load(id) {
      if (typeof id !== "string" || !id.trim()) return null;
      const value = await adapter.get(id);
      return value ? clone(value) : null;
    },
    remove: (id) => adapter.delete(id),
    async list() {
      return typeof adapter.list === "function"
        ? (await adapter.list()).map(clone)
        : [];
    },
  });
}
