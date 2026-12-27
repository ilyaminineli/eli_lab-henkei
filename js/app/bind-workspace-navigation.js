import { query } from "../shared/dom/query.js";
import { workspaceRegistry } from "../core/workspaces.js";

export function bindWorkspaceNavigation({ initialWorkspace = "scene" } = {}) {
  const buttons = [...document.querySelectorAll("[data-workspace]")];

  function activate(workspaceId) {
    const workspace = workspaceRegistry.get(workspaceId);
    if (!workspace) return false;
    for (const item of buttons) {
      const active = item.dataset.workspace === workspace.id;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-current", active ? "page" : "false");
    }
    const scene = workspace.id === "scene";
    query("#scene-workspace").hidden = !scene;
    query("#reserved-workspace").hidden = scene;
    query("#reserved-heading").textContent = workspace.label;
    for (const panel of document.querySelectorAll("[data-workspace-panel]"))
      panel.hidden = panel.dataset.workspacePanel !== workspace.id;
    return true;
  }

  for (const button of buttons)
    button.addEventListener("click", () => activate(button.dataset.workspace));

  activate(initialWorkspace);
  return Object.freeze({ activate });
}
