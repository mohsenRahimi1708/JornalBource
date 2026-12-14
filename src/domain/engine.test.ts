import { describe, expect, it } from 'vitest';
import { buildLedger, buildPortfolio, cashBalance, transactionNet } from './engine';
import type { Transaction } from './types';

let seq = 0;
function tx(partial: Partial<Transaction> & Pick<Transaction, 'type' | 'quantity' | 'unitPrice'>): Transaction {
  seq += 1;
  const date = partial.date ?? '2026-01-10';
  return {
    id: `tx-${seq}`,
    instrumentId: partial.instrumentId ?? 'inst-1',
    date,
    fees: partial.fees ?? 0,
    createdAt: `2026-01-01T00:00:${String(seq).padStart(2, '0')}Z`,
    updatedAt: `2026-01-01T00:00:${String(seq).padStart(2, '0')}Z`,
    ...partial,
  } as Transaction;
}

describe('weighted average', () => {
  it('computes realized P&L on a full sale', () => {
    const txs = [
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
      tx({ type: 'sell', quantity: 100, unitPrice: 1200, date: '2026-01-20' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.sells).toHaveLength(1);
    expect(ledger.sells[0].costBasis).toBe(100_000);
    expect(ledger.sells[0].realizedPnl).toBe(20_000);
    expect(ledger.sells[0].returnBp).toBe(2000);
    expect(ledger.positions).toHaveLength(0);
    expect(ledger.cycles).toHaveLength(1);
    expect(ledger.cycles[0].holdingDays).toBe(10);
  });

  it('averages two purchases and handles a partial sale', () => {
    const txs = [
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
      tx({ type: 'buy', quantity: 100, unitPrice: 2000, date: '2026-01-11' }),
      tx({ type: 'sell', quantity: 100, unitPrice: 2000, date: '2026-01-20' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.sells[0].costBasis).toBe(150_000);
    expect(ledger.sells[0].realizedPnl).toBe(50_000);
    // one open position remains with the rest of the average cost
    expect(ledger.positions).toHaveLength(1);
    expect(ledger.positions[0].quantity).toBe(100);
    expect(ledger.positions[0].costBasis).toBe(150_000);
    expect(ledger.cycles).toHaveLength(0);
  });

  it('includes fees in the cost and subtracts them from proceeds', () => {
    const txs = [
      tx({ type: 'buy', quantity: 10, unitPrice: 1000, fees: 100, date: '2026-01-10' }),
      tx({ type: 'sell', quantity: 10, unitPrice: 1100, fees: 100, date: '2026-01-12' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.sells[0].costBasis).toBe(10_100);
    expect(ledger.sells[0].net).toBe(10_900);
    expect(ledger.sells[0].realizedPnl).toBe(800);
  });

  it('leaves no rounding residue on a full exit', () => {
    const txs = [
      tx({ type: 'buy', quantity: 3, unitPrice: 1000, fees: 1 }),
      tx({ type: 'sell', quantity: 1, unitPrice: 1500 }),
      tx({ type: 'sell', quantity: 1, unitPrice: 1500 }),
      tx({ type: 'sell', quantity: 1, unitPrice: 1500 }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.positions).toHaveLength(0);
    expect(ledger.cycles[0].costBasis).toBe(3001);
    expect(ledger.cycles[0].proceeds).toBe(4500);
    expect(ledger.cycles[0].realizedPnl).toBe(1499);
  });

  it('counts one cycle per position, not one per sale', () => {
    const txs = [
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
      tx({ type: 'sell', quantity: 50, unitPrice: 1100, date: '2026-01-12' }),
      tx({ type: 'sell', quantity: 50, unitPrice: 1200, date: '2026-01-14' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.sells).toHaveLength(2);
    expect(ledger.cycles).toHaveLength(1);
    expect(ledger.cycles[0].realizedPnl).toBe(5_000 + 10_000);
    expect(ledger.cycles[0].sellIds).toHaveLength(2);
  });
});

describe('FIFO', () => {
  it('consumes the oldest lot first', () => {
    const txs = [
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
      tx({ type: 'buy', quantity: 100, unitPrice: 2000, date: '2026-01-11' }),
      tx({ type: 'sell', quantity: 100, unitPrice: 2000, date: '2026-01-20' }),
    ];
    const fifo = buildLedger(txs, 'fifo');
    const average = buildLedger(txs, 'average');
    expect(fifo.sells[0].costBasis).toBe(100_000);
    expect(fifo.sells[0].realizedPnl).toBe(100_000);
    expect(average.sells[0].costBasis).toBe(150_000);
    expect(fifo.positions[0].costBasis).toBe(200_000);
  });

  it('splits a sale across two lots', () => {
    const txs = [
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
      tx({ type: 'buy', quantity: 100, unitPrice: 2000, date: '2026-01-11' }),
      tx({ type: 'sell', quantity: 150, unitPrice: 2500, date: '2026-01-20' }),
    ];
    const fifo = buildLedger(txs, 'fifo');
    expect(fifo.sells[0].costBasis).toBe(200_000);
    expect(fifo.sells[0].allocations).toHaveLength(2);
  });
});

describe('guards', () => {
  it('reports and ignores an oversell without silently reducing its quantity', () => {
    const txs = [
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
      tx({ type: 'sell', quantity: 150, unitPrice: 1200, date: '2026-01-12' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.issues).toHaveLength(1);
    expect(ledger.issues[0].kind).toBe('oversell');
    expect(ledger.sells).toHaveLength(0);
    expect(ledger.positions[0].quantity).toBe(100);
  });

  it('ignores a sale with no stock', () => {
    const txs = [tx({ type: 'sell', quantity: 10, unitPrice: 1000, date: '2026-01-12' })];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.sells).toHaveLength(0);
    expect(ledger.issues).toHaveLength(1);
  });

  it('sorts out-of-order input by date and time', () => {
    const txs = [
      tx({ type: 'sell', quantity: 100, unitPrice: 1200, date: '2026-01-20' }),
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.sells).toHaveLength(1);
    expect(ledger.sells[0].realizedPnl).toBe(20_000);
  });

  it('ignores soft-deleted transactions', () => {
    const txs = [
      tx({ type: 'buy', quantity: 100, unitPrice: 1000, date: '2026-01-10' }),
      tx({ type: 'buy', quantity: 100, unitPrice: 5000, date: '2026-01-11', deletedAt: '2026-01-12T00:00:00Z' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.positions[0].costBasis).toBe(100_000);
  });

  it('keeps instruments separate', () => {
    const txs = [
      tx({ type: 'buy', quantity: 10, unitPrice: 1000, instrumentId: 'a' }),
      tx({ type: 'buy', quantity: 10, unitPrice: 2000, instrumentId: 'b' }),
      tx({ type: 'sell', quantity: 10, unitPrice: 3000, instrumentId: 'b' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.positions).toHaveLength(1);
    expect(ledger.positions[0].instrumentId).toBe('a');
    expect(ledger.sells[0].instrumentId).toBe('b');
  });

  it('handles large amounts without precision loss', () => {
    const txs = [
      tx({ type: 'buy', quantity: 1_000_000, unitPrice: 9_000_000 }),
      tx({ type: 'sell', quantity: 1_000_000, unitPrice: 10_000_000 }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.sells[0].realizedPnl).toBe(1_000_000_000_000);
  });

  it('rejects an overflowing transaction without partially changing the position', () => {
    const txs = [
      tx({ type: 'buy', quantity: 1, unitPrice: Number.MAX_SAFE_INTEGER, date: '2026-01-10' }),
      tx({ type: 'buy', quantity: 1, unitPrice: 1, date: '2026-01-11' }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.issues).toHaveLength(1);
    expect(ledger.issues[0].kind).toBe('invalid');
    expect(ledger.positions).toHaveLength(1);
    expect(ledger.positions[0].quantity).toBe(1);
    expect(ledger.positions[0].costBasis).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('records a break-even exit', () => {
    const txs = [
      tx({ type: 'buy', quantity: 10, unitPrice: 1000 }),
      tx({ type: 'sell', quantity: 10, unitPrice: 1000 }),
    ];
    const ledger = buildLedger(txs, 'average');
    expect(ledger.cycles[0].realizedPnl).toBe(0);
    expect(ledger.cycles[0].returnBp).toBe(0);
  });
});

describe('portfolio', () => {
  it('gives null values when no price is known', () => {
    const ledger = buildLedger([tx({ type: 'buy', quantity: 10, unitPrice: 1000 })], 'average');
    const portfolio = buildPortfolio(ledger, new Map());
    expect(portfolio.totalValue).toBeNull();
    expect(portfolio.positions[0].unrealizedPnl).toBeNull();
    expect(portfolio.totalCost).toBe(10_000);
    expect(portfolio.unpricedCount).toBe(1);
  });

  it('computes unrealized P&L and weight', () => {
    const ledger = buildLedger(
      [
        tx({ type: 'buy', quantity: 10, unitPrice: 1000, instrumentId: 'a' }),
        tx({ type: 'buy', quantity: 5, unitPrice: 2000, instrumentId: 'b' }),
      ],
      'average',
    );
    const portfolio = buildPortfolio(
      ledger,
      new Map([
        ['a', { price: 1500, date: '2026-01-20' }],
        ['b', { price: 2000, date: '2026-01-20' }],
      ]),
    );
    expect(portfolio.totalValue).toBe(25_000);
    expect(portfolio.totalUnrealized).toBe(5_000);
    expect(portfolio.positions.find((p) => p.instrumentId === 'a')?.weightBp).toBe(6000);
  });
});

describe('cash', () => {
  it('is hidden when disabled', () => {
    const txs = [tx({ type: 'buy', quantity: 10, unitPrice: 1000, fees: 100 })];
    expect(cashBalance(txs, 100_000, false).cash).toBeNull();
    expect(cashBalance(txs, 100_000, true).cash).toBe(89_900);
  });

  it('adds sale proceeds', () => {
    const txs = [
      tx({ type: 'buy', quantity: 10, unitPrice: 1000, fees: 100 }),
      tx({ type: 'sell', quantity: 10, unitPrice: 1200, fees: 100 }),
    ];
    const flow = cashBalance(txs, 100_000, true);
    expect(flow.invested).toBe(10_100);
    expect(flow.returned).toBe(11_900);
    expect(flow.cash).toBe(101_800);
  });

  it('nets a transaction with fees', () => {
    expect(transactionNet(tx({ type: 'buy', quantity: 10, unitPrice: 1000, fees: 50 }))).toBe(10_050);
    expect(transactionNet(tx({ type: 'sell', quantity: 10, unitPrice: 1000, fees: 50 }))).toBe(9_950);
  });
});
