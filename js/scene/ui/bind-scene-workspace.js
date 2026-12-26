import { query } from "../../shared/dom/query.js";
import { renderSceneWorkspace } from "./render-scene-workspace.js";
import { handleAddLayer } from "./handle-add-layer.js";
import { handleAddPreset } from "./handle-add-preset.js";
import { handleRemoveLayer } from "./handle-remove-layer.js";
import { handleReorderLayer } from "./handle-reorder-layer.js";
import { handleLayerPropertyChange } from "./handle-layer-property-change.js";
import { handlePresetChange } from "./handle-preset-change.js";
export function bindSceneWorkspace({ getProject, setProject }) {
  let selectedLayerId = null;
  const svg = query("#scene-svg"),
    list = query("#layer-list"),
    empty = query("#layer-empty"),
    inspector = query("#layer-inspector");
  const selectLayer = (id) => {
    selectedLayerId = id;
    render();
  };
  const render = () => {
    renderSceneWorkspace({
      project: getProject(),
      svg,
      list,
      empty,
      inspector,
      selectedLayerId,
      onSelect: selectLayer,
    });
    query("#delete-layer").disabled = !selectedLayerId;
  };
  for (const type of ["rect", "ellipse", "text"])
    query("#add-" + type).addEventListener("click", () => {
      handleAddLayer({
        type,
        project: getProject(),
        setProject,
        onSelect: selectLayer,
      });
      render();
    });
  query("#add-preset").addEventListener("click", () => {
    const presetId = query("#scene-preset").value;
    if (!presetId) return;
    handleAddPreset({
      presetId,
      project: getProject(),
      setProject,
      onSelect: selectLayer,
    });
    render();
  });
  query("#delete-layer").addEventListener("click", () => {
    handleRemoveLayer({
      project: getProject(),
      setProject,
      layerId: selectedLayerId,
      onSelect: selectLayer,
    });
    render();
  });
  for (const [selector, direction] of [
    ["#layer-up", 1],
    ["#layer-down", -1],
  ])
    query(selector).addEventListener("click", () => {
      handleReorderLayer({
        project: getProject(),
        setProject,
        layerId: selectedLayerId,
        direction,
      });
      render();
    });
  for (const key of ["name", "x", "y", "width", "height", "fill"])
    query("#layer-" + key).addEventListener("change", (event) => {
      handleLayerPropertyChange({
        project: getProject(),
        setProject,
        layerId: selectedLayerId,
        key,
        value: event.target.value,
      });
      render();
    });
  query("#preset-parameters").addEventListener("change", (event) => {
    const input = event.target.closest("[data-preset-key]");
    if (!input || !selectedLayerId) return;
    const value =
      input.type === "checkbox"
        ? input.checked
        : input.type === "number"
          ? Number(input.value)
          : input.value;
    try {
      handlePresetChange({
        project: getProject(),
        setProject,
        layerId: selectedLayerId,
        key: input.dataset.presetKey,
        value,
      });
      input.setCustomValidity("");
      render();
    } catch (error) {
      input.setCustomValidity(error.message);
      input.reportValidity();
    }
  });
  svg.addEventListener("click", (event) => {
    const target = event.target.closest("[data-layer-id]");
    if (target) selectLayer(target.dataset.layerId);
  });
  render();
  return Object.freeze({ render, selectedLayerId: () => selectedLayerId });
}
