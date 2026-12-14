import { emptyDatabase } from '../domain/types';
import type { Database } from '../domain/types';

/**
 * Persistence: IndexedDB (primary) with localStorage fallback.
 * The whole database is one JSON document, which keeps backups trivial and
 * makes the data small enough for a local-first app.
 */
const DB_NAME = 'tahlilyar';
const STORE = 'kv';
const KEY = 'database';
const LS_KEY = 'tahlilyar.database.v1';

let idbPromise: Promise<IDBDatabase | null> | null = null;

function openIdb(): Promise<IDBDatabase | null> {
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, 1);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
  return idbPromise;
}

function migrate(raw: unknown): Database {
  const base = emptyDatabase();
  if (!raw || typeof raw !== 'object') return base;
  const input = raw as Partial<Database>;
  return {
    ...base,
    ...input,
    settings: { ...base.settings, ...(input.settings ?? {}) },
    instruments: input.instruments ?? [],
    transactions: input.transactions ?? [],
    prices: input.prices ?? [],
    strategies: input.strategies?.length ? input.strategies : base.strategies,
    journal: input.journal ?? [],
    reminders: input.reminders ?? [],
    calendarMarks: input.calendarMarks ?? [],
    version: base.version,
  };
}

export async function loadDatabase(): Promise<Database> {
  const idb = await openIdb();
  if (idb) {
    const fromIdb = await new Promise<unknown>((resolve) => {
      const tx = idb.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => resolve(null);
    });
    if (fromIdb) {
      try {
        // Older builds stored the JSON text; both forms are accepted.
        return migrate(typeof fromIdb === 'string' ? JSON.parse(fromIdb) : fromIdb);
      } catch {
        /* broken record: fall through to the localStorage copy */
      }
    }
  }
  try {
    const text = localStorage.getItem(LS_KEY);
    if (text) return migrate(JSON.parse(text));
  } catch {
    /* corrupted local copy: start clean */
  }
  return migrate(null);
}

export async function saveDatabase(db: Database): Promise<void> {
  const text = JSON.stringify(db);
  const idb = await openIdb();
  if (idb) {
    await new Promise<void>((resolve) => {
      try {
        const tx = idb.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(text, KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  try {
    localStorage.setItem(LS_KEY, text);
  } catch {
    /* quota or private mode: IndexedDB is still written */
  }
}

export function downloadText(filename: string, text: string, mime = 'application/json'): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function backupFilename(todayIso: string): string {
  return `tahlilyar-backup-${todayIso}.json`;
}

export function parseBackup(text: string): Database {
  return migrate(JSON.parse(text));
}
