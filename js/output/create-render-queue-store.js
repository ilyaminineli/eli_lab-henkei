const DATABASE_NAME = "henkei:render-queue:v1";
const DATABASE_VERSION = 2;
const TERMINAL_STATUSES = new Set([
  "completed",
  "recovered",
  "failed",
  "cancelled",
]);
const DAY = 24 * 60 * 60 * 1000;

export function createRenderQueueStore({
  indexedDB = globalThis.indexedDB,
  storage = globalThis.navigator?.storage,
  now = () => Date.now(),
} = {}) {
  let databasePromise = null;
  let closed = false;
  let lastError = null;
  const jobs = new Map();
  const frames = new Map();
  const recordingChunks = new Map();

  function rememberError(error) {
    lastError = {
      name: error?.name ?? "Error",
      message: error?.message ?? String(error),
      at: new Date(now()).toISOString(),
    };
  }
  function rememberSuccess() {
    lastError = null;
  }
  function newer(left, right) {
    return String(left?.updatedAt ?? left?.createdAt ?? "") >=
      String(right?.updatedAt ?? right?.createdAt ?? "")
      ? left
      : right;
  }
  function mergeByKey(persisted, memory, key) {
    const records = new Map();
    for (const item of persisted ?? []) records.set(item[key], item);
    for (const item of memory ?? []) {
      const previous = records.get(item[key]);
      records.set(item[key], previous ? newer(item, previous) : item);
    }
    return [...records.values()];
  }

  function openDatabase() {
    if (!indexedDB || closed) return Promise.resolve(null);
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("jobs"))
          db.createObjectStore("jobs", { keyPath: "id" });
        if (!db.objectStoreNames.contains("frames")) {
          const frameStore = db.createObjectStore("frames", { keyPath: "key" });
          frameStore.createIndex("jobId", "jobId", { unique: false });
        }
        if (!db.objectStoreNames.contains("recordingChunks")) {
          const chunkStore = db.createObjectStore("recordingChunks", {
            keyPath: "key",
          });
          chunkStore.createIndex("jobId", "jobId", { unique: false });
        }
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
      request.onerror = () =>
        reject(
          request.error ?? new Error("Render queue storage could not open."),
        );
      request.onblocked = () =>
        reject(new Error("Render queue storage is blocked by another tab."));
    }).catch((error) => {
      rememberError(error);
      return null;
    });
    return databasePromise;
  }

  async function transact(storeName, mode, operation) {
    const db = await openDatabase();
    if (!db) return null;
    return new Promise((resolve, reject) => {
      let request;
      let value;
      const transaction = db.transaction(storeName, mode);
      try {
        value = operation(transaction.objectStore(storeName));
        request = value;
      } catch (error) {
        reject(error);
        return;
      }
      transaction.oncomplete = () => {
        rememberSuccess();
        resolve(request && "result" in request ? request.result : request);
      };
      transaction.onerror = () =>
        reject(
          transaction.error ?? new Error("Render queue transaction failed."),
        );
      transaction.onabort = () =>
        reject(
          transaction.error ?? new Error("Render queue transaction aborted."),
        );
    });
  }

  async function listJobs() {
    let persisted = [];
    try {
      persisted =
        (await transact("jobs", "readonly", (store) => store.getAll())) ?? [];
    } catch (error) {
      rememberError(error);
    }
    for (const job of persisted) {
      const previous = jobs.get(job.id);
      jobs.set(
        job.id,
        previous ? structuredClone(newer(job, previous)) : structuredClone(job),
      );
    }
    return mergeByKey(persisted, [...jobs.values()], "id")
      .map((job) => structuredClone(job))
      .sort((a, b) =>
        String(b.updatedAt ?? b.createdAt ?? "").localeCompare(
          String(a.updatedAt ?? a.createdAt ?? ""),
        ),
      );
  }

  async function getJob(id) {
    let persisted = null;
    try {
      persisted = await transact("jobs", "readonly", (store) => store.get(id));
    } catch (error) {
      rememberError(error);
    }
    const memory = jobs.get(id);
    const result =
      persisted && memory ? newer(memory, persisted) : (memory ?? persisted);
    return result ? structuredClone(result) : null;
  }

  async function getFrames(jobId) {
    let persisted = [];
    try {
      const result = await transact("frames", "readonly", (store) =>
        store.index("jobId").getAll(jobId),
      );
      persisted = result ?? [];
    } catch (error) {
      rememberError(error);
    }
    const memory = [...frames.values()].filter((item) => item.jobId === jobId);
    return mergeByKey(persisted, memory, "key").sort(
      (a, b) => a.frame - b.frame,
    );
  }

  async function getRecordingChunks(jobId) {
    let persisted = [];
    try {
      const result = await transact("recordingChunks", "readonly", (store) =>
        store.index("jobId").getAll(jobId),
      );
      persisted = result ?? [];
    } catch (error) {
      rememberError(error);
    }
    const memory = [...recordingChunks.values()].filter(
      (item) => item.jobId === jobId,
    );
    return mergeByKey(persisted, memory, "key").sort(
      (a, b) => a.index - b.index,
    );
  }

  function deleteRecordsByJobId(transaction, storeName, jobId) {
    const cursor = transaction
      .objectStore(storeName)
      .index("jobId")
      .openCursor(jobId);
    cursor.onsuccess = () => {
      if (cursor.result) {
        cursor.result.delete();
        cursor.result.continue();
      }
    };
  }

  async function deleteRecordingChunks(jobId) {
    const db = await openDatabase();
    if (db) {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction("recordingChunks", "readwrite");
        deleteRecordsByJobId(transaction, "recordingChunks", jobId);
        transaction.oncomplete = () => {
          rememberSuccess();
          resolve();
        };
        transaction.onerror = () =>
          reject(
            transaction.error ?? new Error("Recording chunk cleanup failed."),
          );
        transaction.onabort = () =>
          reject(
            transaction.error ?? new Error("Recording chunk cleanup aborted."),
          );
      }).catch((error) => {
        rememberError(error);
        throw error;
      });
    }
    for (const [key, record] of recordingChunks)
      if (record.jobId === jobId) recordingChunks.delete(key);
  }

  async function deleteJob(jobId) {
    const db = await openDatabase();
    if (db) {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(
          ["jobs", "frames", "recordingChunks"],
          "readwrite",
        );
        transaction.objectStore("jobs").delete(jobId);
        deleteRecordsByJobId(transaction, "frames", jobId);
        deleteRecordsByJobId(transaction, "recordingChunks", jobId);
        transaction.oncomplete = () => {
          rememberSuccess();
          resolve();
        };
        transaction.onerror = () =>
          reject(transaction.error ?? new Error("Render job deletion failed."));
        transaction.onabort = () =>
          reject(
            transaction.error ?? new Error("Render job deletion aborted."),
          );
      }).catch((error) => {
        rememberError(error);
        throw error;
      });
    }
    jobs.delete(jobId);
    for (const [key, record] of frames)
      if (record.jobId === jobId) frames.delete(key);
    for (const [key, record] of recordingChunks)
      if (record.jobId === jobId) recordingChunks.delete(key);
  }

  return Object.freeze({
    supported: Boolean(indexedDB),
    async putJob(job) {
      if (!job || typeof job.id !== "string")
        throw new TypeError("Render job requires a stable ID.");
      jobs.set(job.id, structuredClone(job));
      try {
        await transact("jobs", "readwrite", (store) => store.put(job));
      } catch (error) {
        rememberError(error);
      }
      return structuredClone(job);
    },
    getJob,
    listJobs,
    async putFrame(jobId, frame, filename, blob) {
      if (
        typeof jobId !== "string" ||
        !Number.isSafeInteger(frame) ||
        !(blob instanceof Blob)
      )
        throw new TypeError("Render frame checkpoint is invalid.");
      const record = {
        key: jobId + ":" + frame,
        jobId,
        frame,
        filename,
        blob,
        updatedAt: new Date(now()).toISOString(),
      };
      frames.set(record.key, record);
      try {
        await transact("frames", "readwrite", (store) => store.put(record));
      } catch (error) {
        rememberError(error);
      }
      return record;
    },
    getFrames,
    async putRecordingChunk(jobId, index, blob) {
      if (
        typeof jobId !== "string" ||
        !Number.isSafeInteger(index) ||
        index < 0 ||
        !(blob instanceof Blob)
      )
        throw new TypeError("WebM recording chunk is invalid.");
      const record = {
        key: jobId + ":" + index,
        jobId,
        index,
        blob,
        updatedAt: new Date(now()).toISOString(),
      };
      recordingChunks.set(record.key, record);
      try {
        await transact("recordingChunks", "readwrite", (store) =>
          store.put(record),
        );
      } catch (error) {
        rememberError(error);
      }
      return record;
    },
    getRecordingChunks,
    deleteRecordingChunks,
    deleteJob,
    async recoverInterruptedJobs() {
      const recovered = [];
      for (const job of await listJobs()) {
        if (!["rendering", "recording"].includes(job.status)) continue;
        const chunks =
          job.type === "webm-video" ? await getRecordingChunks(job.id) : [];
        const next = {
          ...job,
          status: "interrupted",
          interruptedAt: new Date(now()).toISOString(),
          recoverable: job.type === "webm-video" ? chunks.length > 0 : false,
          updatedAt: new Date(now()).toISOString(),
        };
        await this.putJob(next);
        recovered.push(next);
      }
      return recovered;
    },
    async cleanup({
      retentionMs = 30 * DAY,
      maxCompletedJobs = 30,
      maxFailedJobs = 20,
      at = now(),
    } = {}) {
      const history = await listJobs();
      const eligible = history.filter(
        (job) =>
          TERMINAL_STATUSES.has(job.status) &&
          !job.recoverable &&
          !(
            job.type === "webm-video" &&
            ["interrupted", "recording"].includes(job.status)
          ),
      );
      const completed = eligible.filter((job) =>
        ["completed", "recovered"].includes(job.status),
      );
      const failed = eligible.filter((job) =>
        ["failed", "cancelled"].includes(job.status),
      );
      const remove = new Set();
      for (const job of eligible) {
        const stamp = Date.parse(job.updatedAt ?? job.createdAt ?? "");
        if (Number.isFinite(stamp) && at - stamp > retentionMs)
          remove.add(job.id);
      }
      for (const [items, maximum] of [
        [completed, maxCompletedJobs],
        [failed, maxFailedJobs],
      ]) {
        const remaining = items
          .filter((job) => !remove.has(job.id))
          .sort((a, b) =>
            String(b.updatedAt ?? b.createdAt ?? "").localeCompare(
              String(a.updatedAt ?? a.createdAt ?? ""),
            ),
          );
        for (const job of remaining.slice(Math.max(0, maximum)))
          remove.add(job.id);
      }
      for (const id of remove) await deleteJob(id);
      return Object.freeze({
        deleted: [...remove],
        retained: history.length - remove.size,
      });
    },
    async getStorageDiagnostics() {
      let estimate = null,
        persisted = null,
        databaseOpen = false;
      try {
        databaseOpen = Boolean(await openDatabase());
      } catch {
        /* diagnostics are best effort */
      }
      try {
        if (typeof storage?.estimate === "function")
          estimate = await storage.estimate();
      } catch (error) {
        rememberError(error);
      }
      try {
        if (typeof storage?.persisted === "function")
          persisted = await storage.persisted();
      } catch (error) {
        rememberError(error);
      }
      const usage = Number.isFinite(estimate?.usage) ? estimate.usage : null;
      const quota = Number.isFinite(estimate?.quota) ? estimate.quota : null;
      return Object.freeze({
        indexedDBAvailable: Boolean(indexedDB),
        indexedDBOpen: databaseOpen,
        persistenceGranted: persisted,
        persistentStorageRequestAvailable:
          typeof storage?.persist === "function",
        usageBytes: usage,
        quotaBytes: quota,
        availableBytes:
          usage == null || quota == null ? null : Math.max(0, quota - usage),
        usageRatio: usage == null || !quota ? null : usage / quota,
        mode: databaseOpen ? "indexeddb-with-session-fallback" : "session-only",
        lastError: lastError ? structuredClone(lastError) : null,
      });
    },
    async requestPersistentStorage() {
      if (typeof storage?.persist !== "function") return false;
      try {
        const granted = await storage.persist();
        rememberSuccess();
        return Boolean(granted);
      } catch (error) {
        rememberError(error);
        return false;
      }
    },
    async close() {
      closed = true;
      const db = await databasePromise;
      db?.close();
      databasePromise = null;
    },
  });
}
