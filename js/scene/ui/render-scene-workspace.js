import { renderProjectFrame } from "../render/render-project-frame.js";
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
  compositionRenderer,
  editingSmartObjectId = null,
  onSmartObjectAction = () => {},
}) {
  document.documentElement.dataset.sceneWorkspaceSourceId = editingSmartObjectId ?? "none";
  let rendered;
  try {
    rendered = renderProjectFrame({
      svg,
      project,
      selectedLayerId,
      renderOptions: {
        renderScenePlate: scenePlateRenderer,
        renderComposition: compositionRenderer,
      },
    });
    document.documentElement.dataset.sceneWorkspaceFrameStatus = "rendered";
    document.documentElement.dataset.sceneWorkspaceFrameError = "";
  } catch (error) {
    document.documentElement.dataset.sceneWorkspaceFrameStatus = "error";
    document.documentElement.dataset.sceneWorkspaceFrameError = String(error?.stack ?? error);
    throw error;
  }
  const { scene, frameContext } = rendered;
  const frameCount = frameContext.durationFrames;
  const fps = frameContext.fps;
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
  const instanceCount = (project.scenes ?? []).reduce(
    (count, item) => count + (item.layers ?? []).filter(
      (layer) => layer.smartObjectId === editingSmartObjectId ||
        layer.smartObjectId === findLayer(scene, selectedLayerId)?.smartObjectId,
    ).length,
    0,
  );
  renderLayerInspector(
    inspector,
    findLayer(scene, selectedLayerId),
    project,
    editingSmartObjectId,
    instanceCount,
    onSmartObjectAction,
  );
}
