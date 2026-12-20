export type LedgerType = 'expense' | 'income';

export interface ParsedLedgerEntry {
  type: LedgerType;
  amountInr: number | null;
  acres: number | null;
  category: 'seed' | 'fertilizer' | 'labor' | 'irrigation' | 'pesticide' | 'machinery' | 'sale' | 'other';
  note: string;
  needsConfirmation: true;
  confidence: 'parsed' | 'partial';
}

const CATEGORY_MAP: Array<{ cat: ParsedLedgerEntry['category']; words: string[]; type?: LedgerType }> = [
  { cat: 'sale', type: 'income', words: ['sold', 'sale', 'income', 'received', 'विकले', 'विक्री', 'बेचा', 'कमाई'] },
  { cat: 'seed', words: ['seed', 'seeds', 'बियाणे', 'बीज'] },
  { cat: 'fertilizer', words: ['urea', 'dap', 'ssp', 'mop', 'fertilizer', 'compost', 'fym', 'खत', 'युरिया', 'खाद', 'यूरिया'] },
  { cat: 'pesticide', words: ['spray', 'pesticide', 'insecticide', 'fungicide', 'फवारणी', 'कीटकनाशक', 'दवाई', 'छिड़काव'] },
  { cat: 'labor', words: ['labour', 'labor', 'wages', 'worker', 'मजुरी', 'मजदूर', 'कामगार'] },
  { cat: 'irrigation', words: ['water', 'irrigation', 'diesel', 'pump', 'पाणी', 'सिंचाई', 'वीज'] },
  { cat: 'machinery', words: ['tractor', 'plough', 'harvest', 'thresher', 'ट्रॅक्टर', 'ट्रैक्टर', 'कापणी'] },
];

// Convert Devanagari digits (०-९) to ASCII digits
function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966));
}

export function parseLedgerEntry(rawText: string): ParsedLedgerEntry {
  const text = normalizeDigits(rawText.trim());
  const lower = text.toLowerCase();

  let amountInr: number | null = null;
  const amountMatch =
    lower.match(/(?:₹|rs\.?|inr|rupees|रुपये|रुपए|रु\.?)\s*([0-9,]+(?:\.[0-9]+)?)/) ??
    lower.match(/([0-9,]+(?:\.[0-9]+)?)\s*(?:₹|rs\.?|inr|rupees|रुपये|रुपए|रु\.?)/) ??
    lower.match(/\b([0-9,]{2,}(?:\.[0-9]+)?)\b/);
  if (amountMatch) {
    const val = Number(amountMatch[1].replace(/,/g, ''));
    if (Number.isFinite(val) && val > 0) amountInr = val;
  }

  let acres: number | null = null;
  const acreMatch = lower.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:acre|acres|एकड़|एकर)/);
  if (acreMatch) {
    const val = Number(acreMatch[1]);
    if (Number.isFinite(val) && val > 0) acres = val;
  }

  let category: ParsedLedgerEntry['category'] = 'other';
  let type: LedgerType = 'expense';
  for (const entry of CATEGORY_MAP) {
    if (entry.words.some((w) => lower.includes(w))) {
      category = entry.cat;
      if (entry.type) type = entry.type;
      break;
    }
  }

  return {
    type,
    amountInr,
    acres,
    category,
    note: text,
    needsConfirmation: true,
    confidence: amountInr !== null ? 'parsed' : 'partial',
  };
}
