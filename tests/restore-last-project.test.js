import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { restoreLastProject } from "../js/app/persistence/restore-last-project.js";

test("restores saved ELIHK v1 projects through the current schema migration", async () => {
  const legacy = createProject({ id: "legacy-stored-project" });
  legacy.schemaVersion = 1;
  delete legacy.format;
  delete legacy.formatVersion;
  let storedId = null;
  globalThis.localStorage = {
    getItem: (key) =>
      key === "henkei:last-project" ? "legacy-stored-project" : null,
  };
  try {
    const restored = await restoreLastProject({
      load: async (id) => {
        storedId = id;
        return structuredClone(legacy);
      },
    });
    assert.equal(storedId, "legacy-stored-project");
    assert.equal(restored.schemaVersion, 2);
    assert.equal(restored.format, "ELIHK");
    assert.equal(restored.formatVersion, 2);
  } finally {
    delete globalThis.localStorage;
  }
});

test("returns null when no last-project ID is stored", async () => {
  globalThis.localStorage = { getItem: () => null };
  try {
    assert.equal(await restoreLastProject({ load: async () => null }), null);
  } finally {
    delete globalThis.localStorage;
  }
});
