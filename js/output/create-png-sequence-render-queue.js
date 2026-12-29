import { createId } from "../shared/id/create-id.js";
import { formatOutputFilename } from "./output-filename.js";

function sequenceFilename(project, profile, sceneId) {
  const scene = project.scenes?.find((item) => item.id === sceneId);
  return formatOutputFilename(
    profile.outputNameTemplate,
    { project, profile, scene, sceneId },
    "zip",
  );
}
function projectFingerprint(project) {
  const serialized = JSON.stringify(project);
  let hash = 14695981039346656037n;
  for (let index = 0; index < serialized.length; index += 1) {
    hash ^= BigInt(serialized.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 1099511628211n);
  }
  return serialized.length + "-" + hash.toString(16);
}
function compatibleJob(job, project, profile, sceneId, scale, fingerprint) {
  return (
    job.projectId === project.id &&
    job.projectUpdatedAt === project.updatedAt &&
    job.projectFingerprint === fingerprint &&
    job.sceneId === sceneId &&
    job.scale === scale &&
    job.profileSnapshot?.id === profile.id &&
    job.profileSnapshot?.format === profile.format &&
    job.profileSnapshot?.fps === profile.fps &&
    job.profileSnapshot?.width === profile.width &&
    job.profileSnapshot?.height === profile.height &&
    job.profileSnapshot?.colorSpace === profile.colorSpace &&
    job.profileSnapshot?.alpha === profile.alpha &&
    job.profileSnapshot?.frameRange?.startFrame ===
      profile.frameRange.startFrame &&
    job.profileSnapshot?.frameRange?.endFrameExclusive ===
      profile.frameRange.endFrameExclusive
  );
}

