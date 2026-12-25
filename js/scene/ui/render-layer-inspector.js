import { query } from "../../shared/dom/query.js";
export function renderLayerInspector(inspector, layer) {
  inspector.hidden = !layer;
  if (!layer) return;
  query("#layer-name").value = layer.name;
  for (const key of ["x", "y", "width", "height"]) {
    const input = query("#layer-" + key);
    input.value = layer[key];
    input.disabled = layer.type === "text" && key === "height";
  }
  query("#layer-fill").value = layer.fill ?? "#d9ddd2";
}
