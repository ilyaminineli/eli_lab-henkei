import test from "node:test";
import assert from "node:assert/strict";

test("material workspace module and its dependencies resolve", async () => {
  const module = await import("../js/material/ui/bind-material-workspace.js");
  assert.equal(typeof module.bindMaterialWorkspace, "function");
});
