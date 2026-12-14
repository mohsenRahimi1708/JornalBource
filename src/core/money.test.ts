import { describe, expect, it } from 'vitest';
import {
  FEE_PRESET_IRAN,
  feeFor,
  formatBp,
  formatNumber,
  formatToman,
  multiplyDivideRound,
  parseAmount,
  parseScaled,
  roundDiv,
  safeMul,
  toLatinDigits,
  toPersianDigits,
} from './money';

describe('roundDiv', () => {
  it('rounds half away from zero', () => {
    expect(roundDiv(10, 4)).toBe(3);
    expect(roundDiv(-10, 4)).toBe(-3);
    expect(roundDiv(9, 4)).toBe(2);
    expect(roundDiv(-9, 4)).toBe(-2);
    expect(roundDiv(0, 7)).toBe(0);
  });

  it('throws on zero divisor', () => {
    expect(() => roundDiv(1, 0)).toThrow(RangeError);
  });

  it('uses exact integer intermediates near the safe integer limit', () => {
    expect(roundDiv(Number.MAX_SAFE_INTEGER, 2)).toBe(4_503_599_627_370_496);
    expect(multiplyDivideRound(9_000_000_000_000_000, 2, 2)).toBe(9_000_000_000_000_000);
    expect(() => safeMul(1_000_000_000, 10_000_000)).toThrow(RangeError);
  });
});

describe('formatting', () => {
  it('groups thousands with the Arabic separator and Persian digits', () => {
    expect(formatNumber(1250000)).toBe('۱٬۲۵۰٬۰۰۰');
    expect(formatNumber(-1250, 'en')).toBe('−1,250');
    expect(formatToman(5000)).toBe('۵٬۰۰۰ تومان');
  });

  it('formats basis points as percent', () => {
    expect(formatBp(1234)).toBe('۱۲٫۳۴٪');
    expect(formatBp(-500)).toBe('−۵٫۰۰٪');
  });

  it('converts digits both ways', () => {
    expect(toPersianDigits('1405')).toBe('۱۴۰۵');
    expect(toLatinDigits('۱۴۰۵')).toBe('1405');
  });
});

describe('parsing', () => {
  it('accepts Persian digits and separators', () => {
    expect(parseAmount('۱٬۲۵۰٬۰۰۰')).toBe(1250000);
    expect(parseAmount(' 1,250,000 ')).toBe(1250000);
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('9007199254740992')).toBeNull();
  });

  it('scales decimal input', () => {
    expect(parseScaled('0.3712', 10000)).toBe(3712);
    expect(parseScaled('۱٫۵', 1000)).toBe(1500);
    expect(parseScaled('0.00005', 10000)).toBe(1);
    expect(parseScaled('1.2.3', 1000)).toBeNull();
  });
});

describe('fees', () => {
  it('returns zero when all rates are zero', () => {
    expect(feeFor(10_000_000, { buyCommissionMilli: 0, sellCommissionMilli: 0, sellTaxMilli: 0, minFee: 0 }, 'buy')).toBe(0);
  });

  it('applies the Iranian preset', () => {
    const gross = 10_000_000;
    // 0.3712% of 10,000,000 = 37,120
    expect(feeFor(gross, FEE_PRESET_IRAN, 'buy')).toBe(37120);
    // sell: 0.3712% + 0.5% = 0.8712% = 87,120
    expect(feeFor(gross, FEE_PRESET_IRAN, 'sell')).toBe(87120);
  });

  it('honours the minimum fee', () => {
    const rules = { buyCommissionMilli: 1000, sellCommissionMilli: 0, sellTaxMilli: 0, minFee: 5000 };
    expect(feeFor(1_000_000, rules, 'buy')).toBe(5000);
  });

  it('gives zero on a zero gross', () => {
    expect(feeFor(0, FEE_PRESET_IRAN, 'sell')).toBe(0);
  });
});
