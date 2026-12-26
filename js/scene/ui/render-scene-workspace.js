import { renderScene } from "../render/render-scene.js";
import { getActiveScene } from "./get-active-scene.js";
import { findLayer } from "./find-layer.js";
import { renderLayerList } from "./render-layer-list.js";
import { renderLayerInspector } from "./render-layer-inspector.js";
export function renderSceneWorkspace({
  project,
  svg,
  list,
  empty,
  inspector,
  selectedLayerId,
  onSelect,
}) {
  const scene = getActiveScene(project);
  if (!scene) return;
  renderScene(svg, scene, selectedLayerId, project.assets);
  renderLayerList({ list, empty, scene, selectedLayerId, onSelect });
  renderLayerInspector(inspector, findLayer(scene, selectedLayerId));
}
