/**
 * IndexedDB persistence for drafts (offline-first).
 * Stores: drafts { id, timestamp, layout JSON, sides (fileUrls as data URLs) }
 */

import { openDB } from "idb";

const DB_NAME = "DocumentPrinter";
const STORE_NAME = "drafts";
let dbPromise: Promise<any> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      },
    });
  }
  return dbPromise;
}

export interface Draft {
  id?: number;
  name: string;
  timestamp: number;
  layout: string; // JSON string
}

export async function saveDraft(name: string, layout: any): Promise<number> {
  const db = await getDB();
  const draft: Omit<Draft, "id"> = { name, timestamp: Date.now(), layout: JSON.stringify(layout) };
  return db.add(STORE_NAME, draft);
}

export async function listDrafts(): Promise<Draft[]> {
  const db = await getDB();
  const drafts: Draft[] = (await db.getAll(STORE_NAME)) || [];
  return drafts.sort((a, b) => b.timestamp - a.timestamp);
}

export async function getDraft(id: number): Promise<Draft | undefined> {
  const db = await getDB();
  return db.get(STORE_NAME, id);
}

export async function deleteDraft(id: number): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, id);
}
