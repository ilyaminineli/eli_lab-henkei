import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createProjectSaveAction } from "../js/app/persistence/create-project-save-action.js";
test("saves only when explicitly invoked and records the selected project", async () => {
  const project = createProject({ name: "Manual Save" });
  let writes = 0;
  let lastProjectId = null;
  const statuses = [];
  const save = createProjectSaveAction({
    getProject: () => structuredClone(project),
    store: {
      save: async (value) => {
        writes += 1;
        assert.equal(value.name, "Manual Save");
      },
    },
    setLastProjectId: (id) => {
      lastProjectId = id;
    },
    onStatus: (status) => statuses.push(status),
  });
  assert.equal(writes, 0);
  assert.equal(await save(), true);
  assert.equal(writes, 1);
  assert.equal(lastProjectId, project.id);
  assert.deepEqual(statuses, ["SAVING", "SAVED"]);
});
test("keeps the project dirty if it changes while a save is in flight", async () => {
  let revision = 1;
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  const statuses = [];
  const save = createProjectSaveAction({
    getProject: createProject,
    getRevision: () => revision,
    store: { save: () => pending },
    setLastProjectId: () => {},
    onStatus: (status) => statuses.push(status),
  });
  const result = save();
  revision += 1;
  release();
  await result;
  assert.deepEqual(statuses, ["SAVING", "UNSAVED"]);
});
