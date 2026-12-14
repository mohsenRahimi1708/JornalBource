/**
 * Analytics. Every figure derives from the ledger (executions -> positions).
 *
 * Definitions used across the app:
 *  - "completed trade" (معامله بسته‌شده) = one position cycle: from the first
 *    purchase that opens a position to the sale that brings its quantity to
 *    zero. Partial sales are NOT counted as separate trades.
 *  - "execution" (اجرا) = one buy or sell transaction record.
 */
import { formatJalali, jalaliMonthKey, jalaliYear, toJalali, JALALI_MONTHS, weekStart } from '../core/jalali';
import { multiplyDivideRound, roundDiv, safeAdd } from '../core/money';
import type { Cycle, Ledger, PositionView, SellRecord } from './engine';
import { type EmotionId, type Strategy, type Transaction, EMOTIONS, emotionLabel } from './types';

export interface Performance {
  trades: number;
  wins: number;
  losses: number;
  breakEven: number;
  winRateBp: number | null;
  grossProfit: number;
  grossLoss: number;
  netPnl: number;
  profitFactorBp: number | null;
  avgWin: number;
  avgLoss: number;
  maxConsecutiveWins: number;
  maxConsecutiveLosses: number;
  expectancy: number;
  best: Cycle | null;
  worst: Cycle | null;
  avgHoldingDays: number | null;
  maxDrawdown: number;
  maxDrawdownBp: number | null;
  cumulative: number[];
}

export function computePerformance(cycles: Cycle[]): Performance {
  const sorted = cycles.slice().sort((a, b) => (a.closeDate < b.closeDate ? -1 : a.closeDate > b.closeDate ? 1 : 0));
  let grossProfit = 0;
  let grossLoss = 0;
  let wins = 0;
  let losses = 0;
  let breakEven = 0;
  let best: Cycle | null = null;
  let worst: Cycle | null = null;
  let holdingSum = 0;
  let holdingCount = 0;

  for (const c of sorted) {
    if (c.realizedPnl > 0) {
      wins += 1;
      grossProfit = safeAdd(grossProfit, c.realizedPnl);
    } else if (c.realizedPnl < 0) {
      losses += 1;
      grossLoss = safeAdd(grossLoss, -c.realizedPnl);
    } else {
      breakEven += 1;
    }
    if (!best || c.realizedPnl > best.realizedPnl) best = c;
    if (!worst || c.realizedPnl < worst.realizedPnl) worst = c;
    if (c.holdingDays >= 0) {
      holdingSum = safeAdd(holdingSum, c.holdingDays);
      holdingCount += 1;
    }
  }

  let runWin = 0;
  let runLoss = 0;
  let maxWin = 0;
  let maxLoss = 0;
  for (const c of sorted) {
    if (c.realizedPnl > 0) {
      runWin += 1;
      runLoss = 0;
      maxWin = Math.max(maxWin, runWin);
    } else if (c.realizedPnl < 0) {
      runLoss += 1;
      runWin = 0;
      maxLoss = Math.max(maxLoss, runLoss);
    } else {
      runWin = 0;
      runLoss = 0;
    }
  }

  const cumulative: number[] = [];
  let running = 0;
  let peak = 0;
  let maxDrawdown = 0;
  let maxDrawdownBp: number | null = null;
  for (const c of sorted) {
    running = safeAdd(running, c.realizedPnl);
    cumulative.push(running);
    if (running > peak) {
      peak = running;
    } else {
      const dd = safeAdd(peak, -running);
      if (dd > maxDrawdown) maxDrawdown = dd;
      if (peak > 0) {
        const bp = multiplyDivideRound(dd, 10000, peak);
        if (maxDrawdownBp === null || bp > maxDrawdownBp) maxDrawdownBp = bp;
      }
    }
  }

  const trades = sorted.length;
  const netPnl = safeAdd(grossProfit, -grossLoss);

  return {
    trades,
    wins,
    losses,
    breakEven,
    winRateBp: trades ? multiplyDivideRound(wins, 10000, trades) : null,
    grossProfit,
    grossLoss,
    netPnl,
    profitFactorBp: grossLoss > 0 ? multiplyDivideRound(grossProfit, 10000, grossLoss) : null,
    avgWin: wins ? roundDiv(grossProfit, wins) : 0,
    avgLoss: losses ? roundDiv(grossLoss, losses) : 0,
    maxConsecutiveWins: maxWin,
    maxConsecutiveLosses: maxLoss,
    expectancy: trades ? roundDiv(netPnl, trades) : 0,
    best,
    worst,
    avgHoldingDays: holdingCount ? roundDiv(holdingSum, holdingCount) : null,
    maxDrawdown,
    maxDrawdownBp,
    cumulative,
  };
}

