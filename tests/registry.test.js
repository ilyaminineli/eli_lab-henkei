import test from "node:test";
import assert from "node:assert/strict";
import { createRegistry } from "../js/core/registry.js";

test("registers and retrieves modules by stable id", () => {
  const registry = createRegistry("workspace");
  const descriptor = { id: "scene", label: "Scene" };
  registry.register(descriptor);
  assert.deepEqual(registry.get("scene"), descriptor);
  assert.deepEqual(registry.list(), [descriptor]);
});

test("rejects duplicate and invalid registrations", () => {
  const registry = createRegistry("workspace");
  registry.register({ id: "scene" });
  assert.throws(
    () => registry.register({ id: "scene" }),
    /already registered/i,
  );
  assert.throws(() => registry.register({ label: "Missing id" }), /id/i);
});