export function createPngSequenceRenderQueue({
  renderFrame,
  createArchive,
  download,
  store,
  yieldControl = () => new Promise((resolve) => setTimeout(resolve, 0)),
} = {}) {
  if (
    typeof renderFrame !== "function" ||
    typeof createArchive !== "function" ||
    typeof download !== "function" ||
    !store
  )
    throw new TypeError(
      "PNG sequence queue requires frame, archive, download and checkpoint adapters.",
    );

  async function renderPngSequence({
    project,
    profile,
    sceneId = project?.scenes?.[0]?.id,
    scale = 1,
    signal = null,
    onProgress = () => {},
    jobId = null,
  }) {
    if (!project || profile?.format !== "png-sequence" || !profile.frameRange)
      throw new TypeError(
        "PNG sequence rendering requires a project and PNG sequence profile.",
      );
    if (!Number.isFinite(scale) || scale < 0.25 || scale > 4)
      throw new RangeError("PNG sequence scale must be between 0.25 and 4.");
    const range = profile.frameRange;
    const total = range.endFrameExclusive - range.startFrame;
    if (!Number.isSafeInteger(total) || total < 1)
      throw new RangeError("PNG sequence frame range is invalid.");

    const fingerprint = projectFingerprint(project);
    let job = jobId ? await store.getJob(jobId) : null;
    if (jobId && !job) throw new Error("Render checkpoint does not exist.");
    if (
      job &&
      !compatibleJob(job, project, profile, sceneId, scale, fingerprint)
    )
      throw new Error(
        "Render checkpoint does not match this project, profile, scene or scale.",
      );
    if (!job) {
      job = {
        id: createId("render-job"),
        type: "png-sequence",
        status: "rendering",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        projectId: project.id,
        projectUpdatedAt: project.updatedAt,
        projectFingerprint: fingerprint,
        sceneId,
        scale,
        profileSnapshot: structuredClone(profile),
        totalFrames: total,
        completedFrames: 0,
        lastFrame: null,
        filename: null,
        error: null,
      };
      await store.putJob(job);
    }

    const existing = await store.getFrames(job.id);
    const completed = new Set(existing.map((item) => item.frame));
    let completedCount = completed.size;
    try {
      for (
        let frame = range.startFrame;
        frame < range.endFrameExclusive;
        frame += 1
      ) {
        if (signal?.aborted) {
          job = {
            ...job,
            status: "paused",
            updatedAt: new Date().toISOString(),
            completedFrames: completedCount,
          };
          await store.putJob(job);
          onProgress({
            status: "paused",
            jobId: job.id,
            completed: completedCount,
            total,
            frame,
          });
          return Object.freeze({
            status: "paused",
            jobId: job.id,
            completed: completedCount,
            total,
          });
        }
        if (completed.has(frame)) continue;
        const rendered = await renderFrame({
          project,
          sceneId,
          frame,
          profile,
          scale,
          deliver: false,
        });
        if (!rendered?.blob)
          throw new TypeError(
            "Frame renderer returned no PNG blob for frame " + frame + ".",
          );
        const filename =
          rendered.filename ??
          "frame-" + String(frame).padStart(6, "0") + ".png";
        await store.putFrame(job.id, frame, filename, rendered.blob);
        completed.add(frame);
        completedCount += 1;
        job = {
          ...job,
          status: "rendering",
          updatedAt: new Date().toISOString(),
          completedFrames: completedCount,
          lastFrame: frame,
          error: null,
        };
        await store.putJob(job);
        onProgress({
          status: "rendering",
          jobId: job.id,
          completed: completedCount,
          total,
          frame,
        });
        await yieldControl();
      }
      const frameFiles = await store.getFrames(job.id);
      if (frameFiles.length !== total)
        throw new Error(
          "Render checkpoints are incomplete; expected " +
            total +
            " frames, found " +
            frameFiles.length +
            ".",
        );
      const manifest = {
        manifestVersion: 1,
        format: "henkei-render-manifest",
        generatedAt: new Date().toISOString(),
        project: {
          id: project.id,
          name: project.name ?? "",
          updatedAt: project.updatedAt ?? null,
        },
        scene: {
          id: sceneId ?? null,
          name: project.scenes?.find((item) => item.id === sceneId)?.name ?? "",
        },
        frameRange: {
          startFrame: range.startFrame,
          endFrameExclusive: range.endFrameExclusive,
        },
        resolution: { width: profile.width, height: profile.height, scale },
        frameRate: {
          fps: profile.fps,
          numerator: Math.round(profile.fps * 1000),
          denominator: 1000,
        },
        colorSpace: profile.colorSpace ?? "srgb",
        alpha: profile.alpha !== false,
        backgroundColor:
          profile.backgroundColor ??
          (profile.alpha === false ? "#000000" : "transparent"),
        profile: structuredClone(profile),
        frames: frameFiles.map((item) => ({
          frame: item.frame,
          filename: item.filename,
        })),
      };
      const archiveFiles = frameFiles
        .map((item) => ({
          filename: item.filename,
          blob: item.blob,
        }))
        .concat({
          filename: "render-manifest.json",
          blob: new Blob([JSON.stringify(manifest, null, 2)], {
            type: "application/json;charset=utf-8",
          }),
        });
      const archive = await createArchive(archiveFiles);
      const filename = sequenceFilename(project, profile, sceneId);
      download(archive, filename, "application/zip");
      job = {
        ...job,
        status: "completed",
        updatedAt: new Date().toISOString(),
        completedFrames: total,
        filename,
        error: null,
      };
      await store.putJob(job);
      onProgress({
        status: "completed",
        jobId: job.id,
        completed: total,
        total,
        filename,
      });
      return Object.freeze({
        status: "completed",
        jobId: job.id,
        completed: total,
        total,
        filename,
        blob: archive,
      });
    } catch (error) {
      job = {
        ...job,
        status: "failed",
        updatedAt: new Date().toISOString(),
        completedFrames: completedCount,
        error: error.message,
      };
      await store.putJob(job);
      onProgress({
        status: "failed",
        jobId: job.id,
        completed: completedCount,
        total,
        error: error.message,
      });
      throw error;
    }
  }

  return Object.freeze({
    renderPngSequence,
    resumePngSequence(options) {
      if (!options?.jobId)
        throw new TypeError("Resuming a render requires jobId.");
      return renderPngSequence(options);
    },
    getJob: (jobId) => store.getJob(jobId),
    listJobs: () => store.listJobs(),
    deleteJob: (jobId) => store.deleteJob(jobId),
  });
}
