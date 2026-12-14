/**
 * Money and number utilities.
 * Every monetary value in the app is an integer number of Toman.
 * No binary floating point is used for stored amounts; percentages are
 * stored as integer basis points (1 bp = 0.01%).
 */

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** U+066C ARABIC THOUSANDS SEPARATOR */
export const THOUSANDS_SEP = '٬';
/** U+066B ARABIC DECIMAL SEPARATOR */
export const DECIMAL_SEP = '٫';

export type DigitMode = 'fa' | 'en';

export function toPersianDigits(text: string): string {
  return text.replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function toLatinDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

function toSafeNumber(value: bigint): number {
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError('amount exceeds the safe integer range');
  }
  return Number(value);
}

function roundBigIntDiv(a: bigint, b: bigint): bigint {
  if (b === 0n) throw new RangeError('division by zero');
  const negative = (a < 0n) !== (b < 0n);
  const absA = a < 0n ? -a : a;
  const absB = b < 0n ? -b : b;
  const q = (absA * 2n + absB) / (absB * 2n);
  return negative ? -q : q;
}

/** Integer division with exact round-half-away-from-zero. */
export function roundDiv(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new RangeError('division requires safe integers');
  }
  return toSafeNumber(roundBigIntDiv(BigInt(a), BigInt(b)));
}

/** Multiply and divide exactly, then round half away from zero. */
export function multiplyDivideRound(a: number, b: number, divisor: number): number {
  if (![a, b, divisor].every(Number.isSafeInteger)) {
    throw new RangeError('calculation requires safe integers');
  }
  return toSafeNumber(roundBigIntDiv(BigInt(a) * BigInt(b), BigInt(divisor)));
}

export function groupThousands(intText: string): string {
  return intText.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEP);
}

/** Format an integer Toman amount: ۱٬۲۵۰٬۰۰۰ */
export function formatNumber(value: number, digits: DigitMode = 'fa'): string {
  const rounded = Math.round(value / 1) === 0 ? 0 : Math.round(value);
  const negative = rounded < 0;
  const text = groupThousands(String(Math.abs(rounded)));
  const withDigits = digits === 'fa' ? toPersianDigits(text) : text.replace(new RegExp(THOUSANDS_SEP, 'g'), ',');
  return `${negative ? '−' : ''}${withDigits}`;
}

/** Format with a fractional part (display only): 12.34 */
export function formatDecimal(value: number, places = 2, digits: DigitMode = 'fa'): string {
  const negative = value < 0;
  const abs = Math.abs(value);
  const fixed = abs.toFixed(places);
  const [intPart, fracPart] = fixed.split('.');
  const sep = digits === 'fa' ? DECIMAL_SEP : '.';
  const body = `${groupThousands(intPart)}${fracPart ? sep + fracPart : ''}`;
  const withDigits = digits === 'fa' ? toPersianDigits(body) : body;
  return `${negative ? '−' : ''}${withDigits}`;
}

/** ۱٬۲۵۰٬۰۰۰ تومان */
export function formatToman(value: number, digits: DigitMode = 'fa', withUnit = true): string {
  return withUnit ? `${formatNumber(value, digits)} تومان` : formatNumber(value, digits);
}

export function formatSignedToman(value: number, digits: DigitMode = 'fa'): string {
  if (value === 0) return formatToman(0, digits);
  const sign = value > 0 ? '+' : '−';
  return `${sign}${formatNumber(Math.abs(value), digits)} تومان`;
}

/** Basis points -> '۱۲٫۳۴٪' */
export function formatBp(bp: number, digits: DigitMode = 'fa', withSign = false): string {
  const pct = bp / 100;
  const body = `${formatDecimal(pct, 2, digits)}٪`;
  if (!withSign || bp === 0) return body;
  return `${bp > 0 ? '+' : ''}${body}`;
}

export function formatCount(value: number, digits: DigitMode = 'fa'): string {
  return formatNumber(value, digits);
}

/** Parse a user amount. Accepts Persian/Arabic digits, separators and spaces. */
export function parseAmount(text: string): number | null {
  return parseScaledInteger(text, 1);
}

/** Parse a decimal percentage (e.g. fee rate) into an integer scaled by `scale`. */
export function parseScaled(text: string, scale = 1000): number | null {
  return parseScaledInteger(text, scale);
}

function parseScaledInteger(text: string, scale: number): number | null {
  if (!Number.isSafeInteger(scale) || scale <= 0) return null;
  const cleaned = toLatinDigits(String(text))
    .replace(/[٬,\s\u200c]/g, '')
    .replace(new RegExp(DECIMAL_SEP, 'g'), '.')
    .replace(/[^0-9.]/g, '');
  if (!cleaned || cleaned.length > 64 || !/^\d+(?:\.\d*)?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  const denominator = 10n ** BigInt(fraction.length);
  const numerator = BigInt(whole) * denominator + BigInt(fraction || '0');
  try {
    return toSafeNumber(roundBigIntDiv(numerator * BigInt(scale), denominator));
  } catch {
    return null;
  }
}

export function formatScaled(value: number, scale = 1000, places = 3, digits: DigitMode = 'fa'): string {
  return formatDecimal(value / scale, places, digits).replace(
    digits === 'fa' ? new RegExp(`${DECIMAL_SEP}0+$`) : /\.0+$/,
    '',
  );
}

/**
 * Fee rates are stored as integer parts per million of the gross value.
 * rateMilli = 3712 means 0.3712% (37,120 Toman on 10,000,000).
 */
export interface FeeRules {
  buyCommissionMilli: number;
  sellCommissionMilli: number;
  sellTaxMilli: number;
  minFee: number;
}

export const DEFAULT_FEE_RULES: FeeRules = {
  buyCommissionMilli: 0,
  sellCommissionMilli: 0,
  sellTaxMilli: 0,
  minFee: 0,
};

/** Same preset used by many Iranian brokers; the user must confirm before applying. */
export const FEE_PRESET_IRAN: FeeRules = {
  buyCommissionMilli: 3712,
  sellCommissionMilli: 3712,
  sellTaxMilli: 5000,
  minFee: 0,
};

const RATE_DENOMINATOR = 1_000_000;

export function feeFor(gross: number, rules: FeeRules, side: 'buy' | 'sell'): number {
  if (gross <= 0) return 0;
  const milli = side === 'buy' ? rules.buyCommissionMilli : safeAdd(rules.sellCommissionMilli, rules.sellTaxMilli);
  const fee = multiplyDivideRound(gross, milli, RATE_DENOMINATOR);
  return Math.max(fee, rules.minFee);
}

export function safeMul(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new RangeError('multiplication requires safe integers');
  }
  return toSafeNumber(BigInt(a) * BigInt(b));
}

export function safeAdd(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new RangeError('addition requires safe integers');
  }
  return toSafeNumber(BigInt(a) + BigInt(b));
}
