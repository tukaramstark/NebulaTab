const DB_NAME = "nebulatab-wallpapers";
const DB_VERSION = 1;
const STORE = "images";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Local image storage is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Could not open local image storage."));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = run(transaction.objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Local image storage request failed."));
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => {
      db.close();
      reject(new Error("Local image storage transaction failed."));
    };
  });
}

export async function saveWallpaperImage(id: string, dataUrl: string): Promise<void> {
  await withStore("readwrite", (store) => store.put(dataUrl, id) as IDBRequest<IDBValidKey>);
}

export async function getWallpaperImage(id: string): Promise<string | null> {
  try {
    const result = await withStore<string | undefined>("readonly", (store) => store.get(id));
    return result ?? null;
  } catch {
    return null;
  }
}

export async function deleteWallpaperImage(id: string): Promise<void> {
  try {
    await withStore("readwrite", (store) => store.delete(id) as IDBRequest<undefined>);
  } catch {
    /* deletion is best-effort */
  }
}

export async function listWallpaperIds(): Promise<string[]> {
  try {
    const keys = await withStore<IDBValidKey[]>("readonly", (store) => store.getAllKeys());
    return keys.map(String);
  } catch {
    return [];
  }
}