export interface MonthPoint {
  key: string;
  label: string;
  pnl: number;
  trades: number;
}

/** Realized P&L per Jalali month (only months that have activity). */
export function monthlySeries(sells: SellRecord[]): MonthPoint[] {
  const map = new Map<string, MonthPoint>();
  for (const s of sells) {
    const key = jalaliMonthKey(s.date);
    const j = toJalali(s.date);
    const point = map.get(key) ?? {
      key,
      label: `${JALALI_MONTHS[j.jm - 1]} ${j.jy}`,
      pnl: 0,
      trades: 0,
    };
    point.pnl = safeAdd(point.pnl, s.realizedPnl);
    point.trades += 1;
    map.set(key, point);
  }
  return [...map.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
}

export interface DayPoint {
  date: string;
  label: string;
  pnl: number;
}

export function dailySeries(sells: SellRecord[]): DayPoint[] {
  const map = new Map<string, DayPoint>();
  for (const s of sells) {
    const point = map.get(s.date) ?? { date: s.date, label: formatJalali(s.date), pnl: 0 };
    point.pnl = safeAdd(point.pnl, s.realizedPnl);
    map.set(s.date, point);
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

export interface SymbolStat {
  instrumentId: string;
  netPnl: number;
  trades: number;
  wins: number;
  winRateBp: number | null;
  bought: number;
  sold: number;
  avgReturnBp: number | null;
  avgHoldingDays: number | null;
  completed: number;
}

export function symbolStats(ledger: Ledger): SymbolStat[] {
  const map = new Map<string, SymbolStat>();
  const entry = (instrumentId: string): SymbolStat => {
    let s = map.get(instrumentId);
    if (!s) {
      s = {
        instrumentId,
        netPnl: 0,
        trades: 0,
        wins: 0,
        winRateBp: null,
        bought: 0,
        sold: 0,
        avgReturnBp: null,
        avgHoldingDays: null,
        completed: 0,
      };
      map.set(instrumentId, s);
    }
    return s;
  };

  for (const c of ledger.cycles) {
    const s = entry(c.instrumentId);
    s.netPnl = safeAdd(s.netPnl, c.realizedPnl);
    s.trades += 1;
    s.completed += 1;
    if (c.realizedPnl > 0) s.wins += 1;
  }
  for (const [instrumentId, total] of ledger.totals) {
    const s = entry(instrumentId);
    s.bought = safeAdd(s.bought, total.bought);
    s.sold = safeAdd(s.sold, total.sold);
  }
  for (const s of map.values()) {
    s.winRateBp = s.trades ? multiplyDivideRound(s.wins, 10000, s.trades) : null;
    const cycles = ledger.cycles.filter((c) => c.instrumentId === s.instrumentId);
    const withReturn = cycles.filter((c) => c.returnBp !== null);
    s.avgReturnBp = withReturn.length
      ? roundDiv(
          withReturn.reduce((sum, c) => safeAdd(sum, c.returnBp ?? 0), 0),
          withReturn.length,
        )
      : null;
    s.avgHoldingDays = cycles.length
      ? roundDiv(
          cycles.reduce((sum, c) => safeAdd(sum, c.holdingDays), 0),
          cycles.length,
        )
      : null;
  }
  return [...map.values()].sort((a, b) => b.netPnl - a.netPnl);
}

export interface StrategyStat {
  strategyId: string;
  name: string;
  executions: number;
  realized: number;
  wins: number;
  winRateBp: number | null;
  avgPnl: number;
}

export function strategyStats(ledger: Ledger, strategies: Strategy[], transactions: Transaction[]): StrategyStat[] {
  const txById = new Map(transactions.map((t) => [t.id, t]));
  const map = new Map<string, StrategyStat>();
  for (const s of strategies) {
    map.set(s.id, {
      strategyId: s.id,
      name: s.name,
      executions: 0,
      realized: 0,
      wins: 0,
      winRateBp: null,
      avgPnl: 0,
    });
  }
  for (const sell of ledger.sells) {
    const tx = txById.get(sell.txId);
    const strategyId = tx?.strategyId ?? null;
    if (!strategyId) continue;
    const stat =
      map.get(strategyId) ??
      {
        strategyId,
        name: strategies.find((s) => s.id === strategyId)?.name ?? 'بدون استراتژی',
        executions: 0,
        realized: 0,
        wins: 0,
        winRateBp: null,
        avgPnl: 0,
      };
    stat.executions += 1;
    stat.realized = safeAdd(stat.realized, sell.realizedPnl);
    if (sell.realizedPnl > 0) stat.wins += 1;
    map.set(strategyId, stat);
  }
  for (const stat of map.values()) {
    stat.winRateBp = stat.executions ? multiplyDivideRound(stat.wins, 10000, stat.executions) : null;
    stat.avgPnl = stat.executions ? roundDiv(stat.realized, stat.executions) : 0;
  }
  return [...map.values()].sort((a, b) => b.realized - a.realized);
}

export interface EmotionStat {
  emotion: EmotionId;
  label: string;
  count: number;
  wins: number;
  winRateBp: number | null;
  avgPnl: number;
  totalPnl: number;
  avgIntensity: number | null;
}

export interface DisciplineStats {
  sells: number;
  planned: number;
  unplanned: number;
  plannedBp: number | null;
  plannedPnl: number;
  unplannedPnl: number;
  stopFollowed: number;
  stopBroken: number;
  targetFollowed: number;
  targetBroken: number;
  fearGreedCount: number;
  avgReturnWhenPlannedBp: number | null;
  avgReturnWhenUnplannedBp: number | null;
}

export function emotionAnalytics(
  ledger: Ledger,
  transactions: Transaction[],
): { emotions: EmotionStat[]; discipline: DisciplineStats } {
  const txById = new Map(transactions.map((t) => [t.id, t]));
  const map = new Map<EmotionId, EmotionStat>();
  for (const e of EMOTIONS) {
    map.set(e.id, {
      emotion: e.id,
      label: e.label,
      count: 0,
      wins: 0,
      winRateBp: null,
      avgPnl: 0,
      totalPnl: 0,
      avgIntensity: null,
    });
  }
  const intensitySum = new Map<EmotionId, number>();
  const intensityCount = new Map<EmotionId, number>();

  let sells = 0;
  let planned = 0;
  let unplanned = 0;
  let plannedPnl = 0;
  let unplannedPnl = 0;
  let stopFollowed = 0;
  let stopBroken = 0;
  let targetFollowed = 0;
  let targetBroken = 0;
  let fearGreedCount = 0;
  let plannedReturnSum = 0;
  let plannedReturnCount = 0;
  let unplannedReturnSum = 0;
  let unplannedReturnCount = 0;

  for (const sell of ledger.sells) {
    const tx = txById.get(sell.txId);
    if (!tx) continue;
    sells += 1;
    if (tx.emotion) {
      const stat = map.get(tx.emotion);
      if (stat) {
        stat.count += 1;
        stat.totalPnl = safeAdd(stat.totalPnl, sell.realizedPnl);
        if (sell.realizedPnl > 0) stat.wins += 1;
        if (typeof tx.emotionIntensity === 'number') {
          intensitySum.set(tx.emotion, safeAdd(intensitySum.get(tx.emotion) ?? 0, tx.emotionIntensity));
          intensityCount.set(tx.emotion, (intensityCount.get(tx.emotion) ?? 0) + 1);
        }
      }
    }
    if (tx.plannedExit === true) {
      planned += 1;
      plannedPnl = safeAdd(plannedPnl, sell.realizedPnl);
      if (sell.returnBp !== null) {
        plannedReturnSum = safeAdd(plannedReturnSum, sell.returnBp);
        plannedReturnCount += 1;
      }
    } else if (tx.plannedExit === false) {
      unplanned += 1;
      unplannedPnl = safeAdd(unplannedPnl, sell.realizedPnl);
      if (sell.returnBp !== null) {
        unplannedReturnSum = safeAdd(unplannedReturnSum, sell.returnBp);
        unplannedReturnCount += 1;
      }
    }
    if (tx.followedStopLoss === 'yes') stopFollowed += 1;
    if (tx.followedStopLoss === 'no') stopBroken += 1;
    if (tx.followedTarget === 'yes') targetFollowed += 1;
    if (tx.followedTarget === 'no') targetBroken += 1;
    if (tx.fearGreedDriven === true) fearGreedCount += 1;
  }

  for (const stat of map.values()) {
    stat.winRateBp = stat.count ? multiplyDivideRound(stat.wins, 10000, stat.count) : null;
    stat.avgPnl = stat.count ? roundDiv(stat.totalPnl, stat.count) : 0;
    const ic = intensityCount.get(stat.emotion) ?? 0;
    stat.avgIntensity = ic ? roundDiv(intensitySum.get(stat.emotion) ?? 0, ic) : null;
  }

  const emotions = [...map.values()]
    .filter((e) => e.count > 0)
    .sort((a, b) => b.count - a.count);

  const discipline: DisciplineStats = {
    sells,
    planned,
    unplanned,
    plannedBp: planned + unplanned ? multiplyDivideRound(planned, 10000, planned + unplanned) : null,
    plannedPnl,
    unplannedPnl,
    stopFollowed,
    stopBroken,
    targetFollowed,
    targetBroken,
    fearGreedCount,
    avgReturnWhenPlannedBp: plannedReturnCount ? roundDiv(plannedReturnSum, plannedReturnCount) : null,
    avgReturnWhenUnplannedBp: unplannedReturnCount ? roundDiv(unplannedReturnSum, unplannedReturnCount) : null,
  };

  return { emotions, discipline };
}

export interface Insight {
  id: string;
  text: string;
  sample: number;
  tone: 'good' | 'bad' | 'neutral';
}

/**
 * Rule-based observations. Each one needs at least `minSample` data points so a
 * single trade cannot create a story.
 */
export function buildInsights(
  ledger: Ledger,
  transactions: Transaction[],
  minSample = 3,
): Insight[] {
  const out: Insight[] = [];
  const { emotions, discipline } = emotionAnalytics(ledger, transactions);
  const perf = computePerformance(ledger.cycles);

  if (discipline.planned + discipline.unplanned >= minSample) {
    if (discipline.planned > 0 && discipline.unplanned > 0) {
      const plannedAvg = roundDiv(discipline.plannedPnl, discipline.planned);
      const unplannedAvg = roundDiv(discipline.unplannedPnl, discipline.unplanned);
      if (plannedAvg > unplannedAvg) {
        out.push({
          id: 'planned-better',
          text: `خروج‌های برنامه‌ریزی‌شده به‌طور میانگین ${'سود بهتری'} داشتند: میانگین ${'برنامه‌ریزی‌شده'} در مقابل خروج بدون برنامه.`,
          sample: discipline.planned + discipline.unplanned,
          tone: 'good',
        });
      } else if (unplannedAvg > plannedAvg) {
        out.push({
          id: 'unplanned-better',
          text: 'خروج‌های بدون برنامه در داده‌های شما میانگین بهتری داشتند؛ برنامه معاملاتی را بازبینی کنید.',
          sample: discipline.planned + discipline.unplanned,
          tone: 'neutral',
        });
      }
    }
  }

  if (discipline.stopBroken >= minSample && discipline.stopBroken > discipline.stopFollowed) {
    out.push({
      id: 'stop-loss',
      text: `در ${discipline.stopBroken} خروج، حد ضرر رعایت نشد. بزرگ‌ترین زیان‌ها معمولاً در همین گروه هستند.`,
      sample: discipline.stopFollowed + discipline.stopBroken,
      tone: 'bad',
    });
  }

  const fear = emotions.find((e) => e.emotion === 'fear');
  const calm = emotions.find((e) => e.emotion === 'calm');
  if (fear && calm && fear.count >= minSample && calm.count >= minSample && fear.avgPnl < calm.avgPnl) {
    out.push({
      id: 'fear-vs-calm',
      text: 'فروش در حالت ترس میانگین نتیجه ضعیف‌تری از فروش در آرامش داشته است.',
      sample: fear.count + calm.count,
      tone: 'bad',
    });
  }

  const worst = perf.worst;
  if (worst && perf.trades >= minSample && worst.realizedPnl < 0) {
    const totalLoss = perf.grossLoss || 1;
    const share = multiplyDivideRound(Math.abs(worst.realizedPnl), 100, totalLoss);
    if (share >= 40) {
      out.push({
        id: 'single-big-loss',
        text: `یک معامله ${share}٪ از کل زیان محقق‌شده شما را ساخته است. اندازه موقعیت را بازبینی کنید.`,
        sample: perf.trades,
        tone: 'bad',
      });
    }
  }

  if (perf.trades >= minSample && perf.avgLoss > 0 && perf.avgWin > 0) {
    if (perf.avgWin < perf.avgLoss && (perf.winRateBp ?? 0) < 6000) {
      out.push({
        id: 'risk-reward',
        text: 'میانگین سود شما از میانگین زیان کمتر است و نرخ برد هم پایین است؛ نسبت سود به زیان را بهبود دهید.',
        sample: perf.trades,
        tone: 'bad',
      });
    }
  }

  if (perf.trades >= minSample && perf.maxConsecutiveLosses >= 3) {
    out.push({
      id: 'losing-streak',
      text: `${perf.maxConsecutiveLosses} معامله زیان‌ده پشت سر هم داشته‌اید. بعد از ضرر پیاپی، حجم معامله را کم کنید.`,
      sample: perf.trades,
      tone: 'neutral',
    });
  }

  return out;
}

export interface PeriodTotals {
  today: number;
  week: number;
  month: number;
  year: number;
  all: number;
}

export function periodTotals(ledger: Ledger, today: string): PeriodTotals {
  const ws = weekStart(today);
  const year = jalaliYear(today);
  const monthKey = jalaliMonthKey(today);
  const sum = (predicate: (date: string) => boolean) =>
    ledger.sells.filter((s) => predicate(s.date))    .reduce((a, s) => safeAdd(a, s.realizedPnl), 0);

  return {
    today: sum((d) => d === today),
    week: sum((d) => d >= ws && d <= today),
    month: sum((d) => jalaliMonthKey(d) === monthKey && d <= today),
    year: sum((d) => jalaliYear(d) === year && d <= today),
    all: sum(() => true),
  };
}

export interface Summary {
  realized: number;
  unrealized: number | null;
  portfolioValue: number | null;
  invested: number;
  totalPnl: number | null;
  totalReturnBp: number | null;
  perf: Performance;
  bestSymbol: string | null;
  worstSymbol: string | null;
  disciplineBp: number | null;
}

export function buildSummary(
  ledger: Ledger,
  positions: PositionView[],
  transactions: Transaction[],
  realized: number,
  symbolName: (instrumentId: string) => string,
): Summary {
  const perf = computePerformance(ledger.cycles);
  const pricedPositions = positions.filter((p) => p.unrealizedPnl !== null);
  const unrealized = pricedPositions.length
    ? pricedPositions.reduce((sum, p) => safeAdd(sum, p.unrealizedPnl ?? 0), 0)
    : null;
  const invested = positions.reduce((sum, p) => safeAdd(sum, p.costBasis), 0);
  const portfolioValue = pricesValue(positions);
  const totalPnl = unrealized === null ? null : safeAdd(realized, unrealized);
  const totalCost = safeAdd(invested, ledger.sells.reduce((sum, s) => safeAdd(sum, s.costBasis), 0));
  const totalReturnBp = totalPnl !== null && totalCost > 0 ? multiplyDivideRound(totalPnl, 10000, totalCost) : null;
  const stats = symbolStats(ledger).filter((s) => s.trades > 0);

  const { discipline } = emotionAnalytics(ledger, transactions);

  return {
    realized,
    unrealized,
    portfolioValue,
    invested,
    totalPnl,
    totalReturnBp,
    perf,
    bestSymbol: stats.length ? symbolName(stats[0].instrumentId) : null,
    worstSymbol: stats.length ? symbolName(stats[stats.length - 1].instrumentId) : null,
    disciplineBp: discipline.plannedBp,
  };
}

function pricesValue(positions: PositionView[]): number | null {
  const priced = positions.filter((p) => p.marketValue !== null);
  if (!priced.length) return null;
  return priced.reduce((sum, p) => safeAdd(sum, p.marketValue ?? 0), 0);
}

export function cycleTradeEmotion(transactions: Transaction[], cycle: Cycle): string {
  const txById = new Map(transactions.map((t) => [t.id, t]));
  const last = cycle.sellIds.length ? txById.get(cycle.sellIds[cycle.sellIds.length - 1]) : undefined;
  return emotionLabel(last?.emotion ?? null);
}
