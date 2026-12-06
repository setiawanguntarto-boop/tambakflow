import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, WifiOff, AlertTriangle, X } from "lucide-react";
import {
  IndexedDbQueueStorage,
  OfflineQueueItem,
  replayOfflineQueue,
  sortByOccurredAt,
  submitOfflineItemToOdoo,
} from "@/lib/offlineQueue";

interface OfflineQueueBannerProps {
  onReplayed?: () => void;
}

export function OfflineQueueBanner({ onReplayed }: OfflineQueueBannerProps) {
  const storage = useMemo(() => new IndexedDbQueueStorage(), []);
  const [items, setItems] = useState<OfflineQueueItem[]>([]);
  const [replaying, setReplaying] = useState(false);

  const load = useCallback(async () => {
    const all = await storage.getAll();
    setItems(sortByOccurredAt(all));
  }, [storage]);

  const handleReplay = useCallback(async () => {
    setReplaying(true);
    try {
      const result = await replayOfflineQueue(storage, submitOfflineItemToOdoo);
      await load();
      if (result.posted.length > 0 && onReplayed) {
        onReplayed();
      }
    } finally {
      setReplaying(false);
    }
  }, [storage, load, onReplayed]);

  useEffect(() => {
    load();
    const onOnline = () => {
      handleReplay();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [load, handleReplay]);

  if (items.length === 0) return null;

  const pendingCount = items.filter((i) => i.status === "pending_not_posted").length;
  const rejectedCount = items.filter((i) => i.status === "rejected").length;

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50/90 p-3 text-xs text-slate-800 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-amber-900">
          <WifiOff className="h-4 w-4" />
          <span>
            Offline Input Queue — {pendingCount} Pending, not posted
            {rejectedCount > 0 ? ` · ${rejectedCount} Rejected by ledger` : ""}
          </span>
        </div>
        {pendingCount > 0 && (
          <button
            type="button"
            disabled={replaying}
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${replaying ? "animate-spin" : ""}`} />
            {replaying ? "Replaying..." : "Replay in order"}
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {items.map((item) => (
          <div
            key={item.client_uuid}
            className="flex items-start justify-between gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <span className="font-semibold">{item.payload.pond_code}</span>
                <span>{item.payload.date}</span>
                <span className="uppercase">{item.payload.log_type}</span>
                {item.status === "pending_not_posted" ? (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-sans text-amber-900 font-medium">
                    Pending, not posted
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 font-sans text-red-800 font-medium">
                    <AlertTriangle className="h-3 w-3" />
                    Rejected
                  </span>
                )}
              </div>
              {item.rejection_reason && (
                <div className="text-red-700 font-sans">
                  Server reason: {item.rejection_reason}
                </div>
              )}
            </div>
            {item.status === "rejected" && (
              <button
                type="button"
                aria-label="Dismiss rejected entry"
                onClick={async () => {
                  await storage.delete(item.client_uuid);
                  await load();
                }}
                className="text-slate-400 hover:text-slate-700 p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
