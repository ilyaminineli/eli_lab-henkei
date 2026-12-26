export function updateActiveScene(project, scene) {
  return {
    ...project,
    scenes: project.scenes.map((item, index) => (index === 0 ? scene : item)),
  };
}
