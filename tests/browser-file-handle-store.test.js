import test from "node:test";
import assert from "node:assert/strict";
import { createBrowserFileHandleStore } from "../js/core/media/create-browser-file-handle-store.js";

function fakeIndexedDB() {
  const records = new Map();
  const database = {
    objectStoreNames: { contains: () => true },
    createObjectStore() {},
    close() {},
    transaction(name, mode) {
      const tx = {
        objectStore: () => ({
          put(value, key) {
            records.set(key, value);
            return { result: key };
          },
          get(key) {
            return { result: records.get(key) ?? null };
          },
          delete(key) {
            records.delete(key);
            return { result: undefined };
          },
          getAllKeys() {
            return { result: [...records.keys()] };
          },
        }),
      };
      queueMicrotask(() => tx.oncomplete?.());
      return tx;
    },
  };
  return {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.result = database;
        request.onsuccess?.();
      });
      return request;
    },
    records,
  };
}
function handle({ permission = "granted", file = { name: "clip.mov" } } = {}) {
  return {
    kind: "file",
    queryPermission: async () => permission,
    requestPermission: async () => "granted",
    getFile: async () => file,
  };
}

test("persistent file handle store keeps handles outside project data and resolves granted permissions", async () => {
  const idb = fakeIndexedDB();
  const store = createBrowserFileHandleStore({ indexedDB: idb });
  const value = handle();
  await store.put("source-1", value);
  const resolved = await store.resolve("source-1");
  assert.equal(resolved.status, "available");
  assert.equal(resolved.file.name, "clip.mov");
  assert.equal(await store.get("source-1"), value);
  assert.deepEqual(await store.listSourceIds(), ["source-1"]);
  await store.close();
});

test("permission prompts are explicit and can be renewed only when requested", async () => {
  const idb = fakeIndexedDB();
  const store = createBrowserFileHandleStore({ indexedDB: idb });
  const value = handle({ permission: "prompt" });
  await store.put("source-2", value);
  assert.equal((await store.resolve("source-2")).status, "permission-required");
  assert.equal(
    (await store.resolve("source-2", { requestPermission: true })).status,
    "available",
  );
});

test("denied and missing handles return distinct recoverable outcomes", async () => {
  const idb = fakeIndexedDB();
  const store = createBrowserFileHandleStore({ indexedDB: idb });
  await store.put("denied", handle({ permission: "denied" }));
  assert.equal((await store.resolve("denied")).status, "permission-denied");
  assert.equal((await store.resolve("missing")).status, "missing-handle");
});

test("unsupported browsers degrade without attempting IndexedDB", async () => {
  const store = createBrowserFileHandleStore({ indexedDB: null });
  assert.equal(store.supported, false);
  assert.equal((await store.resolve("source")).status, "unsupported");
  assert.equal(await store.delete("source"), false);
});
