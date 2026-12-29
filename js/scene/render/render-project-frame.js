import { evaluateProjectFrame } from "../../core/timeline/evaluate-project-frame.js";
import { renderScene } from "./render-scene.js";
import { createRenderContext } from "../../render/core/create-render-context.js";
import { applyAnimationToScene } from "../../core/timeline/apply-animation-to-scene.js";

/**
 * Canonical project-to-frame rendering entry point.
 *
 * SCENE preview and OUTPUT renderers must call this same function with an
 * explicit frame. Output backends may rasterize/encode the resulting SVG, but
 * must not reimplement project evaluation or layer composition.
 */
export function renderProjectFrame({
  svg,
  project,
  sceneId = project?.scenes?.[0]?.id,
  frame = project?.timeline?.currentFrame ?? 0,
  selectedLayerId = null,
  renderOptions = {},
}) {
  if (!svg || typeof svg.replaceChildren !== "function") {
    throw new TypeError("A target SVG surface is required");
  }
  const frameContext = evaluateProjectFrame(project, { frame, sceneId });
  const scene = project.scenes.find((item) => item.id === frameContext.sceneId);
  const evaluatedScene = applyAnimationToScene(
    scene,
    frameContext.animatedLayers,
  );
  const renderContext = createRenderContext(frameContext, {
    backend: renderOptions.backend ?? "svg",
    seed: renderOptions.seed ?? 0,
    palette: renderOptions.paletteRoles ?? {},
    outputScale: renderOptions.outputScale ?? 1,
    sourceId: renderOptions.sourceId ?? null,
  });
  renderScene(svg, evaluatedScene, selectedLayerId, project.assets ?? [], {
    ...renderOptions,
    project,
    frameContext,
    renderContext,
    frame: frameContext.frame,
    fps: frameContext.fps,
  });
  return Object.freeze({ scene, evaluatedScene, frameContext, renderContext });
}
