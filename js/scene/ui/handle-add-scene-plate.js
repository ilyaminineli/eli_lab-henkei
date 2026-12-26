import { createScenePlateLayer } from "../model/create-scene-plate-layer.js";
import { addLayer } from "../model/add-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";

export function handleAddScenePlate({
  sceneId,
  project,
  setProject,
  onSelect = () => {},
}) {
  if (!project || typeof setProject !== "function") {
    throw new TypeError("A project and setProject callback are required");
  }
  const scene = getActiveScene(project);
  if (!scene) throw new Error("The project has no active scene.");

  const layer = createScenePlateLayer(sceneId, {
    width: scene.width,
    height: scene.height,
    fps: project.settings?.fps ?? 30,
  });
  const nextProject = updateActiveScene(project, addLayer(scene, layer));
  setProject(nextProject);
  onSelect(layer.id);
  return layer;
}
