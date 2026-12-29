import { evaluateMediaTimelineAtFrame } from "../core/media/evaluate-media-timeline.js";

function drawContain(context, image, width, height) {
  const sourceWidth = image.width ?? image.naturalWidth;
  const sourceHeight = image.height ?? image.naturalHeight;
  if (!sourceWidth || !sourceHeight) return;
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  context.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}

/** Compose the canonical scene frame with the evaluated topmost timeline video clip. */
export function createProjectFrameComposer({
  exportScenePngFrame,
  mediaRuntime,
  createCanvas,
  createImageBitmap: decodeImageBitmap = globalThis.createImageBitmap,
  download = () => {},
  onDiagnostic = () => {},
} = {}) {
  if (
    typeof exportScenePngFrame !== "function" ||
    typeof mediaRuntime?.getClipVideoFrame !== "function" ||
    typeof createCanvas !== "function" ||
    typeof decodeImageBitmap !== "function"
  )
    throw new TypeError(
      "Project frame composer requires scene PNG, media runtime and canvas adapters.",
    );

  return async function renderProjectPngFrame({
    project,
    sceneId = project?.scenes?.[0]?.id,
    frame = 0,
    profile = null,
    scale = 1,
    background = null,
    deliver = true,
  }) {
    const width = profile?.width ?? project.settings.width;
    const height = profile?.height ?? project.settings.height;
    const renderProject = {
      ...project,
      settings: { ...project.settings, width, height },
    };
    const sceneFrame = await exportScenePngFrame({
      project: renderProject,
      sceneId,
      frame,
      scale,
      background: null,
      colorSpace: profile?.colorSpace ?? "srgb",
      deliver: false,
    });
    const canvas = createCanvas();
    canvas.width = sceneFrame.width;
    canvas.height = sceneFrame.height;
    const context = canvas.getContext("2d", {
      alpha: profile?.alpha !== false,
      colorSpace: profile?.colorSpace ?? "srgb",
    });
    if (!context)
      throw new Error(
        "A 2D canvas context is unavailable for project frame composition.",
      );
    const resolvedBackground =
      background ??
      profile?.backgroundColor ??
      (profile?.alpha === false ? "#000000" : "transparent");
    if (resolvedBackground && resolvedBackground !== "transparent") {
      context.fillStyle = resolvedBackground;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    const diagnostics = [];
    const evaluation = evaluateMediaTimelineAtFrame(project, frame);
    const topVideo = evaluation.activeVideoClip;
    if (topVideo) {
      try {
        const result = await mediaRuntime.getClipVideoFrame({
          asset: topVideo.asset,
          clip: topVideo.clip,
          projectFrame: frame,
          projectFrameRate: project.settings.fps,
        });
        if (result.status === "available")
          drawContain(context, result.resource, canvas.width, canvas.height);
        else {
          const message =
            "VIDEO SOURCE " +
            result.status.toUpperCase() +
            (result.frameNumber == null
              ? ""
              : " / FRAME " + result.frameNumber);
          diagnostics.push(message);
          onDiagnostic(message);
        }
      } catch (error) {
        const message = "VIDEO SOURCE ERROR / " + error.message;
        diagnostics.push(message);
        onDiagnostic(message);
      }
    }

    const sceneBitmap = await decodeImageBitmap(sceneFrame.blob);
    try {
      context.drawImage(sceneBitmap, 0, 0, canvas.width, canvas.height);
    } finally {
      sceneBitmap.close?.();
    }
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (value) =>
          value
            ? resolve(value)
            : reject(
                new Error("Browser could not encode the composed PNG frame."),
              ),
        "image/png",
      );
    });
    if (blob.type && blob.type !== "image/png")
      throw new Error("Project frame composer received a non-PNG output.");
    if (deliver) download(blob, sceneFrame.filename, "image/png");
    return Object.freeze({
      filename: sceneFrame.filename,
      blob,
      width: canvas.width,
      height: canvas.height,
      frameContext: sceneFrame.frameContext,
      diagnostics: Object.freeze(diagnostics),
    });
  };
}
