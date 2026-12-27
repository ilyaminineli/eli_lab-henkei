import { query } from "../shared/dom/query.js";

const WORKSPACE_LABELS = [
  ["scene", "SCENE"],
  ["scenes", "SCENES"],
  ["motion", "MOTION"],
  ["material", "MATERIAL"],
  ["edit", "EDIT"],
  ["output", "OUTPUT"],
];

export function bindPreferences({ store, setTheme }) {
  const dialog = query("#preferences-dialog");
  const theme = query("#preference-theme");
  const startup = query("#preference-startup-workspace");
  const width = query("#preference-project-width");
  const height = query("#preference-project-height");
  const fps = query("#preference-project-fps");
  const duration = query("#preference-project-duration");
  const confirmReplace = query("#preference-confirm-replace");
  const status = query("#preferences-status");

  function render() {
    const preferences = store.get();
    theme.value = preferences.theme;
    startup.value = preferences.startupWorkspace;
    width.value = String(preferences.newProject.width);
    height.value = String(preferences.newProject.height);
    fps.value = String(preferences.newProject.fps);
    duration.value = String(preferences.newProject.durationSeconds);
    confirmReplace.checked = preferences.confirmBeforeReplace;
    status.textContent = store.isPersistent()
      ? "PREFERENCES SAVED LOCALLY · SEPARATE FROM ELIHK PROJECTS"
      : "LOCAL PREFERENCE STORAGE IS UNAVAILABLE IN THIS BROWSER CONTEXT";
  }

  query("#open-preferences").addEventListener("click", () => {
    render();
    dialog.showModal();
  });
  query("#preferences-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  theme.addEventListener("change", () => {
    const next = store.update({ theme: theme.value });
    setTheme(next.theme);
    render();
  });
  startup.addEventListener("change", () => {
    store.update({ startupWorkspace: startup.value });
    render();
  });
  for (const field of [width, height, fps, duration]) {
    field.addEventListener("change", () => {
      const preferences = store.update({
        newProject: {
          width: Number(width.value),
          height: Number(height.value),
          fps: Number(fps.value),
          durationSeconds: Number(duration.value),
        },
      });
      render();
      if (
        preferences.newProject.width !== Number(width.value) ||
        preferences.newProject.height !== Number(height.value) ||
        preferences.newProject.fps !== Number(fps.value) ||
        preferences.newProject.durationSeconds !== Number(duration.value)
      ) {
        status.textContent = "INVALID VALUE · DEFAULT RESTORED";
      }
    });
  }
  confirmReplace.addEventListener("change", () => {
    store.update({ confirmBeforeReplace: confirmReplace.checked });
    render();
  });
  query("#preferences-reset").addEventListener("click", () => {
    const defaults = store.reset();
    setTheme(defaults.theme);
    render();
    status.textContent = "PREFERENCES RESET TO DEFAULTS";
  });

  render();
  return Object.freeze({
    render,
    getPreferences: store.get,
  });
}
