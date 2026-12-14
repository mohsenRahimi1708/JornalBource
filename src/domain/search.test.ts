import { describe, expect, it } from 'vitest';
import { matchesTransactionSearch } from './search';
import type { Instrument, Strategy, Transaction } from './types';

const instrument: Instrument = {
  id: 'inst-1',
  symbol: 'فولاد',
  companyName: 'فولاد مبارکه اصفهان',
  market: 'bourse',
  createdAt: '',
  updatedAt: '',
};

const strategy: Strategy = { id: 'strategy-1', name: 'شکست مقاومت', createdAt: '' };

const transaction: Transaction = {
  id: 'tx-1',
  instrumentId: instrument.id,
  type: 'sell',
  date: '2026-03-15',
  quantity: 120,
  unitPrice: 2500,
  fees: 25,
  strategyId: strategy.id,
  emotion: 'fear',
  sellReason: 'خروج طبق حد ضرر',
  notes: 'بازبینی پس از بازار',
  createdAt: '',
  updatedAt: '',
};

describe('transaction search', () => {
  const instruments = new Map([[instrument.id, instrument]]);
  const strategies = new Map([[strategy.id, strategy]]);

  it('searches company, strategy, emotion, notes, type, and Jalali date', () => {
    expect(matchesTransactionSearch(transaction, 'مبارکه شکست', instruments, strategies)).toBe(true);
    expect(matchesTransactionSearch(transaction, 'ترس خروج', instruments, strategies)).toBe(true);
    expect(matchesTransactionSearch(transaction, 'فروش ۱۴۰۴/۱۲/۲۴', instruments, strategies)).toBe(true);
  });

  it('matches numeric fields across Persian and Latin digits', () => {
    expect(matchesTransactionSearch(transaction, '۱۲۰ 2500', instruments, strategies)).toBe(true);
  });

  it('requires every search term to occur', () => {
    expect(matchesTransactionSearch(transaction, 'فولاد پیدا نشد', instruments, strategies)).toBe(false);
  });
});
