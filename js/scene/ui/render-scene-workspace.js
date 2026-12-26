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
  scenePlateRenderer,
}) {
  const scene = getActiveScene(project);
  if (!scene) return;
  renderScene(svg, scene, selectedLayerId, project.assets, {
    frame: Math.max(0, Math.floor(Number(project.timeline?.currentFrame) || 0)),
    fps: Math.max(1, Number(project.settings?.fps) || 30),
    renderScenePlate: scenePlateRenderer,
  });
  const frameCount = Math.max(
    1,
    Math.floor(Number(project.timeline?.durationFrames) || 1),
  );
  const fps = Math.max(1, Number(project.settings?.fps) || 30);
  const pad = (value) => String(value).padStart(4, "0");
  const rangeCount = document.querySelector("#frame-range-count");
  const rangeStart = document.querySelector("#frame-range-start");
  const rangeEnd = document.querySelector("#frame-range-end");
  const rangeFps = document.querySelector("#frame-range-fps");
  if (rangeCount)
    rangeCount.textContent = `${pad(1)}—${pad(frameCount)} / ${frameCount} FRAMES`;
  if (rangeStart) rangeStart.textContent = `START ${pad(1)}`;
  if (rangeEnd) rangeEnd.textContent = `END ${pad(frameCount)}`;
  if (rangeFps) rangeFps.textContent = `${fps} FPS`;
  renderLayerList({ list, empty, scene, selectedLayerId, onSelect });
  renderLayerInspector(inspector, findLayer(scene, selectedLayerId));
}
