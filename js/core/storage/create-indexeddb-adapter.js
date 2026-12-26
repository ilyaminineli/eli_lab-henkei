const DATABASE = "eli-lab-henkei",
  VERSION = 1,
  STORE = "projects";
export function createIndexedDBAdapter(indexedDB = globalThis.indexedDB) {
  if (!indexedDB)
    throw new Error("IndexedDB is unavailable in this browser context.");
  let databasePromise;
  function openDatabase() {
    if (!databasePromise)
      databasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DATABASE, VERSION);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains(STORE))
            request.result.createObjectStore(STORE, { keyPath: "id" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () =>
          reject(
            request.error ?? new Error("Could not open project database."),
          );
        request.onblocked = () =>
          reject(new Error("Project database upgrade is blocked."));
      });
    return databasePromise;
  }
  function transact(mode, operation) {
    return openDatabase().then(
      (database) =>
        new Promise((resolve, reject) => {
          const transaction = database.transaction(STORE, mode),
            request = operation(transaction.objectStore(STORE));
          transaction.oncomplete = () => resolve(request?.result);
          transaction.onerror = () =>
            reject(
              transaction.error ?? new Error("Project transaction failed."),
            );
          transaction.onabort = () =>
            reject(
              transaction.error ?? new Error("Project transaction aborted."),
            );
        }),
    );
  }
  return Object.freeze({
    get: (key) => transact("readonly", (store) => store.get(key)),
    set: (_key, value) => transact("readwrite", (store) => store.put(value)),
    delete: (key) => transact("readwrite", (store) => store.delete(key)),
    list: () => transact("readonly", (store) => store.getAll()),
  });
}
