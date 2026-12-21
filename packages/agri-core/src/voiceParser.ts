import type { LandUnit } from './types.js';

export interface VoiceTransactionDraft {
  originalTranscript: string;
  intent: 'transaction' | 'diary' | 'unknown';
  type: 'expense' | 'income';
  category:
    | 'seed'
    | 'fertilizer'
    | 'pesticide'
    | 'labor'
    | 'irrigation'
    | 'machinery'
    | 'electricity'
    | 'transport'
    | 'storage'
    | 'sale'
    | 'misc';
  amountInr: number | null;
  areaValue: number | null;
  areaUnit: LandUnit | null;
  activitySummary: string;
  needsConfirmation: true;
  confidence: 'high' | 'partial' | 'low';
  warnings: string[];
}

const NUMBER_WORDS: Record<string, number> = {
  एक: 1,
  दोन: 2,
  दो: 2,
  तीन: 3,
  चार: 4,
  पाच: 5,
  पांच: 5,
  सहा: 6,
  छह: 6,
  सात: 7,
  आठ: 8,
  नऊ: 9,
  नौ: 9,
  दहा: 10,
  दस: 10,
  दीड: 1.5,
  डेढ़: 1.5,
  अडीच: 2.5,
  ढाई: 2.5,
  अर्धा: 0.5,
  आधा: 0.5,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  half: 0.5,
};

const CATEGORY_PATTERNS: Array<{
  cat: VoiceTransactionDraft['category'];
  type?: 'expense' | 'income';
  label: string;
  words: string[];
}> = [
  { cat: 'sale', type: 'income', label: 'Crop sale', words: ['sold', 'sale', 'income', 'विकले', 'विक्री', 'बेचा', 'कमाई'] },
  { cat: 'fertilizer', label: 'Fertilizer application', words: ['fertilizer', 'urea', 'dap', 'ssp', 'mop', 'compost', 'fym', 'खत', 'युरिया', 'खाद', 'यूरिया'] },
  { cat: 'seed', label: 'Seed purchase/sowing', words: ['seed', 'seeds', 'बियाणे', 'बीज'] },
  { cat: 'pesticide', label: 'Spray / plant protection', words: ['spray', 'pesticide', 'insecticide', 'fungicide', 'फवारणी', 'कीटकनाशक', 'दवाई', 'छिड़काव'] },
  { cat: 'labor', label: 'Labor / wages', words: ['labor', 'labour', 'wages', 'worker', 'मजुरी', 'मजदूर', 'कामगार'] },
  { cat: 'irrigation', label: 'Irrigation / water', words: ['irrigation', 'water', 'pump', 'diesel', 'पाणी', 'सिंचाई'] },
  { cat: 'electricity', label: 'Electricity bill', words: ['electricity', 'bill', 'वीज', 'बिजली'] },
  { cat: 'transport', label: 'Transport / cartage', words: ['transport', 'tempo', 'truck', 'भाडे', 'किराया', 'वाहतूक'] },
  { cat: 'storage', label: 'Storage / warehouse', words: ['storage', 'warehouse', 'godown', 'गोदाम', 'साठवण'] },
  { cat: 'machinery', label: 'Machinery rental', words: ['tractor', 'plough', 'harvester', 'thresher', 'ट्रॅक्टर', 'ट्रैक्टर', 'कापणी'] },
];

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966));
}

/**
 * Baburao Voice Intelligence 2.0 deterministic parser.
 * Supports Marathi, Hindi & English numerals + spoken number words.
 * ALWAYS returns needsConfirmation: true — never silently writes financial entries.
 */
export function parseVoiceTransaction(rawTranscript: string): VoiceTransactionDraft {
  const originalTranscript = rawTranscript.trim();
  const normalized = normalizeDigits(originalTranscript);
  const lower = normalized.toLowerCase();
  const warnings: string[] = [];

  // Extract ₹ amount
  let amountInr: number | null = null;
  const amountRegexes = [
    /(?:₹|rs\.?|inr|rupees|रुपये|रुपए|रु\.?)\s*([0-9,]+(?:\.[0-9]+)?)/i,
    /([0-9,]+(?:\.[0-9]+)?)\s*(?:₹|rs\.?|inr|rupees|रुपये|रुपए|रु\.?)/i,
  ];
  for (const re of amountRegexes) {
    const m = lower.match(re);
    if (m) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0) {
        amountInr = val;
        break;
      }
    }
  }
  if (amountInr === null) {
    const fallback = lower.match(/\b([0-9,]{2,}(?:\.[0-9]+)?)\b/);
    if (fallback) {
      const val = Number(fallback[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0) {
        amountInr = val;
        warnings.push('No currency word detected; please verify this rupee amount.');
      }
    }
  }

  // Extract land area (numeric or Marathi/Hindi/English word before unit)
  let areaValue: number | null = null;
  let areaUnit: LandUnit | null = null;
  const unitMap: Array<{ unit: LandUnit; re: RegExp }> = [
    { unit: 'guntha', re: /([^\s]+)\s*(?:guntha|gunthas|गुंठे|गुंठा|गुंठ्या)/i },
    { unit: 'acre', re: /([^\s]+)\s*(?:acre|acres|एकर|एकड़)/i },
    { unit: 'hectare', re: /([^\s]+)\s*(?:hectare|hectares|हेक्टर|हेक्टेयर)/i },
    { unit: 'bigha', re: /([^\s]+)\s*(?:bigha|bighas|बिघा|बीघा)/i },
  ];

  for (const { unit, re } of unitMap) {
    const m = lower.match(re);
    if (m) {
      const tok = m[1].replace(/,/g, '');
      const num = /^\d+(?:\.\d+)?$/.test(tok) ? Number(tok) : NUMBER_WORDS[tok];
      if (typeof num === 'number' && Number.isFinite(num) && num > 0) {
        areaValue = num;
        areaUnit = unit;
        break;
      }
    }
  }

  // Extract category
  let category: VoiceTransactionDraft['category'] = 'misc';
  let type: 'expense' | 'income' = 'expense';
  let activitySummary = 'Farm activity';
  for (const entry of CATEGORY_PATTERNS) {
    if (entry.words.some((w) => lower.includes(w))) {
      category = entry.cat;
      activitySummary = entry.label;
      if (entry.type) type = entry.type;
      break;
    }
  }

  const intent: VoiceTransactionDraft['intent'] =
    amountInr !== null ? 'transaction' : category !== 'misc' ? 'diary' : 'unknown';

  if (amountInr === null) warnings.push('No rupee amount found. Enter amount before saving to ledger.');
  if (category === 'misc') warnings.push('Activity category unclear. Please pick the right category.');

  const confidence: VoiceTransactionDraft['confidence'] =
    amountInr !== null && category !== 'misc' ? 'high' : amountInr !== null ? 'partial' : 'low';

  return {
    originalTranscript,
    intent,
    type,
    category,
    amountInr,
    areaValue,
    areaUnit,
    activitySummary,
    needsConfirmation: true,
    confidence,
    warnings,
  };
}
