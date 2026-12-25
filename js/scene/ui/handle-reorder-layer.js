import { reorderLayer } from "../model/reorder-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleReorderLayer({
  project,
  setProject,
  layerId,
  direction,
}) {
  if (!layerId) return;
  setProject(
    updateActiveScene(
      project,
      reorderLayer(getActiveScene(project), layerId, direction),
    ),
  );
}
