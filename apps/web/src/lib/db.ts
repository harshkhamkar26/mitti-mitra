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
  demoModeActive?: boolean;
}

export interface FarmRecord {
  id: string;
  name: string;
  state: string;
  district: string;
  village: string;
  latitude: number | null;
  longitude: number | null;
  ownershipStatus?: string;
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
  irrigationSource?: string;
  currentCropId?: string;
  variety?: string;
  sowingDate?: string;
  geoJsonPolygon?: string; // Optional GeoJSON Polygon string
  latitude?: number | null;
  longitude?: number | null;
  isDemo?: boolean;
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
  isDemo?: boolean;
}

export interface WeatherCacheRecord {
  id: string;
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
  cropId?: string;
  type: 'expense' | 'income';
  category: string;
  amountInr: number;
  acres?: number | null;
  quantityQtl?: number | null;
  isEstimated?: boolean;
  paymentStatus?: 'paid' | 'pending';
  note: string;
  occurredOn: string;
  isDemo?: boolean;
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
  eventId?: string;
  kind: 'soil_upload' | 'baburao_chat' | 'ledger_entry' | 'farm_update' | 'task_update';
  payload: unknown;
  createdAt: string;
  attempts?: number;
  status: 'waiting_to_send' | 'sent' | 'conflict' | 'failed';
  lastError?: string;
}

export interface FarmActivityRecord {
  id: string;
  fieldId?: string;
  activityType: 'sowing' | 'irrigation' | 'fertilizer' | 'spray' | 'harvest' | 'observation' | 'incident' | 'note';
  title: string;
  details: string;
  occurredOn: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface BuyerOfferRecord {
  id: string;
  commodity: string;
  buyerLabel: string;
  offeredPricePerQtl: number;
  quantityQtl: number;
  transportCostInr: number;
  handlingCostInr: number;
  offeredOn: string;
  isDemo?: boolean;
}

export interface ProduceLotRecord {
  id: string;
  lotCode: string;
  farmId: string;
  fieldId?: string;
  regionLabel: string;
  cropName: string;
  variety: string;
  sowingDate: string;
  harvestDate: string;
  quantityQtl: number;
  events: Array<{ date: string; stage: string; description: string }>;
  createdAt: string;
  isDemo?: boolean;
}

export interface IncidentRecord {
  id: string;
  fieldId?: string;
  incidentType: 'flood' | 'drought' | 'hailstorm' | 'pest_outbreak' | 'other';
  occurredOn: string;
  description: string;
  photoNames: string[];
  weatherContext?: string;
  followUpStatus: 'draft' | 'reported' | 'resolved';
  createdAt: string;
}

export interface InventoryItemRecord {
  id: string;
  itemType: 'seed' | 'fertilizer' | 'bio_input' | 'other';
  name: string;
  quantity: number;
  unit: string;
  updatedAt: string;
}

export interface DocumentVaultRecord {
  id: string;
  docType: 'soil_report' | 'bill' | 'insurance' | 'land_record' | 'other';
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  addedOn: string;
}

export interface FpoMemberRecord {
  id: string;
  orgName: string;
  memberAlias: string;
  cropName: string;
  expectedHarvestQtl: number;
  inputNeedKg: number;
  consentShared: boolean;
  joinedOn: string;
}

export interface SchemeAppRecord {
  id: string;
  schemeId: string;
  status: 'not_started' | 'preparing_docs' | 'submitted' | 'verified';
  checkedDocs: string[];
  updatedAt: string;
}

export interface AuditEventRecord {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  createdAt: string;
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
  activities!: Table<FarmActivityRecord, string>;
  buyerOffers!: Table<BuyerOfferRecord, string>;
  produceLots!: Table<ProduceLotRecord, string>;
  incidents!: Table<IncidentRecord, string>;
  inventory!: Table<InventoryItemRecord, string>;
  documents!: Table<DocumentVaultRecord, string>;
  fpoMembers!: Table<FpoMemberRecord, string>;
  schemeApps!: Table<SchemeAppRecord, string>;
  auditEvents!: Table<AuditEventRecord, string>;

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
    this.version(2).stores({
      profile: 'id',
      farms: 'id',
      fields: 'id, farmId',
      soilReports: 'id, fieldId, createdAt',
      weatherCache: 'id',
      tasks: 'id, dueDate, done',
      ledger: 'id, occurredOn, type',
      chats: 'id, createdAt',
      syncQueue: 'id, status, createdAt',
      activities: 'id, fieldId, occurredOn',
      buyerOffers: 'id, commodity, offeredOn',
      produceLots: 'id, lotCode, createdAt',
      incidents: 'id, occurredOn, followUpStatus',
      inventory: 'id, itemType',
      documents: 'id, docType, addedOn',
      fpoMembers: 'id, orgName, cropName',
      schemeApps: 'id, schemeId',
      auditEvents: 'id, createdAt, entityType',
    });
  }
}

export const db = new MittiMitraDB();

export async function exportAllData() {
  return {
    exportedAt: new Date().toISOString(),
    app: 'Mitti Mitra v3',
    profile: await db.profile.toArray(),
    farms: await db.farms.toArray(),
    fields: await db.fields.toArray(),
    soilReports: await db.soilReports.toArray(),
    tasks: await db.tasks.toArray(),
    ledger: await db.ledger.toArray(),
    activities: await db.activities.toArray(),
    buyerOffers: await db.buyerOffers.toArray(),
    produceLots: await db.produceLots.toArray(),
    incidents: await db.incidents.toArray(),
    inventory: await db.inventory.toArray(),
    documents: await db.documents.toArray(),
    fpoMembers: await db.fpoMembers.toArray(),
    schemeApps: await db.schemeApps.toArray(),
    chats: await db.chats.toArray(),
    auditEvents: await db.auditEvents.toArray(),
  };
}

export async function eraseAllLocalData() {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
