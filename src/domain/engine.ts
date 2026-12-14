/**
 * Position / cost-basis engine.
 *
 * A transaction is one execution (one buy or one sell). A position is rebuilt
 * from the executions, so partial sales, multiple purchases and re-entries are
 * handled without keeping a mutable balance.
 *
 * Cost basis methods:
 *  - average: weighted average cost of the remaining quantity (default)
 *  - fifo: oldest purchase lots are consumed first
 */
import { dayNumberFromIso, diffDays } from '../core/jalali';
import { multiplyDivideRound, roundDiv, safeAdd, safeMul } from '../core/money';
import type { CostMethod, Transaction } from './types';

export type LedgerIssueKind = 'oversell' | 'invalid';

export interface LedgerIssue {
  transactionId: string;
  kind: LedgerIssueKind;
  message: string;
}

export interface Allocation {
  buyId: string | null;
  quantity: number;
  cost: number;
}

export interface SellRecord {
  txId: string;
  instrumentId: string;
  date: string;
  quantity: number;
  gross: number;
  fees: number;
  net: number;
  costBasis: number;
  realizedPnl: number;
  returnBp: number | null;
  allocations: Allocation[];
  strategyId: string | null;
}

export interface OpenPosition {
  instrumentId: string;
  quantity: number;
  costBasis: number;
  avgPrice: number;
  openedDate: string;
  realizedPnl: number;
  buyCount: number;
  sellCount: number;
}

export interface Cycle {
  instrumentId: string;
  openDate: string;
  closeDate: string;
  quantityBought: number;
  quantitySold: number;
  costBasis: number;
  proceeds: number;
  realizedPnl: number;
  returnBp: number | null;
  holdingDays: number;
  sellIds: string[];
  strategyId: string | null;
}

export interface Ledger {
  sells: SellRecord[];
  positions: OpenPosition[];
  cycles: Cycle[];
  issues: LedgerIssue[];
  /** total cost and proceeds of all executions, per instrument */
  totals: Map<string, { bought: number; sold: number }>;
}

interface Lot {
  buyId: string;
  quantity: number;
  remaining: number;
  cost: number;
  remainingCost: number;
}

interface State {
  quantity: number;
  cost: number;
  lots: Lot[];
  openDate: string | null;
  cycleCost: number;
  cycleProceeds: number;
  cycleQtyBought: number;
  cycleQtySold: number;
  cycleSellIds: string[];
  cycleRealized: number;
  cycleStrategyId: string | null;
  buyCount: number;
  sellCount: number;
  boughtTotal: number;
  soldTotal: number;
}

function newState(): State {
  return {
    quantity: 0,
    cost: 0,
    lots: [],
    openDate: null,
    cycleCost: 0,
    cycleProceeds: 0,
    cycleQtyBought: 0,
    cycleQtySold: 0,
    cycleSellIds: [],
    cycleRealized: 0,
    cycleStrategyId: null,
    buyCount: 0,
    sellCount: 0,
    boughtTotal: 0,
    soldTotal: 0,
  };
}

export function compareTransactions(a: Transaction, b: Transaction): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const at = a.time || '00:00';
  const bt = b.time || '00:00';
  if (at !== bt) return at < bt ? -1 : 1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function transactionGross(tx: Pick<Transaction, 'quantity' | 'unitPrice'>): number {
  return safeMul(tx.quantity, tx.unitPrice);
}

export function transactionNet(tx: Transaction): number {
  const gross = transactionGross(tx);
  return safeAdd(gross, tx.type === 'buy' ? tx.fees : -tx.fees);
}

