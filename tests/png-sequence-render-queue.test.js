import test from "node:test";
import assert from "node:assert/strict";
import { createPngSequenceRenderQueue } from "../js/output/create-png-sequence-render-queue.js";

function memoryStore() {
  const jobs = new Map(),
    frames = new Map();
  return {
    async putJob(job) {
      jobs.set(job.id, structuredClone(job));
    },
    async getJob(id) {
      return jobs.has(id) ? structuredClone(jobs.get(id)) : null;
    },
    async listJobs() {
      return [...jobs.values()].map((job) => structuredClone(job));
    },
    async putFrame(jobId, frame, filename, blob) {
      frames.set(jobId + ":" + frame, { jobId, frame, filename, blob });
    },
    async getFrames(jobId) {
      return [...frames.values()]
        .filter((item) => item.jobId === jobId)
        .sort((a, b) => a.frame - b.frame);
    },
    async deleteJob(id) {
      jobs.delete(id);
      for (const key of frames.keys())
        if (key.startsWith(id + ":")) frames.delete(key);
    },
  };
}
function fixtures() {
  return {
    project: { id: "project-a", updatedAt: "revision-a", name: "HENKEI" },
    profile: {
      id: "profile-a",
      name: "Sequence",
      format: "png-sequence",
      fps: 24,
      width: 640,
      height: 360,
      colorSpace: "srgb",
      alpha: true,
      frameRange: { startFrame: 10, endFrameExclusive: 13 },
    },
  };
}

test("PNG sequence queue renders, checkpoints and archives every frame", async () => {
  const { project, profile } = fixtures();
  const store = memoryStore(),
    rendered = [],
    downloads = [];
  let archiveFiles = [];
  const queue = createPngSequenceRenderQueue({
    store,
    async renderFrame({ frame }) {
      rendered.push(frame);
      return {
        filename: "f" + frame + ".png",
        blob: new Blob(["frame" + frame]),
      };
    },
    async createArchive(files) {
      archiveFiles = files;
      return new Blob(
        files.map((file) => file.filename),
        { type: "application/zip" },
      );
    },
    download: (blob, filename) => downloads.push({ blob, filename }),
    yieldControl: async () => {},
  });
  const result = await queue.renderPngSequence({
    project,
    profile,
    sceneId: "scene",
  });
  assert.equal(result.status, "completed");
  assert.deepEqual(rendered, [10, 11, 12]);
  assert.equal(downloads.length, 1);
  const manifestFile = archiveFiles.find(
    (file) => file.filename === "render-manifest.json",
  );
  assert.ok(manifestFile);
  const manifest = JSON.parse(await manifestFile.blob.text());
  assert.equal(manifest.project.id, project.id);
  assert.equal(manifest.scene.id, "scene");
  assert.deepEqual(manifest.frameRange, {
    startFrame: 10,
    endFrameExclusive: 13,
  });
  assert.equal(manifest.resolution.width, profile.width);
  assert.deepEqual(
    manifest.frames.map((frame) => frame.frame),
    [10, 11, 12],
  );
  const job = await queue.getJob(result.jobId);
  assert.equal(job.status, "completed");
  assert.equal(job.completedFrames, 3);
});

test("PNG sequence queue resumes from persisted frame checkpoints", async () => {
  const { project, profile } = fixtures();
  const store = memoryStore(),
    rendered = [];
  const queue = createPngSequenceRenderQueue({
    store,
    async renderFrame({ frame }) {
      rendered.push(frame);
      return {
        filename: "f" + frame + ".png",
        blob: new Blob(["frame" + frame]),
      };
    },
    async createArchive(files) {
      return new Blob(files.map((file) => file.filename));
    },
    download() {},
    yieldControl: async () => {},
  });
  const controller = new AbortController();
  const first = await queue.renderPngSequence({
    project,
    profile,
    sceneId: "scene",
    signal: controller.signal,
    onProgress(progress) {
      if (progress.completed === 1) controller.abort();
    },
  });
  assert.equal(first.status, "paused");
  const resumed = await queue.resumePngSequence({
    project,
    profile,
    sceneId: "scene",
    jobId: first.jobId,
  });
  assert.equal(resumed.status, "completed");
  assert.deepEqual(rendered, [10, 11, 12]);
});

test("PNG sequence resume rejects a changed project or profile", async () => {
  const { project, profile } = fixtures();
  const queue = createPngSequenceRenderQueue({
    store: memoryStore(),
    async renderFrame({ frame }) {
      return { filename: "f" + frame + ".png", blob: new Blob(["f"]) };
    },
    async createArchive(files) {
      return new Blob(files.map((file) => file.blob));
    },
    download() {},
    yieldControl: async () => {},
  });
  const controller = new AbortController();
  const paused = await queue.renderPngSequence({
    project,
    profile,
    sceneId: "scene",
    signal: controller.signal,
    onProgress: ({ completed }) => {
      if (completed === 1) controller.abort();
    },
  });
  await assert.rejects(
    queue.resumePngSequence({
      project: { ...project, name: "Changed project" },
      profile,
      sceneId: "scene",
      jobId: paused.jobId,
    }),
    /does not match/,
  );
});
