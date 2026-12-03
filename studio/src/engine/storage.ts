export interface StoredEffect {
  id: string;
  name: string;
  cameraTarget: string;
  sourceType: 'lut' | 'native';
  sourceFile: string;
  createdAt: string;
  license: string;
  input?: string;
  grade?: string;
  warnings: string[];
  definition: string;
  monochrome: boolean;
  blob: ArrayBuffer;
  sourceBytes?: ArrayBuffer;
  preview: ArrayBuffer;
  icon: ArrayBuffer;
  tone?: ArrayBuffer;
  firmwareVersion?: string;
}

const DB_NAME = 'gr-studio-local-library';
const STORE_NAME = 'effects';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local library.'));
  });
}

async function transact<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const request = action(transaction.objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Local library operation failed.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Local library transaction aborted.'));
    });
  } finally { db.close(); }
}

export const listStoredEffects = () => transact<StoredEffect[]>('readonly', (store) => store.getAll());
export const saveStoredEffect = (effect: StoredEffect) => transact<IDBValidKey>('readwrite', (store) => store.put(effect));
export const deleteStoredEffect = (id: string) => transact<undefined>('readwrite', (store) => store.delete(id));

export function downloadSource(effect: StoredEffect): void {
  if (!effect.sourceBytes) return;
  const blob = new Blob([effect.sourceBytes], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = effect.sourceFile;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadEffect(effect: StoredEffect): void {
  const blob = new Blob([effect.blob], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${effect.id}.GRF`;
  anchor.click();
  URL.revokeObjectURL(url);
}
