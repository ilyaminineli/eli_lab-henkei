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
