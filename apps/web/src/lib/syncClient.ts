import { db } from './db';
import { apiFetch } from './api';

export interface SyncFlushResult {
  attempted: number;
  synced: number;
  conflicts: number;
  failed: number;
  message: string;
}

/**
 * Flushes pending IndexedDB outbox items to POST /api/v3/sync idempotently.
 * Never deletes local records until server confirms receipt.
 */
export async function flushSyncQueue(): Promise<SyncFlushResult> {
  if (!navigator.onLine) {
    return {
      attempted: 0,
      synced: 0,
      conflicts: 0,
      failed: 0,
      message: 'Offline — queued changes remain safely saved on this device.',
    };
  }

  const pending = await db.syncQueue.where('status').equals('waiting_to_send').toArray();
  if (pending.length === 0) {
    return { attempted: 0, synced: 0, conflicts: 0, failed: 0, message: 'All records are up to date.' };
  }

  const events = pending.map((item) => ({
    eventId: item.eventId ?? `evt_${item.id}`,
    entityType: item.kind,
    entityId: item.id,
    operation: 'create' as const,
    clientUpdatedAt: item.createdAt,
  }));

  const res = await apiFetch<{
    syncedAt: string;
    storageMode: string;
    results: Array<{ eventId: string; status: string; reason?: string }>;
  }>('/api/v3/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ events }),
  });

  if (!res.ok) {
    return {
      attempted: pending.length,
      synced: 0,
      conflicts: 0,
      failed: pending.length,
      message: `Sync server unavailable (${res.error}). Records stay queued safely on-device.`,
    };
  }

  let synced = 0;
  let conflicts = 0;
  for (const item of pending) {
    const eid = item.eventId ?? `evt_${item.id}`;
    const outcome = res.data.results.find((r) => r.eventId === eid);
    if (outcome?.status === 'accepted' || outcome?.status === 'duplicate_ignored') {
      await db.syncQueue.update(item.id, { status: 'sent', lastError: undefined });
      synced++;
    } else if (outcome?.status === 'conflict') {
      await db.syncQueue.update(item.id, { status: 'conflict', lastError: outcome.reason });
      conflicts++;
    }
  }

  return {
    attempted: pending.length,
    synced,
    conflicts,
    failed: pending.length - synced - conflicts,
    message: `Synced ${synced}/${pending.length} event(s)${conflicts ? `, ${conflicts} conflict(s) need review` : ''}.`,
  };
}
