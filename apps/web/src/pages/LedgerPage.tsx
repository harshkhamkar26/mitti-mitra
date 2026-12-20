import { Download, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { parseLedgerEntry, type ParsedLedgerEntry } from '@mitti-mitra/agri-core';
import { db, type LedgerRecord } from '../lib/db';
import { MicButton } from '../components/MicButton';

export function LedgerPage() {
  const [rawText, setRawText] = useState('');
  const [draft, setDraft] = useState<ParsedLedgerEntry | null>(null);
  const [entries, setEntries] = useState<LedgerRecord[]>([]);

  const load = async () => {
    setEntries(await db.ledger.orderBy('occurredOn').reverse().toArray());
  };

  useEffect(() => {
    load();
  }, []);

  const parse = (txt: string) => {
    setRawText(txt);
    setDraft(parseLedgerEntry(txt));
  };

  const confirmSave = async () => {
    if (!draft || draft.amountInr === null || draft.amountInr <= 0) return;
    await db.ledger.put({
      id: `led_${Date.now()}`,
      type: draft.type,
      category: draft.category,
      amountInr: draft.amountInr,
      acres: draft.acres,
      note: draft.note,
      occurredOn: new Date().toISOString().slice(0, 10),
    });
    setDraft(null);
    setRawText('');
    await load();
  };

  const remove = async (id: string) => {
    await db.ledger.delete(id);
    await load();
  };

  const exportCsv = () => {
    const header = 'Date,Type,Category,AmountINR,Acres,Note\n';
    const rows = entries
      .map(
        (e) =>
          `${e.occurredOn},${e.type},${e.category},${e.amountInr},${e.acres ?? ''},"${e.note.replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mitti-mitra-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalExpense = entries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amountInr, 0);
  const totalIncome = entries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amountInr, 0);
  const net = totalIncome - totalExpense;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-mm-primary">Expense &amp; Income Ledger</h1>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-mm-border bg-white px-3 py-2 text-sm font-semibold"
          >
            <Download className="h-4 w-4" aria-hidden />
            Export CSV
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Expense</div>
          <div className="text-lg font-bold text-amber-800">₹{totalExpense.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Income</div>
          <div className="text-lg font-bold text-mm-primary">₹{totalIncome.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl border border-mm-border bg-white p-3">
          <div className="text-xs text-mm-muted">Net</div>
          <div className={`text-lg font-bold ${net >= 0 ? 'text-mm-primary' : 'text-red-700'}`}>
            ₹{net.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Voice / text entry */}
      <section className="space-y-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold">Speak or type (e.g. &ldquo;4000 rupees seed, 2 acres soybean&rdquo; or &ldquo;५००० रुपये बियाणे&rdquo;)</p>
        <div className="flex items-center gap-2">
          <MicButton onTranscript={parse} />
          <input
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="4000 rupees seed, 2 acres"
            className="tap-target flex-1 rounded-lg border border-mm-border px-3 py-2"
          />
          <button
            type="button"
            onClick={() => parse(rawText)}
            className="tap-target rounded-xl bg-mm-primary px-4 py-2 font-semibold text-white"
          >
            Parse
          </button>
        </div>

        {draft && (
          <div className="space-y-3 rounded-xl border-2 border-mm-leaf bg-mm-leaf-soft/50 p-4">
            <h2 className="text-sm font-bold text-mm-primary">Confirm before saving</h2>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label>
                Type
                <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as 'expense' | 'income' })} className="tap-target mt-1 w-full rounded border bg-white px-2 py-1">
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </label>
              <label>
                Amount (₹)
                <input type="number" value={draft.amountInr ?? ''} onChange={(e) => setDraft({ ...draft, amountInr: Number(e.target.value) || null })} className="tap-target mt-1 w-full rounded border bg-white px-2 py-1" />
              </label>
              <label>
                Category
                <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as ParsedLedgerEntry['category'] })} className="tap-target mt-1 w-full rounded border bg-white px-2 py-1">
                  <option value="seed">Seed</option>
                  <option value="fertilizer">Fertilizer</option>
                  <option value="labor">Labor</option>
                  <option value="irrigation">Irrigation</option>
                  <option value="pesticide">Pesticide</option>
                  <option value="machinery">Machinery</option>
                  <option value="sale">Sale</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label>
                Acres (optional)
                <input type="number" step="0.1" value={draft.acres ?? ''} onChange={(e) => setDraft({ ...draft, acres: e.target.value ? Number(e.target.value) : null })} className="tap-target mt-1 w-full rounded border bg-white px-2 py-1" />
              </label>
            </div>
            <button type="button" onClick={confirmSave} className="tap-target w-full rounded-xl bg-mm-primary px-4 py-2.5 font-bold text-white">
              Confirm &amp; Save Entry
            </button>
          </div>
        )}
      </section>

      {entries.length > 0 && (
        <ul className="space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-2 rounded-xl border border-mm-border bg-white p-3 text-sm">
              <div>
                <div className="font-semibold">
                  {e.category} · {e.occurredOn}
                </div>
                <div className="text-xs text-mm-muted">{e.note}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-bold ${e.type === 'income' ? 'text-mm-primary' : 'text-amber-800'}`}>
                  {e.type === 'income' ? '+' : '-'}₹{e.amountInr.toLocaleString('en-IN')}
                </span>
                <button type="button" aria-label="Delete entry" onClick={() => remove(e.id)} className="tap-target p-1 text-mm-muted hover:text-red-700">
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
