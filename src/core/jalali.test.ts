import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  formatJalali,
  fromJalali,
  isDefaultTradingDay,
  jalaliMonthDays,
  jalaliMonthKey,
  isValidIso,
  parseJalali,
  toJalali,
  weekStart,
  weekdayIndex,
} from './jalali';

describe('jalali conversion', () => {
  it('converts a known date', () => {
    expect(toJalali('2026-12-14')).toEqual({ jy: 1405, jm: 9, jd: 23 });
  });

  it('converts Nowruz boundaries', () => {
    expect(toJalali('2026-03-21')).toEqual({ jy: 1405, jm: 1, jd: 1 });
    expect(toJalali('2026-03-20')).toEqual({ jy: 1404, jm: 12, jd: 29 });
  });

  it('round-trips a range of dates', () => {
    for (let i = 0; i < 400; i += 7) {
      const iso = addDays('2023-01-01', i);
      const j = toJalali(iso);
      expect(fromJalali(j)).toBe(iso);
    }
  });

  it('formats as JY/JM/JD with Latin digits', () => {
    expect(formatJalali('2026-12-14')).toBe('1405/09/23');
  });

  it('parses Persian digits', () => {
    expect(parseJalali('۱۴۰۵/۰۹/۲۳')).toBe('2026-12-14');
    expect(parseJalali('1405-9-23')).toBe('2026-12-14');
  });

  it('rejects impossible days', () => {
    expect(parseJalali('1405/12/30')).toBeNull();
    expect(parseJalali('1405/13/01')).toBeNull();
    expect(parseJalali('hello')).toBeNull();
  });

  it('listing a month gives its length', () => {
    expect(jalaliMonthDays(1405, 1)).toHaveLength(31);
    expect(jalaliMonthDays(1405, 12)).toHaveLength(29);
    expect(jalaliMonthDays(1403, 12)).toHaveLength(30);
  });
});

describe('trading week', () => {
  it('marks Saturday..Wednesday as trading days', () => {
    // 2026-12-19 is a Saturday
    expect(weekdayIndex('2026-12-19')).toBe(0);
    expect(isDefaultTradingDay('2026-12-19')).toBe(true);
    expect(isDefaultTradingDay('2026-12-23')).toBe(true); // Wednesday
    expect(isDefaultTradingDay('2026-12-24')).toBe(false); // Thursday
    expect(isDefaultTradingDay('2026-12-25')).toBe(false); // Friday
  });

  it('honours holidays and extra trading days', () => {
    expect(isDefaultTradingDay('2026-12-19', ['2026-12-19'])).toBe(false);
    expect(isDefaultTradingDay('2026-12-25', [], ['2026-12-25'])).toBe(true);
  });

  it('finds the Saturday that starts the week', () => {
    expect(weekStart('2026-12-19')).toBe('2026-12-19');
    expect(weekStart('2026-12-25')).toBe('2026-12-19');
  });
});

describe('date arithmetic', () => {
  it('adds and subtracts days across a Jalali year change', () => {
    expect(addDays('2026-03-20', 1)).toBe('2026-03-21');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('computes differences', () => {
    expect(diffDays('2026-03-01', '2026-03-31')).toBe(30);
    expect(diffDays('2026-03-31', '2026-03-01')).toBe(-30);
  });

  it('accepts only real ISO dates', () => {
    expect(isValidIso('2026-02-28')).toBe(true);
    expect(isValidIso('2026-02-30')).toBe(false);
    expect(isValidIso('2026-2-3')).toBe(false);
  });

  it('builds month keys', () => {
    expect(jalaliMonthKey('2026-12-14')).toBe('1405-09');
    expect(jalaliMonthKey('2026-12-22')).toBe('1405-10');
  });
});
