const STORAGE_KEY = "henkei:preferences:v1";
const LEGACY_THEME_KEY = "henkei-theme";
const WORKSPACES = new Set([
  "scene",
  "scenes",
  "motion",
  "material",
  "edit",
  "output",
]);

export const DEFAULT_PREFERENCES = Object.freeze({
  version: 1,
  theme: "dark",
  startupWorkspace: "scene",
  newProject: Object.freeze({
    width: 1920,
    height: 1080,
    fps: 30,
    durationSeconds: 10,
  }),
  confirmBeforeReplace: true,
});

function boundedInteger(value, fallback, minimum, maximum) {
  const number = Number(value);
  return Number.isInteger(number) && number >= minimum && number <= maximum
    ? number
    : fallback;
}

function boundedNumber(value, fallback, minimum, maximum) {
  const number = Number(value);
  return Number.isFinite(number) && number >= minimum && number <= maximum
    ? number
    : fallback;
}

export function normalizePreferences(value = {}) {
  const source = value && typeof value === "object" ? value : {};
  const project =
    source.newProject && typeof source.newProject === "object"
      ? source.newProject
      : {};
  return {
    version: 1,
    theme: source.theme === "light" ? "light" : "dark",
    startupWorkspace: WORKSPACES.has(source.startupWorkspace)
      ? source.startupWorkspace
      : DEFAULT_PREFERENCES.startupWorkspace,
    newProject: {
      width: boundedInteger(project.width, 1920, 64, 16384),
      height: boundedInteger(project.height, 1080, 64, 16384),
      fps: boundedInteger(project.fps, 30, 1, 120),
      durationSeconds: boundedNumber(project.durationSeconds, 10, 1, 3600),
    },
    confirmBeforeReplace: source.confirmBeforeReplace !== false,
  };
}

function clone(value) {
  return { ...value, newProject: { ...value.newProject } };
}

export function createPreferencesStore(storage) {
  let current = normalizePreferences();
  let targetStorage = storage;
  let persistent = false;

  try {
    if (targetStorage === undefined) targetStorage = globalThis.localStorage;
    const saved = targetStorage?.getItem(STORAGE_KEY);
    persistent = Boolean(targetStorage);
    if (saved) {
      current = normalizePreferences(JSON.parse(saved));
    } else {
      const legacyTheme = targetStorage?.getItem(LEGACY_THEME_KEY);
      if (legacyTheme === "light" || legacyTheme === "dark")
        current = normalizePreferences({ theme: legacyTheme });
    }
  } catch {
    persistent = false;
    current = normalizePreferences();
  }

  function persist() {
    try {
      targetStorage?.setItem(STORAGE_KEY, JSON.stringify(current));
      persistent = Boolean(targetStorage);
    } catch {
      persistent = false;
    }
  }

  return Object.freeze({
    get() {
      return clone(current);
    },
    update(patch = {}) {
      const next = {
        ...current,
        ...patch,
        newProject: {
          ...current.newProject,
          ...(patch.newProject ?? {}),
        },
      };
      current = normalizePreferences(next);
      persist();
      return clone(current);
    },
    reset() {
      current = normalizePreferences(DEFAULT_PREFERENCES);
      persist();
      return clone(current);
    },
    isPersistent() {
      return persistent;
    },
  });
}
