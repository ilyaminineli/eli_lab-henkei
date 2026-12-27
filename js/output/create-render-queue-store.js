const DATABASE_NAME = "henkei:render-queue:v1";
const DATABASE_VERSION = 1;

export function createRenderQueueStore({ indexedDB = globalThis.indexedDB } = {}) {
  let databasePromise = null;
  let closed = false;
  const jobs = new Map();
  const frames = new Map();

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
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Render queue storage could not open."));
      request.onblocked = () => reject(new Error("Render queue storage is blocked by another tab."));
    }).catch(() => null);
    return databasePromise;
  }
  async function transact(storeName, mode, operation) {
    const db = await openDatabase();
    if (!db) return null;
    return new Promise((resolve, reject) => {
      let request;
      const transaction = db.transaction(storeName, mode);
      try { request = operation(transaction.objectStore(storeName)); }
      catch (error) { reject(error); return; }
      transaction.oncomplete = () => resolve(
        request && "result" in request ? request.result : request,
      );
      transaction.onerror = () => reject(transaction.error ?? new Error("Render queue transaction failed."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Render queue transaction aborted."));
    });
  }

  return Object.freeze({
    supported: Boolean(indexedDB),
    async putJob(job) {
      if (!job || typeof job.id !== "string") throw new TypeError("Render job requires a stable ID.");
      jobs.set(job.id, structuredClone(job));
      try { await transact("jobs", "readwrite", (store) => store.put(job)); } catch { /* retain memory checkpoint */ }
      return job;
    },
    async getJob(id) {
      try {
        const result = await transact("jobs", "readonly", (store) => store.get(id));
        if (result) return result;
      } catch { /* memory fallback */ }
      return jobs.has(id) ? structuredClone(jobs.get(id)) : null;
    },
    async listJobs() {
      try {
        const result = await transact("jobs", "readonly", (store) => store.getAll());
        if (result) return result;
      } catch { /* memory fallback */ }
      return [...jobs.values()].map((job) => structuredClone(job));
    },
    async putFrame(jobId, frame, filename, blob) {
      if (typeof jobId !== "string" || !Number.isSafeInteger(frame) || !(blob instanceof Blob))
        throw new TypeError("Render frame checkpoint is invalid.");
      const record = { key: jobId + ":" + frame, jobId, frame, filename, blob };
      frames.set(record.key, record);
      try { await transact("frames", "readwrite", (store) => store.put(record)); } catch { /* retain memory checkpoint */ }
      return record;
    },
    async getFrames(jobId) {
      try {
        const result = await transact("frames", "readonly", (store) => store.index("jobId").getAll(jobId));
        if (result) return result.sort((a, b) => a.frame - b.frame);
      } catch { /* memory fallback */ }
      return [...frames.values()].filter((item) => item.jobId === jobId)
        .sort((a, b) => a.frame - b.frame);
    },
    async deleteJob(jobId) {
      jobs.delete(jobId);
      for (const [key, record] of frames)
        if (record.jobId === jobId) frames.delete(key);
      const db = await openDatabase();
      if (!db) return;
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(["jobs", "frames"], "readwrite");
        transaction.objectStore("jobs").delete(jobId);
        const cursor = transaction.objectStore("frames").index("jobId").openCursor(jobId);
        cursor.onsuccess = () => {
          if (cursor.result) { cursor.result.delete(); cursor.result.continue(); }
        };
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    },
    async close() {
      closed = true;
      const db = await databasePromise;
      db?.close();
      databasePromise = null;
    },
  });
}
