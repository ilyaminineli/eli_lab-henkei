import { createScene } from "../../scene/model/create-scene.js";
export function ensureProjectScene(project) {
  if (project.scenes.length) return project;
  return {
    ...project,
    scenes: [
      createScene({
        width: project.settings.width,
        height: project.settings.height,
      }),
    ],
  };
}
