from __future__ import annotations

import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 4174
BASE_URL = f"http://127.0.0.1:{PORT}/"


def wait_for_server(process: subprocess.Popen) -> None:
    for _ in range(60):
        if process.poll() is not None:
            raise RuntimeError("Static server exited before becoming ready.")
        try:
            urllib.request.urlopen(BASE_URL, timeout=1).close()
            return
        except Exception:
            time.sleep(0.25)
    raise TimeoutError("Static server did not become ready.")


def main() -> None:
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server(server)
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            page = browser.new_page(viewport={"width": 1365, "height": 900})
            errors: list[str] = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(BASE_URL, wait_until="networkidle")
            page.locator("#output-render-history").wait_for(state="attached")

            # Exercise a real IndexedDB transaction over all three queue stores.
            rollback = page.evaluate(
                """async () => {
                  const { createRenderQueueStore } =
                    await import("./js/output/create-render-queue-store.js");
                  const databaseName = "henkei:render-queue:v1";
                  const store = createRenderQueueStore({
                    indexedDB: window.indexedDB,
                    storage: null,
                  });
                  const jobId = "browser-rollback-atomicity";
                  await store.putJob({
                    id: jobId,
                    type: "webm-video",
                    status: "interrupted",
                    recoverable: true,
                    profileSnapshot: { name: "ROLLBACK FIXTURE" },
                    createdAt: "2026-12-29T00:00:00.000Z",
                    updatedAt: "2026-12-29T00:00:00.000Z",
                  });
                  await store.putFrame(jobId, 2, "rollback-2.png", new Blob(["frame-two"]));
                  await store.putFrame(jobId, 7, "rollback-7.png", new Blob(["frame-seven"]));
                  await store.putRecordingChunk(jobId, 0, new Blob(["chunk-zero"]));
                  await store.putRecordingChunk(jobId, 1, new Blob(["chunk-one"]));

                  let armed = true;
                  let abortTriggered = false;
                  const debug = {
                    transactionCalls: [],
                    intercepted: false,
                    objectStores: [],
                    cursorOpens: 0,
                    successHandlers: 0,
                    cursorSuccesses: 0,
                  };
                  function wrapDatabase(database) {
                    return new Proxy(database, {
                      get(target, property) {
                        if (property === "transaction") {
                          return (...args) => {
                            const transaction = Reflect.apply(target.transaction, target, args);
                            const names = Array.isArray(args[0]) ? args[0] : [args[0]];
                            debug.transactionCalls.push({ mode: args[1], names: Array.from(names, String) });
                            const shouldIntercept =
                              armed &&
                              args[1] === "readwrite" &&
                              ["jobs", "frames", "recordingChunks"].every(name => names.includes(name));
                            if (!shouldIntercept) return transaction;
                            debug.intercepted = true;
                            return new Proxy(transaction, {
                              get(tx, key) {
                                if (key === "objectStore") {
                                  return name => {
                                    debug.objectStores.push(name);
                                    const objectStore = tx.objectStore(name);
                                    if (name !== "recordingChunks") return objectStore;
                                    return new Proxy(objectStore, {
                                      get(source, sourceKey) {
                                        if (sourceKey === "index") {
                                          return indexName => {
                                            const index = source.index(indexName);
                                            if (indexName !== "jobId") return index;
                                            return new Proxy(index, {
                                              get(indexSource, indexKey) {
                                                if (indexKey === "openCursor") {
                                                  return (...cursorArgs) => {
                                                    debug.cursorOpens += 1;
                                                    const request = indexSource.openCursor(...cursorArgs);
                                                    return new Proxy(request, {
                                                      get(req, reqKey) {
                                                        const value = Reflect.get(req, reqKey, req);
                                                        return typeof value === "function"
                                                          ? value.bind(req) : value;
                                                      },
                                                      set(req, reqKey, value) {
                                                        if (reqKey !== "onsuccess")
                                                          return Reflect.set(req, reqKey, value, req);
                                                        debug.successHandlers += 1;
                                                        return Reflect.set(req, reqKey, function(event) {
                                                          debug.cursorSuccesses += 1;
                                                          value.call(req, event);
                                                          if (event.target.result && armed) {
                                                            armed = false;
                                                            abortTriggered = true;
                                                            tx.abort();
                                                          }
                                                        }, req);
                                                      },
                                                    });
                                                  };
                                                }
                                                const value = Reflect.get(indexSource, indexKey, indexSource);
                                                return typeof value === "function"
                                                  ? value.bind(indexSource) : value;
                                              },
                                            });
                                          };
                                        }
                                        const value = Reflect.get(source, sourceKey, source);
                                        return typeof value === "function"
                                          ? value.bind(source) : value;
                                      },
                                    });
                                  };
                                }
                                const value = Reflect.get(tx, key, tx);
                                return typeof value === "function" ? value.bind(tx) : value;
                              },
                              set(tx, key, value) {
                                return Reflect.set(tx, key, value, tx);
                              },
                            });
                          };
                        }
                        const value = Reflect.get(target, property, target);
                        return typeof value === "function" ? value.bind(target) : value;
                      },
                      set(target, property, value) {
                        return Reflect.set(target, property, value, target);
                      },
                    });
                  }
                  function wrapOpenRequest(request) {
                    return new Proxy(request, {
                      get(target, property) {
                        if (property === "result" && target.result)
                          return wrapDatabase(target.result);
                        const value = Reflect.get(target, property, target);
                        return typeof value === "function" ? value.bind(target) : value;
                      },
                      set(target, property, value) {
                        return Reflect.set(target, property, value, target);
                      },
                    });
                  }
                  const faultInjectingIndexedDB = {
                    open(...args) {
                      return wrapOpenRequest(window.indexedDB.open(...args));
                    },
                  };
                  const faultStore = createRenderQueueStore({
                    indexedDB: faultInjectingIndexedDB,
                    storage: null,
                  });
                  let rejection = null;
                  try {
                    await faultStore.deleteJob(jobId);
                  } catch (error) {
                    rejection = { name: error.name, message: error.message };
                  }
                  if (!abortTriggered || !rejection)
                    throw new Error("The injected native IndexedDB transaction did not abort: " + JSON.stringify({ debug, abortTriggered, rejection }));

                  const verify = createRenderQueueStore({
                    indexedDB: window.indexedDB,
                    storage: null,
                  });
                  const job = await verify.getJob(jobId);
                  const frames = await verify.getFrames(jobId);
                  const chunks = await verify.getRecordingChunks(jobId);
                  const result = {
                    abortTriggered,
                    rejection,
                    jobRetained: Boolean(job),
                    frameNumbers: frames.map(item => item.frame),
                    framePayloads: await Promise.all(frames.map(item => item.blob.text())),
                    chunkIndexes: chunks.map(item => item.index),
                    chunkPayloads: await Promise.all(chunks.map(item => item.blob.text())),
                  };
                  if (!result.jobRetained ||
                      result.frameNumbers.join(",") !== "2,7" ||
                      result.chunkIndexes.join(",") !== "0,1" ||
                      result.framePayloads.join(",") !== "frame-two,frame-seven" ||
                      result.chunkPayloads.join(",") !== "chunk-zero,chunk-one")
                    throw new Error("IndexedDB rollback did not restore all three stores: " + JSON.stringify(result));
                  await store.close();
                  await faultStore.close();
                  await verify.close();
                  return result;
                }"""
            )

            # Seed records in the application's real queue database. The app's
            # OUTPUT workspace must see them on refresh and delete through its UI.
            page.evaluate(
                """async () => {
                  const { createRenderQueueStore } =
                    await import("./js/output/create-render-queue-store.js");
                  const store = createRenderQueueStore({
                    indexedDB: window.indexedDB,
                    storage: null,
                    now: () => Date.parse("2026-12-29T00:00:00.000Z"),
                  });
                  await store.putJob({
                    id: "browser-ui-delete-job",
                    type: "webm-video",
                    status: "interrupted",
                    recoverable: true,
                    profileSnapshot: { name: "UI DELETE TRANSACTION" },
                    createdAt: "2026-12-28T00:00:00.000Z",
                    updatedAt: "2026-12-28T00:00:00.000Z",
                  });
                  await store.putFrame("browser-ui-delete-job", 3, "ui-delete.png", new Blob(["delete-frame"]));
                  await store.putRecordingChunk("browser-ui-delete-job", 0, new Blob(["delete-chunk"]));
                  await store.putJob({
                    id: "browser-ui-cleanup-expired",
                    type: "png-sequence",
                    status: "completed",
                    recoverable: false,
                    profileSnapshot: { name: "UI CLEANUP EXPIRED" },
                    createdAt: "2020-01-01T00:00:00.000Z",
                    updatedAt: "2020-01-01T00:00:00.000Z",
                  });
                  await store.putFrame("browser-ui-cleanup-expired", 0, "expired.png", new Blob(["expired-frame"]));
                  await store.putJob({
                    id: "browser-ui-cleanup-preserved",
                    type: "webm-video",
                    status: "interrupted",
                    recoverable: true,
                    profileSnapshot: { name: "UI CLEANUP RECOVERABLE WEBM" },
                    createdAt: "2020-01-01T00:00:00.000Z",
                    updatedAt: "2020-01-01T00:00:00.000Z",
                  });
                  await store.putRecordingChunk("browser-ui-cleanup-preserved", 0, new Blob(["recoverable-chunk"]));
                  await store.close();
                }"""
            )

            # The application owns its own queue-store instance. Reload after
            # seeding so its startup read sees the persisted test records.
            page.reload(wait_until="networkidle")
            page.locator("#output-render-history").wait_for(state="attached")
            page.locator('[data-workspace="output"]').click()
            delete_row = page.locator(".output-history-item").filter(
                has_text="UI DELETE TRANSACTION"
            )
            delete_row.wait_for()
            delete_row.locator("button", has_text="DELETE").click()
            page.wait_for_function(
                "() => ![...document.querySelectorAll('.output-history-item')].some(row => row.textContent.includes('UI DELETE TRANSACTION'))"
            )

            # CLEAN TERMINAL HISTORY is the user-facing retention operation.
            # It should delete expired PNG payloads but retain interrupted WebM.
            expired_row = page.locator(".output-history-item").filter(
                has_text="UI CLEANUP EXPIRED"
            )
            preserved_row = page.locator(".output-history-item").filter(
                has_text="UI CLEANUP RECOVERABLE WEBM"
            )
            expired_row.wait_for()
            preserved_row.wait_for()
            page.locator("#output-render-cleanup").click()
            page.wait_for_function(
                "() => ![...document.querySelectorAll('.output-history-item')].some(row => row.textContent.includes('UI CLEANUP EXPIRED'))"
            )
            assert preserved_row.count() == 1
            assert "CLEANUP REMOVED 1 TERMINAL JOBS" in page.locator("#output-render-status").inner_text()

            stored = page.evaluate(
                """async () => {
                  const { createRenderQueueStore } =
                    await import("./js/output/create-render-queue-store.js");
                  const store = createRenderQueueStore({
                    indexedDB: window.indexedDB,
                    storage: null,
                  });
                  const deleted = {
                    job: await store.getJob("browser-ui-delete-job"),
                    frames: await store.getFrames("browser-ui-delete-job"),
                    chunks: await store.getRecordingChunks("browser-ui-delete-job"),
                  };
                  const expired = {
                    job: await store.getJob("browser-ui-cleanup-expired"),
                    frames: await store.getFrames("browser-ui-cleanup-expired"),
                  };
                  const preserved = {
                    job: await store.getJob("browser-ui-cleanup-preserved"),
                    chunks: await store.getRecordingChunks("browser-ui-cleanup-preserved"),
                  };
                  const result = {
                    deleteJobRemovedEveryStore: !deleted.job && deleted.frames.length === 0 && deleted.chunks.length === 0,
                    cleanupRemovedExpiredTerminal: !expired.job && expired.frames.length === 0,
                    cleanupPreservedRecoverableWebM: Boolean(preserved.job) &&
                      preserved.job.status === "interrupted" && preserved.chunks.length === 1 &&
                      await preserved.chunks[0].blob.text() === "recoverable-chunk",
                  };
                  await store.close();
                  if (!result.deleteJobRemovedEveryStore ||
                      !result.cleanupRemovedExpiredTerminal ||
                      !result.cleanupPreservedRecoverableWebM)
                    throw new Error("OUTPUT history persistence check failed: " + JSON.stringify(result));
                  return result;
                }"""
            )
            assert not errors, "Browser errors: " + "; ".join(errors)
            browser.close()
            print({
                "indexedDBRollback": rollback,
                "outputUi": stored,
            })
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait(timeout=5)


if __name__ == "__main__":
    main()
