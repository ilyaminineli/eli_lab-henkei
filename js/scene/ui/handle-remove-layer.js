import { removeLayer } from "../model/remove-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleRemoveLayer({ project, setProject, layerId, onSelect }) {
  if (!layerId) return;
  setProject(
    updateActiveScene(project, removeLayer(getActiveScene(project), layerId)),
  );
  onSelect(null);
}