export function buildLedger(transactions: Transaction[], method: CostMethod): Ledger {
  const valid = transactions
    .filter((t) => !t.deletedAt)
    .slice()
    .sort(compareTransactions);

  const sells: SellRecord[] = [];
  const cycles: Cycle[] = [];
  const issues: LedgerIssue[] = [];
  const states = new Map<string, State>();
  const totals = new Map<string, { bought: number; sold: number }>();

  const stateFor = (instrumentId: string): State => {
    let s = states.get(instrumentId);
    if (!s) {
      s = newState();
      states.set(instrumentId, s);
    }
    return s;
  };

  for (const tx of valid) {
    if (
      !Number.isSafeInteger(tx.quantity) ||
      tx.quantity <= 0 ||
      !Number.isSafeInteger(tx.unitPrice) ||
      tx.unitPrice < 0 ||
      !Number.isSafeInteger(tx.fees) ||
      tx.fees < 0
    ) {
      issues.push({
        transactionId: tx.id,
        kind: 'invalid',
        message: 'مقادیر معامله باید اعداد صحیح و در محدوده مجاز باشند؛ این معامله محاسبه نشد.',
      });
      continue;
    }

    let gross: number;
    try {
      gross = transactionGross(tx);
    } catch {
      issues.push({
        transactionId: tx.id,
        kind: 'invalid',
        message: 'مبلغ معامله از محدوده امن محاسباتی بیشتر است؛ این معامله محاسبه نشد.',
      });
      continue;
    }

    const current = stateFor(tx.instrumentId);
    const s: State = {
      ...current,
      lots: current.lots.map((lot) => ({ ...lot })),
      cycleSellIds: [...current.cycleSellIds],
    };
    const tot = { ...(totals.get(tx.instrumentId) ?? { bought: 0, sold: 0 }) };
    const sellsBefore = sells.length;
    const cyclesBefore = cycles.length;

    try {
      if (tx.type === 'buy') {
      if (s.quantity === 0) {
        s.openDate = tx.date;
        s.cycleCost = 0;
        s.cycleProceeds = 0;
        s.cycleQtyBought = 0;
        s.cycleQtySold = 0;
        s.cycleSellIds = [];
        s.cycleRealized = 0;
        s.cycleStrategyId = null;
      }
      const lotCost = safeAdd(gross, tx.fees);
      s.quantity = safeAdd(s.quantity, tx.quantity);
      s.cost = safeAdd(s.cost, lotCost);
      s.lots.push({
        buyId: tx.id,
        quantity: tx.quantity,
        remaining: tx.quantity,
        cost: lotCost,
        remainingCost: lotCost,
      });
      s.buyCount += 1;
      s.boughtTotal = safeAdd(s.boughtTotal, lotCost);
      s.cycleQtyBought = safeAdd(s.cycleQtyBought, tx.quantity);
      if (!s.cycleStrategyId && tx.strategyId) s.cycleStrategyId = tx.strategyId;
      tot.bought = safeAdd(tot.bought, lotCost);
      } else {
      if (s.quantity <= 0) {
        issues.push({
          transactionId: tx.id,
          kind: 'oversell',
          message: 'فروش بدون موجودی است؛ این معامله در محاسبات سود لحاظ نشد.',
        });
        continue;
      }
      if (tx.quantity > s.quantity) {
        issues.push({
          transactionId: tx.id,
          kind: 'oversell',
          message: 'مقدار فروش از موجودی بیشتر است؛ این معامله محاسبه نشد.',
        });
        continue;
      }
      s.sellCount += 1;
      const qty = tx.quantity;
      const net = safeAdd(gross, -tx.fees);
      const allocations: Allocation[] = [];
      let costBasis = 0;

      if (method === 'average') {
        costBasis = qty === s.quantity ? s.cost : multiplyDivideRound(s.cost, qty, s.quantity);
        allocations.push({ buyId: null, quantity: qty, cost: costBasis });
        // keep lots consistent for weighted average by draining proportionally
        let toDrain = qty;
        for (const lot of s.lots) {
          if (toDrain === 0) break;
          const take = Math.min(lot.remaining, toDrain);
          const part = lot.remaining === 0 ? 0 : multiplyDivideRound(lot.remainingCost, take, lot.remaining);
          lot.remaining -= take;
          lot.remainingCost -= part;
          toDrain -= take;
        }
        s.lots = s.lots.filter((l) => l.remaining > 0);
        s.quantity -= qty;
        s.cost = safeAdd(s.cost, -costBasis);
        if (s.quantity === 0) s.cost = 0;
      } else {
        let remaining = qty;
        for (const lot of s.lots) {
          if (remaining === 0) break;
          if (lot.remaining === 0) continue;
          const take = Math.min(lot.remaining, remaining);
          const cost = take === lot.remaining ? lot.remainingCost : multiplyDivideRound(lot.remainingCost, take, lot.remaining);
          lot.remaining -= take;
          lot.remainingCost -= cost;
          remaining -= take;
          costBasis += cost;
          allocations.push({ buyId: lot.buyId, quantity: take, cost });
        }
        s.lots = s.lots.filter((l) => l.remaining > 0);
        s.quantity -= qty;
        s.cost = safeAdd(s.cost, -costBasis);
        if (s.quantity === 0) s.cost = 0;
      }

      const realizedPnl = safeAdd(net, -costBasis);
      const returnBp = costBasis > 0 ? multiplyDivideRound(realizedPnl, 10000, costBasis) : null;
      sells.push({
        txId: tx.id,
        instrumentId: tx.instrumentId,
        date: tx.date,
        quantity: qty,
        gross,
        fees: tx.fees,
        net,
        costBasis,
        realizedPnl,
        returnBp,
        allocations,
        strategyId: tx.strategyId ?? null,
      });
      s.cycleProceeds = safeAdd(s.cycleProceeds, net);
      s.cycleCost = safeAdd(s.cycleCost, costBasis);
      s.cycleQtySold = safeAdd(s.cycleQtySold, qty);
      s.cycleSellIds.push(tx.id);
      s.cycleRealized = safeAdd(s.cycleRealized, realizedPnl);
      s.soldTotal = safeAdd(s.soldTotal, net);
      tot.sold = safeAdd(tot.sold, gross);

      if (s.quantity === 0 && s.openDate) {
        cycles.push({
          instrumentId: tx.instrumentId,
          openDate: s.openDate,
          closeDate: tx.date,
          quantityBought: s.cycleQtyBought,
          quantitySold: s.cycleQtySold,
          costBasis: s.cycleCost,
          proceeds: s.cycleProceeds,
          realizedPnl: s.cycleRealized,
          returnBp: s.cycleCost > 0 ? multiplyDivideRound(s.cycleRealized, 10000, s.cycleCost) : null,
          holdingDays: Math.max(0, diffDays(s.openDate, tx.date)),
          sellIds: [...s.cycleSellIds],
          strategyId: s.cycleStrategyId,
        });
        s.openDate = null;
      }
      }
      totals.set(tx.instrumentId, tot);
      states.set(tx.instrumentId, s);
    } catch (cause) {
      if (!(cause instanceof RangeError)) throw cause;
      sells.length = sellsBefore;
      cycles.length = cyclesBefore;
      issues.push({
        transactionId: tx.id,
        kind: 'invalid',
        message: 'محاسبه این معامله از محدوده امن اعداد صحیح خارج شد؛ معامله در دفتر لحاظ نشد.',
      });
    }
  }

  const positions: OpenPosition[] = [];
  for (const [instrumentId, s] of states) {
    if (s.quantity > 0) {
      positions.push({
        instrumentId,
        quantity: s.quantity,
        costBasis: s.cost,
        avgPrice: roundDiv(s.cost, s.quantity),
        openedDate: s.openDate ?? '',
        realizedPnl: s.cycleRealized,
        buyCount: s.buyCount,
        sellCount: s.sellCount,
      });
    }
  }

  sells.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  cycles.sort((a, b) => (a.closeDate < b.closeDate ? -1 : a.closeDate > b.closeDate ? 1 : 0));
  positions.sort((a, b) => b.costBasis - a.costBasis);

  return { sells, positions, cycles, issues, totals };
}

