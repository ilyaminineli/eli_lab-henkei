import test from "node:test";
import assert from "node:assert/strict";
import {
  createPreferencesStore,
  DEFAULT_PREFERENCES,
  normalizePreferences,
} from "../js/app/preferences/create-preferences-store.js";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    values,
  };
}

test("preferences use independent defaults and persist a versioned record", () => {
  const storage = memoryStorage();
  const store = createPreferencesStore(storage);
  assert.deepEqual(store.get(), normalizePreferences(DEFAULT_PREFERENCES));
  store.update({
    theme: "light",
    startupWorkspace: "motion",
    newProject: { width: 1080, height: 1920, fps: 24, durationSeconds: 8 },
    confirmBeforeReplace: false,
  });
  const persisted = JSON.parse(storage.getItem("henkei:preferences:v1"));
  assert.equal(persisted.version, 1);
  assert.equal(persisted.theme, "light");
  assert.equal(persisted.startupWorkspace, "motion");
  assert.equal(persisted.newProject.width, 1080);
  assert.equal(persisted.confirmBeforeReplace, false);
  assert.equal(store.isPersistent(), true);
});

test("preferences restore the legacy theme key when no versioned record exists", () => {
  const storage = memoryStorage({ "henkei-theme": "light" });
  const store = createPreferencesStore(storage);
  assert.equal(store.get().theme, "light");
  assert.equal(store.get().startupWorkspace, "scene");
});

test("invalid and out-of-range values normalize to safe defaults", () => {
  const preferences = normalizePreferences({
    theme: "sepia",
    startupWorkspace: "unknown",
    newProject: {
      width: 1,
      height: "bad",
      fps: 1000,
      durationSeconds: -4,
    },
    confirmBeforeReplace: "false",
  });
  assert.equal(preferences.theme, "dark");
  assert.equal(preferences.startupWorkspace, "scene");
  assert.deepEqual(preferences.newProject, {
    width: 1920,
    height: 1080,
    fps: 30,
    durationSeconds: 10,
  });
  assert.equal(preferences.confirmBeforeReplace, true);
});

test("reset returns all preferences to defaults", () => {
  const store = createPreferencesStore(memoryStorage());
  store.update({ theme: "light", startupWorkspace: "output" });
  assert.deepEqual(store.reset(), normalizePreferences(DEFAULT_PREFERENCES));
});


test("preference storage failures degrade to memory-only defaults without blocking startup", () => {
  const unavailable = {
    getItem() {
      throw new Error("Storage access denied");
    },
    setItem() {
      throw new Error("Storage access denied");
    },
  };
  const store = createPreferencesStore(unavailable);
  assert.equal(store.get().theme, "dark");
  assert.equal(store.isPersistent(), false);
  assert.doesNotThrow(() => store.update({ theme: "light" }));
  assert.equal(store.get().theme, "light");
  assert.equal(store.isPersistent(), false);
});
