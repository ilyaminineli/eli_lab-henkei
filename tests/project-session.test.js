import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createProjectSession } from "../js/app/project/create-project-session.js";

test("session creates an initial scene and emits committed changes", () => {
  const changes = [];
  const session = createProjectSession(createProject(), (project) =>
    changes.push(project),
  );
  assert.equal(session.getProject().scenes.length, 1);
  session.commitProject({ ...session.getProject(), name: "Study" });
  assert.equal(session.getProject().name, "Study");
  assert.equal(session.getRevision(), 1);
  assert.equal(changes.length, 1);
});

test("session replacement resets history while undo restores prior edits", () => {
  const session = createProjectSession(createProject());
  session.commitProject({ ...session.getProject(), name: "First" });
  session.commitProject({ ...session.getProject(), name: "Second" });
  session.undo();
  assert.equal(session.getProject().name, "First");
  session.replaceProject({ ...createProject(), name: "Imported" });
  assert.equal(session.getProject().name, "Imported");
  assert.equal(session.getRevision(), 4);
  assert.equal(session.getHistory().canUndo(), false);
});
