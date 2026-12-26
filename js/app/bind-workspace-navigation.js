import { query } from "../shared/dom/query.js";
import { workspaceRegistry } from "../core/workspaces.js";
export function bindWorkspaceNavigation() {
  for (const button of document.querySelectorAll("[data-workspace]"))
    button.addEventListener("click", () => {
      const workspace = workspaceRegistry.get(button.dataset.workspace);
      if (!workspace) return;
      for (const item of document.querySelectorAll("[data-workspace]")) {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-current", active ? "page" : "false");
      }
      const scene = workspace.id === "scene";
      query("#scene-workspace").hidden = !scene;
      query("#reserved-workspace").hidden = scene;
      query("#reserved-heading").textContent = workspace.label;
      for (const panel of document.querySelectorAll("[data-workspace-panel]"))
        panel.hidden = panel.dataset.workspacePanel !== workspace.id;
    });
}
