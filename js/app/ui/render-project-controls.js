import { query } from "../../shared/dom/query.js";
export function renderProjectControls(project, history) {
  query("#project-name").value = project.name;
  query("#canvas-size").textContent =
    project.settings.width + " × " + project.settings.height;
  query("#undo-button").disabled = !history.canUndo();
  query("#redo-button").disabled = !history.canRedo();
  const ratio = query("#document-ratio"),
    width = query("#document-width"),
    height = query("#document-height");
  if (ratio) ratio.value = project.settings.aspectRatio ?? "custom";
  if (width) width.value = project.settings.width;
  if (height) height.value = project.settings.height;
}
