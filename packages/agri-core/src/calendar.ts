import type { CropDefinition } from './types.js';

export interface CalendarMilestone {
  id: string;
  date: string;
  dayOffset: number;
  title: string;
  category: 'prep' | 'sowing' | 'irrigation' | 'scouting' | 'nutrition' | 'harvest';
  note: string;
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function generateCropCalendar(
  crop: CropDefinition,
  sowingDate: string
): CalendarMilestone[] {
  const { ini, dev, mid, late } = crop.stageDays;
  const total = ini + dev + mid + late;

  return [
    {
      id: `${crop.id}-prep`,
      date: addDaysIso(sowingDate, -7),
      dayOffset: -7,
      title: `Land preparation for ${crop.name}`,
      category: 'prep',
      note: 'Ploughing, clearing residues, and incorporating FYM / compost if planned.',
    },
    {
      id: `${crop.id}-sow`,
      date: sowingDate,
      dayOffset: 0,
      title: `Sowing & basal dose (${crop.name})`,
      category: 'sowing',
      note: 'Sow at recommended spacing; treat seeds before sowing if recommended by KVK.',
    },
    {
      id: `${crop.id}-scout-1`,
      date: addDaysIso(sowingDate, ini),
      dayOffset: ini,
      title: 'Early growth & germination check',
      category: 'scouting',
      note: 'Check plant stand, weeds, and soil moisture.',
    },
    {
      id: `${crop.id}-mid`,
      date: addDaysIso(sowingDate, ini + dev),
      dayOffset: ini + dev,
      title: `Flowering / peak growth (${crop.name})`,
      category: 'irrigation',
      note: `Peak water demand stage (FAO-56 Kc ≈ ${crop.kc.mid}). Watch closely for ${crop.mainRisks[0] ?? 'pests'}.`,
    },
    {
      id: `${crop.id}-late`,
      date: addDaysIso(sowingDate, ini + dev + mid),
      dayOffset: ini + dev + mid,
      title: 'Maturity & pest scouting',
      category: 'scouting',
      note: 'Reduce irrigation as crop nears harvest maturity; inspect pods/grains/bolls.',
    },
    {
      id: `${crop.id}-harvest`,
      date: addDaysIso(sowingDate, total),
      dayOffset: total,
      title: `Expected harvest window (${crop.name})`,
      category: 'harvest',
      note: `Estimated ~${total} days from sowing. Actual harvest depends on variety and weather.`,
    },
  ];
}
