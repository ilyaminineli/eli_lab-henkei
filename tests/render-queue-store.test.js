import test from "node:test";
import assert from "node:assert/strict";
import { createRenderQueueStore } from "../js/output/create-render-queue-store.js";

test("render queue store provides session checkpoints when IndexedDB is unavailable", async () => {
  const store = createRenderQueueStore({ indexedDB: null });
  assert.equal(store.supported, false);
  await store.putJob({ id: "job-a", status: "paused" });
  await store.putFrame("job-a", 12, "frame-12.png", new Blob(["frame"]));
  assert.equal((await store.getJob("job-a")).status, "paused");
  const frames = await store.getFrames("job-a");
  assert.equal(frames.length, 1);
  assert.equal(frames[0].frame, 12);
  await store.deleteJob("job-a");
  assert.equal(await store.getJob("job-a"), null);
  assert.equal((await store.getFrames("job-a")).length, 0);
  await store.close();
});

test("render queue store persists job history in session and safely retains recoverable checkpoints during cleanup", async () => {
  let now = Date.parse("2026-12-01T00:00:00.000Z");
  const store = createRenderQueueStore({ indexedDB: null, now: () => now });
  for (const job of [
    { id: "done-old", status: "completed", updatedAt: "2026-10-01T00:00:00.000Z" },
    { id: "done-new", status: "completed", updatedAt: "2026-11-30T00:00:00.000Z" },
    { id: "paused", status: "paused", updatedAt: "2026-10-01T00:00:00.000Z" },
    { id: "interrupted-webm", type: "webm-video", status: "interrupted", recoverable: true, updatedAt: "2026-10-01T00:00:00.000Z" },
    { id: "rendering", status: "rendering", updatedAt: "2026-10-01T00:00:00.000Z" },
  ]) await store.putJob(job);
  const cleanup = await store.cleanup({ retentionMs: 7 * 24 * 60 * 60 * 1000, at: now });
  assert.deepEqual(cleanup.deleted.sort(), ["done-old"]);
  assert.ok(await store.getJob("paused"));
  assert.ok(await store.getJob("interrupted-webm"));
  assert.ok(await store.getJob("rendering"));
  assert.equal((await store.listJobs()).length, 4);
});

test("render queue store persists and recovers ordered WebM chunks", async () => {
  const store = createRenderQueueStore({ indexedDB: null });
  await store.putJob({ id: "webm-a", type: "webm-video", status: "recording" });
  await store.putRecordingChunk("webm-a", 1, new Blob(["two"]));
  await store.putRecordingChunk("webm-a", 0, new Blob(["one"]));
  const chunks = await store.getRecordingChunks("webm-a");
  assert.deepEqual(chunks.map((chunk) => chunk.index), [0, 1]);
  const recovered = await store.recoverInterruptedJobs();
  assert.equal(recovered[0].status, "interrupted");
  assert.equal(recovered[0].recoverable, true);
  await store.deleteJob("webm-a");
  assert.equal((await store.getRecordingChunks("webm-a")).length, 0);
});

test("render queue storage diagnostics report quota and persistence capability", async () => {
  const store = createRenderQueueStore({
    indexedDB: null,
    storage: {
      async estimate() { return { usage: 400, quota: 1000 }; },
      async persisted() { return true; },
      async persist() { return true; },
    },
  });
  const diagnostics = await store.getStorageDiagnostics();
  assert.equal(diagnostics.mode, "session-only");
  assert.equal(diagnostics.usageBytes, 400);
  assert.equal(diagnostics.availableBytes, 600);
  assert.equal(diagnostics.persistenceGranted, true);
  assert.equal(await store.requestPersistentStorage(), true);
});
