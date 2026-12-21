export type SyncOperation = 'create' | 'update' | 'delete';
export type SyncState = 'waiting_to_send' | 'syncing' | 'sent' | 'conflict' | 'failed';

export interface SyncEventEnvelope<T = unknown> {
  eventId: string;
  deviceId: string;
  entityType: string;
  entityId: string;
  operation: SyncOperation;
  payload: T;
  clientUpdatedAt: string;
  attempts: number;
  state: SyncState;
  lastError?: string;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  resolutionRequired: boolean;
  reason?: string;
}

/**
 * Detects concurrent edits without silently overwriting financial or farm records.
 */
export function detectSyncConflict(params: {
  entityType: string;
  localUpdatedAt: string;
  serverUpdatedAt: string | null;
  baseUpdatedAt?: string | null;
}): ConflictCheckResult {
  if (!params.serverUpdatedAt) {
    return { hasConflict: false, resolutionRequired: false };
  }
  const serverMs = new Date(params.serverUpdatedAt).getTime();
  const localMs = new Date(params.localUpdatedAt).getTime();
  const baseMs = params.baseUpdatedAt ? new Date(params.baseUpdatedAt).getTime() : null;

  const isFinancial = params.entityType === 'ledger' || params.entityType === 'sales';
  if (baseMs !== null && serverMs > baseMs && localMs > baseMs) {
    return {
      hasConflict: true,
      resolutionRequired: true,
      reason: `Both this device and server modified ${params.entityType} after last sync.`,
    };
  }
  if (isFinancial && serverMs !== localMs && baseMs === null) {
    return {
      hasConflict: true,
      resolutionRequired: true,
      reason: `Financial record (${params.entityType}) differs from server; manual confirmation required.`,
    };
  }
  return { hasConflict: false, resolutionRequired: false };
}

export function nextRetryDelayMs(attempts: number): number {
  const capped = Math.min(Math.max(1, attempts), 6);
  return 1000 * Math.pow(2, capped); // 2s, 4s, 8s, 16s, 32s, 64s
}
