import type { DailyWeatherPoint } from '@mitti-mitra/agri-core';

export type ProviderStatus = 'configured' | 'not_configured' | 'dev_console' | 'demo_mock';

export interface ProviderHealth {
  name: string;
  status: ProviderStatus;
  detail: string;
}

export interface WeatherResult {
  status: 'ok' | 'error';
  source: string;
  fetchedAt: string;
  cached: boolean;
  demo?: boolean;
  latitude: number;
  longitude: number;
  current?: {
    tempC: number;
    humidityPct: number;
    windKmh: number;
    precipMm: number;
  };
  daily: DailyWeatherPoint[];
  error?: string;
}

export interface WeatherProvider {
  getForecast(lat: number, lon: number): Promise<WeatherResult>;
  health(): ProviderHealth;
}

export interface RagCitation {
  id: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
}

export interface LlmReply {
  status: 'ok' | 'not_configured' | 'rate_limited' | 'error';
  text: string;
  citations: RagCitation[];
  demo?: boolean;
  tokensUsed?: number;
  error?: string;
}

export interface LlmProvider {
  chat(params: {
    message: string;
    language: string;
    contextSummary: string;
    untrustedDocumentText?: string;
  }): Promise<LlmReply>;
  health(): ProviderHealth;
}

export interface MandiPriceRow {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  arrivalDate: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface MandiResult {
  status: 'ok' | 'not_configured' | 'error';
  source: string;
  fetchedAt: string;
  demo?: boolean;
  records: MandiPriceRow[];
  error?: string;
}

export interface MandiProvider {
  getPrices(commodity: string, state?: string): Promise<MandiResult>;
  health(): ProviderHealth;
}

export interface OcrResult {
  status: 'ok' | 'not_configured' | 'error';
  extracted: Record<string, number | null>;
  demo?: boolean;
  message: string;
}

export interface OcrProvider {
  extractSoilCard(fileBuffer: Buffer, mimeType: string): Promise<OcrResult>;
  health(): ProviderHealth;
}

export interface SpeechProvider {
  transcribe(audioBase64: string, language: string): Promise<{
    status: 'ok' | 'not_configured' | 'error';
    transcript?: string;
    message?: string;
  }>;
  health(): ProviderHealth;
}

export interface PestInferenceProvider {
  analyzeImages(imageCount: number, notes?: string): Promise<{
    status: 'ok' | 'not_configured' | 'error';
    candidates: Array<{ label: string; confidence: number; symptoms: string[] }>;
    message: string;
  }>;
  health(): ProviderHealth;
}

export interface SmsProvider {
  sendOtp(phone: string, code: string): Promise<{
    status: 'sent' | 'dev_console' | 'not_configured';
    message: string;
  }>;
  health(): ProviderHealth;
}

/**
 * Future outreach channel interface (WhatsApp Business / IVR).
 * Stub only — intentionally not implemented in this phase. See docs/channels.md.
 */
export interface ChannelAdapter {
  channel: 'whatsapp' | 'ivr';
  sendText(recipientId: string, text: string, language: string): Promise<void>;
  sendVoice?(recipientId: string, audioUrl: string, language: string): Promise<void>;
}
