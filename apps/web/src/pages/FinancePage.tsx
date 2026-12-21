import { Download, IndianRupee } from 'lucide-react';
import { useEffect, useState } from 'react';
import { computeFinancialBreakdown } from '@mitti-mitra/agri-core';
import { db, type LedgerRecord } from '../lib/db';

export function FinancePage() {
  const [records, setRecords] = useState<LedgerRecord[]>([]);
  const [acres, setAcres] = useState(2);
  const [harvestQtl, setHarvestQtl] = useState('');

  useEffect(() => {
    (async () => {
      setRecords(await db.ledger.toArray());
      const fls = await db.fields.toArray();
      const total = fls.reduce((s, f) => s + (f.areaAcres || 0), 0);
      if (total > 0) setAcres(total);
    })();
  }, []);

  const fb = computeFinancialBreakdown(
    records.map((r) => ({
      type: r.type,
      category: r.category,
      amountInr: r.amountInr,
      cropId: r.cropId,
      isEstimated: r.isEstimated,
      paymentStatus: r.paymentStatus,
    })),
    {
      acres,
      harvestQuantityQtl: harvestQtl.trim() ? Number(harvestQtl) : null,
    }
  );

  const maxCat = Math.max(1, ...fb.byCategory.map((c) => c.expenseInr + c.incomeInr));

  const exportCsv = () => {
    const header = 'Category,ExpenseINR,IncomeINR\n';
    const rows = fb.byCategory.map((c) => `${c.category},${c.expenseInr},${c.incomeInr}`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mitti-mitra-financial-summary.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-primary">
          <IndianRupee className="h-6 w-6" aria-hidden />
          Farm Financial Intelligence
        </h1>
        <button
          type="button"
          onClick={exportCsv}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-mm-border bg-white px-3 py-2 text-sm font-semibold"
        >
          <Download className="h-4 w-4" aria-hidden />
          Export CSV
        </button>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Total Expense</div>
          <div className="text-xl font-bold text-amber-800">₹{fb.totalExpenseInr.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-mm-muted">₹{fb.expensePerAcreInr.toLocaleString('en-IN')}/acre</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Actual Revenue</div>
          <div className="text-xl font-bold text-mm-primary">₹{fb.actualRevenueInr.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-mm-muted">Est (excluded): ₹{fb.estimatedRevenueInr.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Net Actual</div>
          <div className={`text-xl font-bold ${fb.netActualInr >= 0 ? 'text-mm-primary' : 'text-red-700'}`}>
            ₹{fb.netActualInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-mm-muted">Pending: ₹{fb.pendingPaymentsInr.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">RoRE (%)</div>
          <div className="text-xl font-bold">{fb.returnOnExpensePct !== null ? `${fb.returnOnExpensePct}%` : 'N/A'}</div>
          <div className="text-[11px] text-mm-muted">Actuals only</div>
        </div>
      </section>

      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Total area (acres)
          <input type="number" step="0.1" min="0.1" value={acres} onChange={(e) => setAcres(Number(e.target.value) || 1)} className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
        </label>
        <label className="block text-sm font-semibold">
          Harvest quantity (quintals, optional)
          <input type="number" step="0.5" min="0" value={harvestQtl} onChange={(e) => setHarvestQtl(e.target.value)} placeholder="Enter actual harvest qty" className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2" />
        </label>
        <div className="sm:col-span-2 text-sm">
          <strong>Cost / qtl &amp; Break-even selling price:</strong>{' '}
          {fb.breakEvenPricePerQtlInr !== null
            ? `₹${fb.breakEvenPricePerQtlInr.toLocaleString('en-IN')} / quintal`
            : 'Unavailable until harvest quantity is entered.'}
        </div>
      </section>

      {/* Accessible SVG category breakdown */}
      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm space-y-3">
        <h2 className="font-bold text-mm-ink">Expense &amp; Income Breakdown by Category</h2>
        {fb.byCategory.length === 0 ? (
          <p className="text-sm text-mm-muted">No financial entries recorded yet. Add entries on the Ledger or Baburao voice screen.</p>
        ) : (
          <div className="space-y-2">
            {fb.byCategory.map((c) => {
              const total = c.expenseInr + c.incomeInr;
              const pct = Math.round((total / maxCat) * 100);
              return (
                <div key={c.category} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize font-semibold">{c.category}</span>
                    <span>
                      {c.expenseInr > 0 && <span className="text-amber-800 mr-2">Exp: ₹{c.expenseInr.toLocaleString('en-IN')}</span>}
                      {c.incomeInr > 0 && <span className="text-mm-primary">Inc: ₹{c.incomeInr.toLocaleString('en-IN')}</span>}
                    </span>
                  </div>
                  <svg role="img" aria-label={`${c.category}: ${total} rupees`} viewBox="0 0 100 6" className="h-2.5 w-full rounded bg-stone-100">
                    <rect x="0" y="0" width={pct} height="6" rx="3" fill={c.incomeInr > c.expenseInr ? '#1F5127' : '#B85A08'} />
                  </svg>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-mm-border bg-mm-bg p-3 text-xs text-mm-muted space-y-1">
        <strong>Formulas &amp; Missing Inputs:</strong>
        <ul className="list-disc pl-5">
          {fb.formulaNotes.map((n) => <li key={n}>{n}</li>)}
          {fb.missingInputs.map((m) => <li key={m} className="text-amber-900">{m}</li>)}
        </ul>
      </section>
    </div>
  );
}
