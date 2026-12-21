import { Ruler } from 'lucide-react';
import { useState } from 'react';
import { BIGHA_STATES, convertLandArea, type BighaStateKey, type LandUnit } from '@mitti-mitra/agri-core';

export function ConverterPage() {
  const [value, setValue] = useState('2');
  const [unit, setUnit] = useState<LandUnit>('acre');
  const [bighaState, setBighaState] = useState<BighaStateKey>('uttar_pradesh_pucca');

  const res = convertLandArea(
    Number(value),
    unit,
    unit === 'bigha' ? bighaState : undefined
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-mm-primary">
          <Ruler className="h-6 w-6" aria-hidden />
          Land Unit Converter
        </h1>
        <p className="text-sm text-mm-muted">
          Convert accurately between Acre, Guntha, Hectare, Square Feet, Square Meters, and state-specific Bigha. Every factor displays its source.
        </p>
      </div>

      <section className="space-y-4 rounded-2xl border border-mm-border bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Area value
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="tap-target mt-1 w-full rounded-lg border border-mm-border px-3 py-2 text-lg"
            />
          </label>
          <label className="block text-sm font-semibold">
            Unit
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as LandUnit)}
              className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2 text-lg"
            >
              <option value="acre">Acre</option>
              <option value="guntha">Guntha (40 = 1 Acre)</option>
              <option value="hectare">Hectare</option>
              <option value="bigha">Bigha (select state)</option>
            </select>
          </label>
        </div>

        {unit === 'bigha' && (
          <label className="block text-sm font-semibold">
            State &amp; Bigha variant
            <select
              value={bighaState}
              onChange={(e) => setBighaState(e.target.value as BighaStateKey)}
              className="tap-target mt-1 w-full rounded-lg border border-mm-border bg-white px-3 py-2"
            >
              {BIGHA_STATES.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.state} — {b.variant} {b.acresPerBigha ? `(${b.acresPerBigha} acre)` : '(not used)'}
                </option>
              ))}
            </select>
          </label>
        )}

        {!res.ok ? (
          <div className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
            {res.message}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-mm-leaf-soft p-3 text-center">
                <div className="text-xs text-mm-muted">Acres</div>
                <div className="text-xl font-bold text-mm-primary">{res.acres}</div>
              </div>
              <div className="rounded-xl bg-mm-bg p-3 text-center border border-mm-border">
                <div className="text-xs text-mm-muted">Gunthas</div>
                <div className="text-xl font-bold text-mm-ink">{res.gunthas}</div>
              </div>
              <div className="rounded-xl bg-mm-bg p-3 text-center border border-mm-border">
                <div className="text-xs text-mm-muted">Hectares</div>
                <div className="text-xl font-bold text-mm-ink">{res.hectares}</div>
              </div>
              <div className="rounded-xl bg-mm-bg p-3 text-center border border-mm-border">
                <div className="text-xs text-mm-muted">Square Meters</div>
                <div className="text-xl font-bold text-mm-ink">{res.sqMeters.toLocaleString('en-IN')}</div>
              </div>
              <div className="rounded-xl bg-mm-bg p-3 text-center border border-mm-border sm:col-span-2">
                <div className="text-xs text-mm-muted">Square Feet (approx)</div>
                <div className="text-xl font-bold text-mm-ink">
                  {Math.round(res.acres * 43560).toLocaleString('en-IN')} sq ft
                </div>
              </div>
            </div>
            <p className="text-xs text-mm-muted">
              <strong>Source:</strong> {res.factorSource}
              {res.note ? ` · ${res.note}` : ''}
            </p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-bold text-mm-ink">State-wise Bigha Reference Table</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-mm-border text-xs text-mm-muted">
                <th className="py-2 pr-3">State</th>
                <th className="py-2 pr-3">Variant</th>
                <th className="py-2">1 Bigha in Acres</th>
              </tr>
            </thead>
            <tbody>
              {BIGHA_STATES.map((b) => (
                <tr key={b.key} className="border-b border-stone-100">
                  <td className="py-2 pr-3 font-semibold">{b.state}</td>
                  <td className="py-2 pr-3">{b.variant}</td>
                  <td className="py-2">{b.acresPerBigha !== null ? `${b.acresPerBigha} acre` : 'Not standard (use Guntha/Acre)'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
