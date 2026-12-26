import { updateLayer } from "../model/update-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { findLayer } from "./find-layer.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleLayerPropertyChange({
  project,
  setProject,
  layerId,
  key,
  value,
}) {
  const scene = getActiveScene(project),
    layer = findLayer(scene, layerId);
  if (!layer) return;
  const nextValue = key === "name" || key === "fill" ? value : Number(value);
  if (typeof nextValue === "number" && !Number.isFinite(nextValue)) return;
  if ((key === "width" || key === "height") && nextValue <= 0) return;
  if (key === "fill" && layer.type === "vector" && layer.smartObjectId) {
    const overrides = structuredClone(layer.instanceOverrides ?? {});
    overrides.fill = String(nextValue);
    setProject(
      updateActiveScene(
        project,
        updateLayer(scene, layerId, { instanceOverrides: overrides }),
      ),
    );
    return;
  }
  setProject(
    updateActiveScene(
      project,
      updateLayer(scene, layerId, { [key]: nextValue }),
    ),
  );
}
