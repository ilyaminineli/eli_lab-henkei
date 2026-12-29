function classifyHandleError(error) {
  if (["NotAllowedError", "SecurityError"].includes(error?.name))
    return { status: "permission-denied", reason: "permission-denied" };
  if (["NotFoundError"].includes(error?.name))
    return { status: "missing", reason: "not-found" };
  return { status: "error", reason: "handle-error" };
}

/**
 * IndexedDB persistence for FileSystemFileHandle values. This database is an
 * application runtime store, never part of ELIHK serialization or project export.
 */
export function createBrowserFileHandleStore({
  indexedDB = globalThis.indexedDB,
  databaseName = "henkei-source-permissions",
  storeName = "file-handles",
} = {}) {
  const supported = Boolean(indexedDB && typeof indexedDB.open === "function");
  let databasePromise = null;
  let closed = false;

  function openDatabase() {
    if (!supported)
      throw new Error("Persistent browser file handles are unsupported.");
    if (closed) throw new Error("File handle store has been closed.");
    databasePromise ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName))
          db.createObjectStore(storeName);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(
          request.error ?? new Error("Could not open source handle database."),
        );
      request.onblocked = () =>
        reject(new Error("Source handle database upgrade is blocked."));
    });
    return databasePromise;
  }

  async function transact(mode, operation) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      let request;
      try {
        request = operation(store);
      } catch (error) {
        reject(error);
        return;
      }
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onerror = () =>
        reject(
          transaction.error ??
            request?.error ??
            new Error("Source handle transaction failed."),
        );
      transaction.onabort = () =>
        reject(
          transaction.error ??
            new Error("Source handle transaction was aborted."),
        );
      if (request)
        request.onerror = () =>
          reject(request.error ?? new Error("Source handle operation failed."));
    });
  }

  async function getHandle(sourceId) {
    if (!supported) return null;
    return (await transact("readonly", (store) => store.get(sourceId))) ?? null;
  }

  return Object.freeze({
    supported,
    async put(sourceId, handle) {
      if (typeof sourceId !== "string" || !sourceId.trim())
        throw new TypeError("Persistent source handle requires a source ID.");
      if (
        !handle ||
        typeof handle.getFile !== "function" ||
        handle.kind !== "file"
      )
        throw new TypeError(
          "Only FileSystemFileHandle values can be persisted.",
        );
      await transact("readwrite", (store) => store.put(handle, sourceId));
      return true;
    },
    get: getHandle,
    async delete(sourceId) {
      if (!supported) return false;
      await transact("readwrite", (store) => store.delete(sourceId));
      return true;
    },
    async listSourceIds() {
      if (!supported) return [];
      return (await transact("readonly", (store) => store.getAllKeys())) ?? [];
    },
    async resolve(sourceId, { requestPermission = false } = {}) {
      if (!supported)
        return Object.freeze({
          status: "unsupported",
          reason: "indexeddb-unavailable",
          file: null,
        });
      let handle;
      try {
        handle = await getHandle(sourceId);
      } catch (error) {
        return Object.freeze({
          status: "error",
          reason: "store-unavailable",
          message: error.message,
          file: null,
        });
      }
      if (!handle)
        return Object.freeze({
          status: "missing-handle",
          reason: "no-persisted-handle",
          file: null,
        });
      try {
        let permission =
          typeof handle.queryPermission === "function"
            ? await handle.queryPermission({ mode: "read" })
            : "granted";
        if (
          permission !== "granted" &&
          requestPermission &&
          typeof handle.requestPermission === "function"
        )
          permission = await handle.requestPermission({ mode: "read" });
        if (permission !== "granted")
          return Object.freeze({
            status:
              permission === "denied"
                ? "permission-denied"
                : "permission-required",
            reason:
              permission === "denied"
                ? "permission-denied"
                : "permission-prompt",
            file: null,
          });
        const file = await handle.getFile();
        return Object.freeze({
          status: "available",
          reason: "resolved",
          file,
          handle,
        });
      } catch (error) {
        const failure = classifyHandleError(error);
        return Object.freeze({
          ...failure,
          file: null,
          message: error?.message ?? "",
        });
      }
    },
    async close() {
      if (closed) return;
      closed = true;
      if (databasePromise) {
        try {
          (await databasePromise).close();
        } catch {
          /* unavailable database */
        }
      }
      databasePromise = null;
    },
  });
}
