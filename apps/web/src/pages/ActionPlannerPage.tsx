import { AlertTriangle, CheckCircle2, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildActionPlan, type ActionKind, type ActionPlanResult } from '@mitti-mitra/agri-core';
import { db } from '../lib/db';

const KIND_LABEL: Record<ActionKind, string> = {
  agronomic_recommendation: 'Recommendation',
  calendar_reminder: 'Reminder',
  informational_alert: 'Alert',
  user_task: 'My Task',
};

export function ActionPlannerPage() {
  const [plan, setPlan] = useState<ActionPlanResult | null>(null);
  const [filter, setFilter] = useState<'all' | ActionKind>('all');

  useEffect(() => {
    (async () => {
      const farm = await db.farms.toCollection().first();
      const plots = await db.fields.toArray();
      const soilReports = await db.soilReports.toArray();
      const weather = await db.weatherCache.toCollection().first();
      const tasks = await db.tasks.toArray();
      const ledgerCount = await db.ledger.count();

      const res = buildActionPlan({
        farmId: farm?.id ?? 'default',
        plots: plots.map((p) => ({
          id: p.id,
          name: p.name,
          soilType: p.soilType,
          currentCropId: p.currentCropId,
          sowingDate: p.sowingDate,
          hasSoilTest: soilReports.some((s) => s.fieldId === p.id && s.sourceKind !== 'estimate'),
        })),
        weatherForecast: weather?.daily,
        weatherFetchedAt: weather?.fetchedAt ?? null,
        weatherSource: weather?.source ?? null,
        hasSatelliteObservation: false,
        userTasks: tasks.map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate, done: t.done, note: t.note, plotId: t.fieldId })),
        hasLedgerEntries: ledgerCount > 0,
      });
      setPlan(res);
    })();
  }, []);

  if (!plan) {
    return <div className="p-6 text-center text-sm text-mm-muted">Generating evidence-backed action plan…</div>;
  }

  const visible = filter === 'all' ? plan.actions : plan.actions.filter((a) => a.kind === filter);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-primary">
          <ClipboardCheck className="h-6 w-6" aria-hidden />
          AI Farm Action Planner
        </h1>
        <p className="text-sm text-mm-muted">
          Adaptive Intelligence Engine v{plan.ruleVersion} · Deterministic evidence &amp; policy validation lifecycle.
        </p>
      </div>

      {/* Policy checks badge */}
      <section className="rounded-2xl border border-mm-leaf/50 bg-mm-leaf-soft/50 p-4 text-xs space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-mm-primary">
          <ShieldCheck className="h-4 w-4" aria-hidden />
          Policy &amp; Safety Checks Passed
        </div>
        <ul className="list-disc pl-5 text-mm-ink">
          {plan.policyChecksPassed.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </section>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'agronomic_recommendation', 'informational_alert', 'calendar_reminder', 'user_task'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`tap-target rounded-full border px-3 py-1.5 text-xs font-semibold ${
              filter === k ? 'border-mm-primary bg-mm-primary text-white' : 'border-mm-border bg-white text-mm-ink'
            }`}
          >
            {k === 'all' ? `All (${plan.actions.length})` : KIND_LABEL[k]}
          </button>
        ))}
      </div>

      {/* Action cards */}
      <div className="space-y-3">
        {visible.map((a) => (
          <article key={a.id} className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-mm-bg border border-mm-border px-2.5 py-0.5 text-[11px] font-bold text-mm-soil">
                  {KIND_LABEL[a.kind]}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    a.priority === 'critical'
                      ? 'bg-red-100 text-red-900'
                      : a.priority === 'high'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-mm-leaf-soft text-mm-primary'
                  }`}
                >
                  {a.priority}
                </span>
              </div>
              <span className="text-xs text-mm-muted">{a.suggestedWindow}</span>
            </div>
            <h2 className="font-bold text-mm-ink flex items-center gap-1.5">
              {a.status === 'completed' && <CheckCircle2 className="h-4 w-4 text-mm-primary" aria-hidden />}
              {a.title}
            </h2>
            <p className="text-sm">{a.description}</p>
            <details className="rounded-lg bg-mm-bg p-2.5 text-xs text-mm-muted">
              <summary className="cursor-pointer font-semibold text-mm-soil">
                Why? Evidence, Formula &amp; Limits ({a.confidenceLabel.replace('_', ' ')})
              </summary>
              <div className="mt-2 space-y-1">
                <p><strong>Reason:</strong> {a.reason}</p>
                <p><strong>Evidence:</strong> {a.evidence}</p>
                <p><strong>Method:</strong> {a.calculationMethod}</p>
                <p><strong>Source:</strong> {a.source}</p>
                <p><strong>Safety / Limitations:</strong> {a.safetyLimitations}</p>
                {a.missingInformation.length > 0 && (
                  <p><strong>Missing info:</strong> {a.missingInformation.join(', ')}</p>
                )}
              </div>
            </details>
          </article>
        ))}
      </div>

      {/* Explicit Abstentions */}
      {plan.abstentions.length > 0 && (
        <section className="rounded-2xl border border-amber-400 bg-amber-50 p-4 space-y-2 text-sm">
          <h2 className="flex items-center gap-1.5 font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            Abstentions (Refused to guess)
          </h2>
          {plan.abstentions.map((ab, i) => (
            <div key={i} className="text-xs text-amber-950">
              <strong>{ab.topic}:</strong> {ab.reason} <em>Missing: {ab.missingInput}</em>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
