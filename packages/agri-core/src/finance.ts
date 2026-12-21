export type FinancialCategory =
  | 'seed'
  | 'fertilizer'
  | 'pesticide'
  | 'labor'
  | 'irrigation'
  | 'machinery'
  | 'electricity'
  | 'transport'
  | 'storage'
  | 'misc'
  | 'sale';

export interface FinancialRecordInput {
  type: 'expense' | 'income';
  category: string;
  amountInr: number;
  cropId?: string;
  isEstimated?: boolean;
  paymentStatus?: 'paid' | 'pending';
  quantityQtl?: number;
}

export interface FinancialBreakdownResult {
  totalExpenseInr: number;
  actualRevenueInr: number;
  estimatedRevenueInr: number;
  pendingPaymentsInr: number;
  netActualInr: number;
  acres: number;
  expensePerAcreInr: number;
  costPerQuintalInr: number | null;
  breakEvenPricePerQtlInr: number | null;
  returnOnExpensePct: number | null;
  byCategory: Array<{ category: string; expenseInr: number; incomeInr: number }>;
  formulaNotes: string[];
  missingInputs: string[];
  calculatedAt: string;
}

/**
 * Computes transparent crop/farm financial intelligence.
 * Strictly separates actual recorded income from estimated/projected revenue.
 */
export function computeFinancialBreakdown(
  records: FinancialRecordInput[],
  options: { acres: number; harvestQuantityQtl?: number | null }
): FinancialBreakdownResult {
  const acres = Number.isFinite(options.acres) && options.acres > 0 ? options.acres : 1;
  const harvestQtl =
    typeof options.harvestQuantityQtl === 'number' &&
    Number.isFinite(options.harvestQuantityQtl) &&
    options.harvestQuantityQtl > 0
      ? options.harvestQuantityQtl
      : null;

  let totalExpenseInr = 0;
  let actualRevenueInr = 0;
  let estimatedRevenueInr = 0;
  let pendingPaymentsInr = 0;
  const catMap = new Map<string, { expenseInr: number; incomeInr: number }>();

  for (const r of records) {
    const amt = Number.isFinite(r.amountInr) && r.amountInr >= 0 ? r.amountInr : 0;
    const prev = catMap.get(r.category) ?? { expenseInr: 0, incomeInr: 0 };
    if (r.type === 'expense') {
      totalExpenseInr += amt;
      prev.expenseInr += amt;
    } else {
      if (r.isEstimated) {
        estimatedRevenueInr += amt;
      } else {
        actualRevenueInr += amt;
      }
      prev.incomeInr += amt;
    }
    if (r.paymentStatus === 'pending') pendingPaymentsInr += amt;
    catMap.set(r.category, prev);
  }

  const netActualInr = actualRevenueInr - totalExpenseInr;
  const missingInputs: string[] = [];
  if (harvestQtl === null) {
    missingInputs.push('Harvest quantity (quintals) not entered — cost/qtl and break-even price unavailable.');
  }

  const costPerQuintalInr = harvestQtl !== null ? round2(totalExpenseInr / harvestQtl) : null;
  const returnOnExpensePct =
    totalExpenseInr > 0 && actualRevenueInr > 0
      ? round2((netActualInr / totalExpenseInr) * 100)
      : null;

  return {
    totalExpenseInr: round2(totalExpenseInr),
    actualRevenueInr: round2(actualRevenueInr),
    estimatedRevenueInr: round2(estimatedRevenueInr),
    pendingPaymentsInr: round2(pendingPaymentsInr),
    netActualInr: round2(netActualInr),
    acres,
    expensePerAcreInr: round2(totalExpenseInr / acres),
    costPerQuintalInr,
    breakEvenPricePerQtlInr: costPerQuintalInr,
    returnOnExpensePct,
    byCategory: Array.from(catMap.entries())
      .map(([category, v]) => ({ category, expenseInr: round2(v.expenseInr), incomeInr: round2(v.incomeInr) }))
      .sort((a, b) => b.expenseInr + b.incomeInr - (a.expenseInr + a.incomeInr)),
    formulaNotes: [
      'Net Actual = Actual Recorded Revenue − Total Recorded Expenses (estimated revenue excluded).',
      'Cost per Quintal = Total Recorded Expenses ÷ Recorded Harvest Quantity (qtl).',
      'Break-Even Selling Price = Cost per Quintal (₹/qtl).',
      'Return on Recorded Expenditure (%) = (Net Actual ÷ Total Expense) × 100.',
    ],
    missingInputs,
    calculatedAt: new Date().toISOString(),
  };
}

export function computeNetRealization(params: {
  offeredPricePerQtl: number;
  quantityQtl: number;
  transportCostInr: number;
  handlingCostInr: number;
  mspPerQtl?: number | null;
}) {
  const gross = params.offeredPricePerQtl * params.quantityQtl;
  const deductions = (params.transportCostInr || 0) + (params.handlingCostInr || 0);
  const netTotal = gross - deductions;
  const effectivePerQtl = params.quantityQtl > 0 ? netTotal / params.quantityQtl : 0;
  const vsMspPerQtl =
    typeof params.mspPerQtl === 'number' && params.mspPerQtl > 0
      ? effectivePerQtl - params.mspPerQtl
      : null;

  return {
    grossInr: round2(gross),
    deductionsInr: round2(deductions),
    netTotalInr: round2(netTotal),
    effectivePricePerQtlInr: round2(effectivePerQtl),
    vsMspPerQtlInr: vsMspPerQtl !== null ? round2(vsMspPerQtl) : null,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
