import { query } from "../shared/dom/query.js";
import { parseProject } from "../core/project.js";
import { parseNativeProject } from "../core/project/parse-native-project.js";
import { serializeNativeProject } from "../core/project/serialize-native-project.js";
export function bindProjectControls({
  getProject,
  setProject,
  replaceProject,
  restoreProject,
  createNewProject,
  history,
  renderHeader,
  saveProject,
  getPreferences = () => ({ confirmBeforeReplace: true }),
}) {
  query("#save-project").addEventListener("click", async () => {
    try {
      await saveProject();
    } catch (error) {
      console.error(error);
    }
  });
  query("#project-name").addEventListener("change", (event) =>
    setProject({
      ...getProject(),
      name: event.target.value.trim() || "Untitled HENKEI",
    }),
  );
  query("#undo-button").addEventListener("click", () => {
    if (history.canUndo()) restoreProject(history.undo());
  });
  query("#redo-button").addEventListener("click", () => {
    if (history.canRedo()) restoreProject(history.redo());
  });
  const confirmBeforeReplace = (message) =>
    getPreferences().confirmBeforeReplace === false || confirm(message);
  query("#new-project").addEventListener("click", () => {
    if (
      confirmBeforeReplace(
        "Create a new project? Unsaved changes will be discarded.",
      )
    )
      createNewProject();
  });
  query("#export-project").addEventListener("click", () => {
    const project = getProject(),
      blob = new Blob([serializeNativeProject(project)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      anchor = document.createElement("a");
    anchor.href = url;
    anchor.download =
      (project.name.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase() ||
        "henkei-project") + ".elihk";
    anchor.click();
    URL.revokeObjectURL(url);
  });
  query("#import-project").addEventListener("click", () =>
    query("#project-file").click(),
  );
  query("#project-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (
      !confirmBeforeReplace(
        "Open this project and replace the current project? Unsaved changes will be discarded.",
      )
    ) {
      event.target.value = "";
      return;
    }
    try {
      const source = await file.text();
      replaceProject(
        file.name.toLowerCase().endsWith(".elihk")
          ? parseNativeProject(source)
          : parseProject(source),
      );
    } catch (error) {
      query("#save-status").textContent = "OPEN FAILED · " + error.message;
    }
    event.target.value = "";
  });
}
