import { createLayer } from "../model/create-layer.js";
import { addLayer } from "../model/add-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleAddLayer({ type, project, setProject, onSelect }) {
  const scene = getActiveScene(project),
    layer = createLayer(type, {
      name:
        type[0].toUpperCase() +
        type.slice(1) +
        " " +
        String(scene.layers.length + 1).padStart(2, "0"),
    });
  setProject(updateActiveScene(project, addLayer(scene, layer)));
  onSelect(layer.id);
}
