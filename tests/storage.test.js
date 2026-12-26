import test from "node:test";
import assert from "node:assert/strict";
import { createProjectStore } from "../js/core/storage.js";

function memoryStorage() {
  const values = new Map();
  return {
    async get(key) {
      return values.get(key) ?? null;
    },
    async set(key, value) {
      values.set(key, structuredClone(value));
    },
    async delete(key) {
      values.delete(key);
    },
  };
}

test("persists and restores projects through an injected storage adapter", async () => {
  const adapter = memoryStorage();
  const store = createProjectStore({ adapter });
  const project = { id: "project-1", name: "Test" };
  await store.save(project);
  assert.deepEqual(await store.load(project.id), project);
  await store.remove(project.id);
  assert.equal(await store.load(project.id), null);
});

test("rejects records without stable project ids", async () => {
  const store = createProjectStore({ adapter: memoryStorage() });
  await assert.rejects(() => store.save({ name: "No id" }), /project id/i);
});
