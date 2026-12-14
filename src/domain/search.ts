import { formatJalali } from '../core/jalali';
import { toLatinDigits } from '../core/money';
import { EMOTIONS } from './types';
import type { Instrument, Strategy, Transaction } from './types';

function normalize(value: string): string {
  return toLatinDigits(value).toLocaleLowerCase().replace(/\u200c/g, '').trim();
}

export function matchesTransactionSearch(
  transaction: Transaction,
  query: string,
  instruments: ReadonlyMap<string, Instrument>,
  strategies: ReadonlyMap<string, Strategy>,
): boolean {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;

  const instrument = instruments.get(transaction.instrumentId);
  const strategy = transaction.strategyId ? strategies.get(transaction.strategyId) : undefined;
  const emotion = transaction.emotion
    ? EMOTIONS.find((item) => item.id === transaction.emotion)?.label ?? ''
    : '';
  const type = transaction.type === 'buy' ? 'buy خرید' : 'sell فروش';
  const haystack = normalize(
    [
      transaction.date,
      formatJalali(transaction.date),
      transaction.time ?? '',
      type,
      instrument?.symbol ?? '',
      instrument?.companyName ?? '',
      instrument?.sector ?? '',
      strategy?.name ?? '',
      emotion,
      String(transaction.quantity),
      String(transaction.unitPrice),
      String(transaction.fees),
      transaction.buyReason ?? '',
      transaction.sellReason ?? '',
      transaction.notes ?? '',
      transaction.reflection ?? '',
      transaction.lessons ?? '',
      transaction.marketConditions ?? '',
      transaction.technicalNote ?? '',
    ].join(' '),
  );

  return terms.every((term) => haystack.includes(term));
}
