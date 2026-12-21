import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { assessClimateRisks, buildActionPlan, detectSyncConflict } from '@mitti-mitra/agri-core';
import type { AppConfig } from './config.js';

/**
 * Mitti Mitra v3 versioned API routes (/api/v3/*).
 * Preserves all v2 endpoints untouched while adding satellite, climate-risk,
 * adaptive action planner, and idempotent offline sync contracts.
 */
export function registerV3Routes(app: FastifyInstance, config: AppConfig) {
  const processedEvents = new Set<string>();

  app.get('/api/v3/providers', async () => ({
    apiVersion: '3.0.0',
    providers: [
      { id: 'open_meteo', name: 'Open-Meteo Weather & ET0', status: 'configured', needsKey: false },
      { id: 'sentinel2_gee', name: 'Sentinel-2 / Google Earth Engine', status: process.env.SENTINEL_CLIENT_ID ? 'configured' : 'not_configured', needsKey: true },
      { id: 'winds', name: 'WINDS (pmfby.gov.in/winds)', status: process.env.WINDS_API_KEY ? 'configured' : 'not_configured', needsKey: true },
      { id: 'krishi_dss', name: 'Krishi DSS (krishidss.da.gov.in)', status: process.env.KRISHI_DSS_API_KEY ? 'configured' : 'not_configured', needsKey: true },
      { id: 'agmarknet', name: 'Agmarknet (data.gov.in)', status: config.dataGovApiKey ? 'configured' : 'not_configured', needsKey: true },
      { id: 'gemini', name: 'Gemini LLM (Baburao)', status: config.geminiApiKey ? 'configured' : 'not_configured', needsKey: true },
      { id: 'bhashini', name: 'Bhashini ULCA Speech', status: config.bhashiniApiKey ? 'configured' : 'not_configured', needsKey: true },
      { id: 'pest_ml', name: 'Crop Health CV Inference', status: config.pestInferenceUrl ? 'configured' : 'not_configured', needsKey: true },
    ],
  }));

  app.get('/api/v3/satellite', async (req) => {
    const q = z.object({ plotId: z.string().optional() }).safeParse(req.query);
    return {
      status: process.env.SENTINEL_CLIENT_ID ? 'configured_pending_fetch' : 'not_configured',
      plotId: q.success ? q.data.plotId ?? null : null,
      observation: null,
      message:
        'Sentinel-2 / Earth Engine / Sentinel Hub credentials are not configured on this server. No synthetic imagery is fabricated. Vegetation indices (NDVI/NDWI) cannot confirm crop diseases.',
    };
  });

  app.post('/api/v3/climate-risk', async (req, reply) => {
    const schema = z.object({
      forecast: z.array(
        z.object({
          date: z.string(),
          tempMaxC: z.number(),
          tempMinC: z.number(),
          precipMm: z.number(),
          precipProbPct: z.number(),
          et0Mm: z.number(),
          windMaxKmh: z.number(),
        })
      ),
      source: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid forecast payload.' });
    return reply.send(assessClimateRisks(parsed.data.forecast, { source: parsed.data.source, origin: 'forecast' }));
  });

  app.post('/api/v3/actions/plan', async (req, reply) => {
    const schema = z.object({
      farmId: z.string().min(1),
      plots: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          soilType: z.enum(['sand', 'sandy_loam', 'loam', 'silt_loam', 'clay_loam', 'clay']).nullable().optional(),
          currentCropId: z.string().nullable().optional(),
          sowingDate: z.string().nullable().optional(),
          hasSoilTest: z.boolean().optional(),
        })
      ),
      hasSatelliteObservation: z.boolean().optional(),
      hasLedgerEntries: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid action plan input.' });
    return reply.send(buildActionPlan(parsed.data));
  });

  app.post('/api/v3/sync', async (req, reply) => {
    const schema = z.object({
      events: z.array(
        z.object({
          eventId: z.string().min(8),
          entityType: z.string(),
          entityId: z.string(),
          operation: z.enum(['create', 'update', 'delete']),
          clientUpdatedAt: z.string(),
        })
      ).max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid sync batch.' });

    const results = parsed.data.events.map((ev) => {
      if (processedEvents.has(ev.eventId)) {
        return { eventId: ev.eventId, status: 'duplicate_ignored' };
      }
      const conflict = detectSyncConflict({
        entityType: ev.entityType,
        localUpdatedAt: ev.clientUpdatedAt,
        serverUpdatedAt: null,
      });
      if (conflict.hasConflict) {
        return { eventId: ev.eventId, status: 'conflict', reason: conflict.reason };
      }
      processedEvents.add(ev.eventId);
      return { eventId: ev.eventId, status: 'accepted' };
    });

    return reply.send({
      syncedAt: new Date().toISOString(),
      storageMode: config.databaseUrl ? 'postgres_configured' : 'stateless_dev_ack',
      results,
    });
  });
}
