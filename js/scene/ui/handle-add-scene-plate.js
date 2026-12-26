import { createScenePlateLayer } from "../model/create-scene-plate-layer.js";
import { addLayer } from "../model/add-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
import { ensureTestHubSceneSmartObject } from "../model/create-test-hub-smart-object.js";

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

  const linked = ensureTestHubSceneSmartObject(project, sceneId);
  const layer = {
    ...createScenePlateLayer(sceneId, {
      width: scene.width,
      height: scene.height,
      fps: project.settings?.fps ?? 30,
    }),
    smartObjectId: linked.smartObject.id,
    instanceOverrides: {},
  };
  const nextProject = updateActiveScene(linked.project, addLayer(scene, layer));
  setProject(nextProject);
  onSelect(layer.id);
  return layer;
}
