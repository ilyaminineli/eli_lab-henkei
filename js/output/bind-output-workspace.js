import { query } from "../shared/dom/query.js";

export function bindOutputWorkspace({ getProject, exportSvgFrame }) {
  if (typeof getProject !== "function" || typeof exportSvgFrame !== "function") {
    throw new TypeError("Output workspace requires project and SVG export functions");
  }
  const sceneSelect = query("#output-scene");
  const frameInput = query("#output-frame");
  const exportButton = query("#output-export-svg");
  const status = query("#output-status");

  function render() {
    const project = getProject();
    const scenes = project.scenes ?? [];
    const previousSceneId = sceneSelect.value;
    sceneSelect.replaceChildren();
    for (const scene of scenes) {
      const option = document.createElement("option");
      option.value = scene.id;
      option.textContent = scene.name;
      sceneSelect.append(option);
    }
    const selected = scenes.find((scene) => scene.id === previousSceneId);
    sceneSelect.value = selected?.id ?? scenes[0]?.id ?? "";
    const duration = Math.max(1, Number(project.timeline?.durationFrames) || 1);
    frameInput.max = String(duration - 1);
    const current = Number(frameInput.value);
    const fallback = Number(project.timeline?.currentFrame) || 0;
    const frame = Number.isInteger(current) && current >= 0 && current < duration
      ? current
      : Math.min(duration - 1, fallback);
    frameInput.value = String(frame);
    sceneSelect.disabled = scenes.length === 0;
    frameInput.disabled = scenes.length === 0;
    exportButton.disabled = scenes.length === 0;
    if (scenes.length === 0) status.textContent = "Add a scene before exporting.";
  }

  exportButton.addEventListener("click", () => {
    const project = getProject();
    const frame = Number(frameInput.value);
    if (!Number.isInteger(frame) || frame < 0 || frame >= project.timeline.durationFrames) {
      status.dataset.state = "error";
      status.textContent = "Frame must be inside the project duration.";
      frameInput.focus();
      return;
    }
    try {
      const result = exportSvgFrame({
        project,
        sceneId: sceneSelect.value,
        frame,
      });
      status.dataset.state = "success";
      status.textContent = `EXPORTED ${result.filename} · ${result.frameContext.width} × ${result.frameContext.height} · FRAME ${result.frameContext.frame}`;
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message;
    }
  });

  render();
  return Object.freeze({ render });
}
