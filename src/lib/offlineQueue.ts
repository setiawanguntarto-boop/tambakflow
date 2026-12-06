/**
 * WP-D3: Offline input queue (PRD §5.4).
 *
 * Rules:
 * - Persisted in IndexedDB (`aqua_offline_queue` / `pending_logs`) in the browser.
 * - Queued entries are strictly shown as "Pending, not posted" — NEVER optimistic ledger UI.
 * - Replayed strictly in ascending `occurred_at` order using stable `client_uuid`.
 * - Server rejections (e.g. locked accounting period) are retained with the exact server `reason`.
 */

export type OfflineEntryStatus = "pending_not_posted" | "rejected" | "posted";

export interface OfflineLogPayload {
  pond_code: string;
  date: string;
  log_type: "feeding" | "sampling" | "mortality" | "prep";
  feed_kg?: number;
  mortality_pcs?: number;
  abw_gr?: number;
  do_mg_l?: number;
  ph?: number;
  anco_pct?: number;
  note?: string;
}

export interface OfflineQueueItem {
  client_uuid: string;
  occurred_at: string; // ISO-8601 UTC timestamp for deterministic replay ordering
  payload: OfflineLogPayload;
  status: OfflineEntryStatus;
  rejection_reason?: string;
  server_log_name?: string;
}

export interface OfflineSubmitResult {
  status: "posted" | "duplicate" | "rejected";
  log_id?: number;
  log_name?: string;
  reason?: string;
}

export interface QueueStorage {
  getAll(): Promise<OfflineQueueItem[]>;
  put(item: OfflineQueueItem): Promise<void>;
  delete(client_uuid: string): Promise<void>;
}

const DB_NAME = "aqua_offline_queue";
const STORE_NAME = "pending_logs";
const DB_VERSION = 1;

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "client_uuid" });
        store.createIndex("occurred_at", "occurred_at", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class IndexedDbQueueStorage implements QueueStorage {
  async getAll(): Promise<OfflineQueueItem[]> {
    if (typeof indexedDB === "undefined") return [];
    const db = await openQueueDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as OfflineQueueItem[]) || []);
      req.onerror = () => reject(req.error);
    });
  }

  async put(item: OfflineQueueItem): Promise<void> {
    if (typeof indexedDB === "undefined") return;
    const db = await openQueueDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async delete(client_uuid: string): Promise<void> {
    if (typeof indexedDB === "undefined") return;
    const db = await openQueueDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(client_uuid);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export function sortByOccurredAt(items: OfflineQueueItem[]): OfflineQueueItem[] {
  return [...items].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
}

export async function enqueueOfflineLog(
  storage: QueueStorage,
  payload: OfflineLogPayload,
  opts?: { client_uuid?: string; occurred_at?: string },
): Promise<OfflineQueueItem> {
  const item: OfflineQueueItem = {
    client_uuid: opts?.client_uuid || crypto.randomUUID(),
    occurred_at: opts?.occurred_at || new Date().toISOString(),
    payload,
    status: "pending_not_posted",
  };
  await storage.put(item);
  return item;
}

export async function replayOfflineQueue(
  storage: QueueStorage,
  submitFn: (item: OfflineQueueItem) => Promise<OfflineSubmitResult>,
): Promise<{ posted: OfflineQueueItem[]; rejected: OfflineQueueItem[]; remaining: OfflineQueueItem[] }> {
  const all = sortByOccurredAt(await storage.getAll());
  const pending = all.filter((item) => item.status === "pending_not_posted");

  const posted: OfflineQueueItem[] = [];
  const rejected: OfflineQueueItem[] = [];
  const remaining: OfflineQueueItem[] = [];

  for (const item of pending) {
    try {
      const res = await submitFn(item);
      if (res.status === "posted" || res.status === "duplicate") {
        const doneItem: OfflineQueueItem = {
          ...item,
          status: "posted",
          server_log_name: res.log_name,
        };
        await storage.delete(item.client_uuid);
        posted.push(doneItem);
      } else {
        const rejItem: OfflineQueueItem = {
          ...item,
          status: "rejected",
          rejection_reason: res.reason || "Rejected by server",
        };
        await storage.put(rejItem);
        rejected.push(rejItem);
      }
    } catch {
      // Network unreachable: keep strictly as "Pending, not posted"
      remaining.push(item);
    }
  }

  return { posted, rejected, remaining };
}

export async function submitOfflineItemToOdoo(item: OfflineQueueItem): Promise<OfflineSubmitResult> {
  const res = await fetch("/api/v1/aqua/logs/submit", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_uuid: item.client_uuid,
      occurred_at: item.occurred_at,
      ...item.payload,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 200 && (data.status === "posted" || data.status === "duplicate")) {
    return {
      status: data.status,
      log_id: data.log_id,
      log_name: data.log_name,
    };
  }
  if (res.status === 422 || data.status === "rejected") {
    return {
      status: "rejected",
      reason: data.reason || data.message || `Server rejected entry (HTTP ${res.status})`,
    };
  }
  throw new Error(data.message || `Network or server error (HTTP ${res.status})`);
}