export interface PositionView {
  instrumentId: string;
  quantity: number;
  avgPrice: number;
  costBasis: number;
  openedDate: string;
  realizedPnl: number;
  lastPrice: number | null;
  lastPriceDate: string | null;
  marketValue: number | null;
  unrealizedPnl: number | null;
  unrealizedBp: number | null;
  weightBp: number | null;
}

export interface PortfolioView {
  positions: PositionView[];
  totalCost: number;
  totalValue: number | null;
  totalUnrealized: number | null;
  pricedCount: number;
  unpricedCount: number;
}

/**
 * Latest manual price per instrument, then unrealized P&L.
 * A missing price gives "unavailable", never zero.
 */
export function buildPortfolio(
  ledger: Ledger,
  latestPrices: Map<string, { price: number; date: string }>,
): PortfolioView {
  const positions: PositionView[] = ledger.positions.map((p) => {
    const price = latestPrices.get(p.instrumentId) ?? null;
    const marketValue = price ? safeMul(p.quantity, price.price) : null;
    const unrealizedPnl = marketValue === null ? null : safeAdd(marketValue, -p.costBasis);
    return {
      instrumentId: p.instrumentId,
      quantity: p.quantity,
      avgPrice: p.avgPrice,
      costBasis: p.costBasis,
      openedDate: p.openedDate,
      realizedPnl: p.realizedPnl,
      lastPrice: price ? price.price : null,
      lastPriceDate: price ? price.date : null,
      marketValue,
      unrealizedPnl,
      unrealizedBp:
        unrealizedPnl === null || p.costBasis === 0 ? null         : multiplyDivideRound(unrealizedPnl, 10000, p.costBasis),
      weightBp: null,
    };
  });

  const totalCost = positions.reduce((sum, p) => safeAdd(sum, p.costBasis), 0);
  const priced = positions.filter((p) => p.marketValue !== null);
  const totalValue = priced.length ? priced.reduce((sum, p) => safeAdd(sum, p.marketValue ?? 0), 0) : null;
  const totalUnrealized = totalValue === null ? null : safeAdd(totalValue, -priced.reduce((s, p) => safeAdd(s, p.costBasis), 0));

  for (const p of positions) {
    p.weightBp =
      totalValue === null || p.marketValue === null || totalValue === 0
        ? null
        : multiplyDivideRound(p.marketValue, 10000, totalValue);
  }

  return {
    positions,
    totalCost,
    totalValue,
    totalUnrealized,
    pricedCount: priced.length,
    unpricedCount: positions.length - priced.length,
  };
}

export interface CashFlow {
  cash: number | null;
  invested: number;
  returned: number;
}

export function cashBalance(transactions: Transaction[], openingCash: number, enabled: boolean): CashFlow {
  const valid = transactions.filter((t) => !t.deletedAt);
  const invested = valid
    .filter((t) => t.type === 'buy')
    .reduce((sum, t) => safeAdd(sum, transactionNet(t)), 0);
  const returned = valid
    .filter((t) => t.type === 'sell')
    .reduce((sum, t) => safeAdd(sum, transactionNet(t)), 0);
  return {
    cash: enabled ? safeAdd(safeAdd(openingCash, -invested), returned) : null,
    invested,
    returned,
  };
}

/** Sum of realized P&L for sell executions between two dates (inclusive). */
export function realizedBetween(ledger: Ledger, from: string | null, to: string | null): number {
  return ledger.sells
    .filter((s) => (from ? s.date >= from : true) && (to ? s.date <= to : true))
    .reduce((sum, s) => safeAdd(sum, s.realizedPnl), 0);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return dayNumberFromIso(toIso) - dayNumberFromIso(fromIso);
}
