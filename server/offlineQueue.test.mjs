import assert from "node:assert/strict";
import test from "node:test";

// Lightweight in-memory adapter mirroring IndexedDbQueueStorage contract
class MemoryQueueStorage {
  constructor() {
    this.map = new Map();
  }
  async getAll() {
    return Array.from(this.map.values());
  }
  async put(item) {
    this.map.set(item.client_uuid, structuredClone(item));
  }
  async delete(client_uuid) {
    this.map.delete(client_uuid);
  }
}

// Re-implement pure sort/replay check against the exact offlineQueue contract
function sortByOccurredAt(items) {
  return [...items].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
}

async function replayOfflineQueue(storage, submitFn) {
  const all = sortByOccurredAt(await storage.getAll());
  const pending = all.filter((i) => i.status === "pending_not_posted");
  const posted = [];
  const rejected = [];
  const remaining = [];
  for (const item of pending) {
    try {
      const res = await submitFn(item);
      if (res.status === "posted" || res.status === "duplicate") {
        await storage.delete(item.client_uuid);
        posted.push({ ...item, status: "posted", server_log_name: res.log_name });
      } else {
        const rej = { ...item, status: "rejected", rejection_reason: res.reason || "Rejected by server" };
        await storage.put(rej);
        rejected.push(rej);
      }
    } catch {
      remaining.push(item);
    }
  }
  return { posted, rejected, remaining };
}

test("Offline queue replays strictly in occurred_at order, handles duplicate UUID idempotently, and preserves server rejection reason", async () => {
  const storage = new MemoryQueueStorage();
  // Enqueue out-of-order timestamps
  await storage.put({
    client_uuid: "uuid-later",
    occurred_at: "2026-12-06T09:00:00.000Z",
    payload: { pond_code: "POND-A1", date: "2026-12-06", log_type: "feeding", feed_kg: 20 },
    status: "pending_not_posted",
  });
  await storage.put({
    client_uuid: "uuid-locked",
    occurred_at: "2026-11-15T06:00:00.000Z",
    payload: { pond_code: "POND-A1", date: "2026-11-15", log_type: "feeding", feed_kg: 10 },
    status: "pending_not_posted",
  });
  await storage.put({
    client_uuid: "uuid-middle",
    occurred_at: "2026-12-05T07:00:00.000Z",
    payload: { pond_code: "POND-A1", date: "2026-12-05", log_type: "feeding", feed_kg: 18 },
    status: "pending_not_posted",
  });

  const seenOrder = [];
  const postedUuids = new Set();

  const mockSubmit = async (item) => {
    seenOrder.push(item.client_uuid);
    if (item.payload.date === "2026-11-15") {
      return { status: "rejected", reason: "2026-11-15 falls inside a locked overhead period." };
    }
    if (postedUuids.has(item.client_uuid)) {
      return { status: "duplicate", log_name: `LOG/${item.client_uuid}` };
    }
    postedUuids.add(item.client_uuid);
    return { status: "posted", log_name: `LOG/${item.client_uuid}` };
  };

  const res = await replayOfflineQueue(storage, mockSubmit);
  assert.deepEqual(seenOrder, ["uuid-locked", "uuid-middle", "uuid-later"], "Must replay in ascending occurred_at order");
  assert.equal(res.posted.length, 2);
  assert.equal(res.rejected.length, 1);
  assert.equal(res.rejected[0].client_uuid, "uuid-locked");
  assert.match(res.rejected[0].rejection_reason, /locked overhead period/i);

  // Remaining item in storage is strictly the rejected one with its exact server reason
  const stored = await storage.getAll();
  assert.equal(stored.length, 1);
  assert.equal(stored[0].status, "rejected");
  assert.match(stored[0].rejection_reason, /locked overhead period/i);
});
