import Dexie, { type Table } from 'dexie';
import type {
  BighaStateKey,
  DailyWeatherPoint,
  LandUnit,
  SoilSampleInput,
  SoilTypeKey,
  WaterNeed,
} from '@mitti-mitra/agri-core';

export interface ProfileRecord {
  id: 'current';
  language: string;
  mode: 'guest' | 'otp';
  phoneMasked?: string;
  consentAcceptedAt: string;
  onboardingComplete: boolean;
}

export interface FarmRecord {
  id: string;
  name: string;
  state: string;
  district: string;
  village: string;
  latitude: number | null;
  longitude: number | null;
  updatedAt: string;
}

export interface FieldRecord {
  id: string;
  farmId: string;
  name: string;
  areaValue: number;
  areaUnit: LandUnit;
  bighaState?: BighaStateKey;
  areaAcres: number;
  soilType: SoilTypeKey;
  waterAvailability: WaterNeed;
  currentCropId?: string;
  sowingDate?: string;
  updatedAt: string;
}

export interface SoilReportRecord {
  id: string;
  fieldId: string;
  sourceKind: 'manual' | 'upload_confirmed' | 'estimate';
  createdAt: string;
  fileName?: string;
  sample: SoilSampleInput;
  estimateSummary?: string;
}

export interface WeatherCacheRecord {
  id: string; // lat,lon rounded
  fetchedAt: string;
  source: string;
  current?: {
    tempC: number;
    humidityPct: number;
    windKmh: number;
    precipMm: number;
  };
  daily: DailyWeatherPoint[];
}

export interface TaskRecord {
  id: string;
  fieldId?: string;
  title: string;
  dueDate: string;
  category: string;
  done: boolean;
  note?: string;
  source: string;
}

export interface LedgerRecord {
  id: string;
  fieldId?: string;
  type: 'expense' | 'income';
  category: string;
  amountInr: number;
  acres?: number | null;
  note: string;
  occurredOn: string;
}

export interface ChatMessageRecord {
  id: string;
  role: 'user' | 'baburao';
  text: string;
  createdAt: string;
  demo?: boolean;
  citations?: Array<{ id: string; title: string; sourceName: string; sourceUrl: string }>;
}

export interface SyncQueueRecord {
  id: string;
  kind: 'soil_upload' | 'baburao_chat';
  payload: unknown;
  createdAt: string;
  status: 'waiting_to_send' | 'sent' | 'failed';
}

class MittiMitraDB extends Dexie {
  profile!: Table<ProfileRecord, 'current'>;
  farms!: Table<FarmRecord, string>;
  fields!: Table<FieldRecord, string>;
  soilReports!: Table<SoilReportRecord, string>;
  weatherCache!: Table<WeatherCacheRecord, string>;
  tasks!: Table<TaskRecord, string>;
  ledger!: Table<LedgerRecord, string>;
  chats!: Table<ChatMessageRecord, string>;
  syncQueue!: Table<SyncQueueRecord, string>;

  constructor() {
    super('mitti_mitra_v2');
    this.version(1).stores({
      profile: 'id',
      farms: 'id',
      fields: 'id, farmId',
      soilReports: 'id, fieldId, createdAt',
      weatherCache: 'id',
      tasks: 'id, dueDate, done',
      ledger: 'id, occurredOn, type',
      chats: 'id, createdAt',
      syncQueue: 'id, status, createdAt',
    });
  }
}

export const db = new MittiMitraDB();

export async function exportAllData() {
  return {
    exportedAt: new Date().toISOString(),
    app: 'Mitti Mitra v2',
    profile: await db.profile.toArray(),
    farms: await db.farms.toArray(),
    fields: await db.fields.toArray(),
    soilReports: await db.soilReports.toArray(),
    tasks: await db.tasks.toArray(),
    ledger: await db.ledger.toArray(),
    chats: await db.chats.toArray(),
  };
}

export async function eraseAllLocalData() {
  await db.transaction(
    'rw',
    [db.profile, db.farms, db.fields, db.soilReports, db.weatherCache, db.tasks, db.ledger, db.chats, db.syncQueue],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.farms.clear(),
        db.fields.clear(),
        db.soilReports.clear(),
        db.weatherCache.clear(),
        db.tasks.clear(),
        db.ledger.clear(),
        db.chats.clear(),
        db.syncQueue.clear(),
      ]);
    }
  );
}
