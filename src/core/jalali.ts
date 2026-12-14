/**
 * Jalali (Solar Hijri) calendar utilities.
 * Conversion algorithm follows the well-known jalaali-js break table.
 * All day arithmetic uses UTC day numbers so daylight saving never shifts a date.
 */

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

const idiv = (a: number, b: number): number => Math.trunc(a / b);
const tmod = (a: number, b: number): number => a - idiv(a, b) * b;

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

interface JalCal {
  leap: number;
  march: number;
}

function jalCal(jy: number): JalCal {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jump = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) {
    throw new RangeError(`Jalali year out of supported range: ${jy}`);
  }
  for (let i = 1; i < bl; i += 1) {
    const jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ += idiv(jump, 33) * 8 + idiv(tmod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ += idiv(n, 33) * 8 + idiv(tmod(n, 33) + 3, 4);
  if (tmod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = idiv(gy, 4) - idiv((idiv(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + idiv(jump + 4, 33) * 33;
  let leap = tmod(tmod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, march };
}

/** Gregorian date -> Julian day number. */
export function g2d(gy: number, gm: number, gd: number): number {
  let d =
    idiv((gy + idiv(gm - 8, 6) + 100100) * 1461, 4) +
    idiv(153 * tmod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - idiv(idiv(gy + 100100 + idiv(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

/** Julian day number -> Gregorian date. */
export function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + idiv(idiv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = idiv(tmod(j, 1461), 4) * 5 + 308;
  const gd = idiv(tmod(i, 153), 5) + 1;
  const gm = tmod(idiv(i, 153), 12) + 1;
  const gy = idiv(j, 1461) - 100100 + idiv(8 - gm, 6);
  return { gy, gm, gd };
}

export function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(jy + 621, 3, r.march) + (jm - 1) * 31 - idiv(jm, 7) * (jm - 7) + jd - 1;
}

export function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).gy;
  const jy0 = gy - 621;
  const r = jalCal(jy0);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  let jy = jy0;
  if (k >= 0) {
    if (k <= 185) {
      return { jy, jm: 1 + idiv(k, 31), jd: tmod(k, 31) + 1 };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + idiv(k, 30), jd: tmod(k, 30) + 1 };
}

export function isLeapJalaliYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaliYear(jy) ? 30 : 29;
}

/** ISO date 'YYYY-MM-DD' (Gregorian) -> day number. */
export function dayNumberFromIso(iso: string): number {
  const [gy, gm, gd] = iso.split('-').map(Number);
  return g2d(gy, gm, gd);
}

/** Day number -> ISO date 'YYYY-MM-DD'. */
export function isoFromDayNumber(day: number): string {
  const { gy, gm, gd } = d2g(day);
  return `${pad(gy, 4)}-${pad(gm, 2)}-${pad(gd, 2)}`;
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}

export function toJalali(iso: string): JalaliDate {
  return d2j(dayNumberFromIso(iso));
}

export function fromJalali(j: JalaliDate): string {
  return isoFromDayNumber(j2d(j.jy, j.jm, j.jd));
}

export function addDays(iso: string, days: number): string {
  return isoFromDayNumber(dayNumberFromIso(iso) + days);
}

export const WEEKDAYS = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
] as const;

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

/** 0 = Saturday ... 6 = Friday */
export function weekdayIndex(iso: string): number {
  const [gy, gm, gd] = iso.split('-').map(Number);
  const jsDay = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay(); // 0=Sunday
  return (jsDay + 1) % 7;
}

export function weekdayName(iso: string): string {
  return WEEKDAYS[weekdayIndex(iso)];
}

/**
 * Iranian trading week: Saturday..Wednesday trade, Thursday and Friday are closed
 * unless the user marks the day as an exceptional trading day.
 */
export function isDefaultTradingDay(iso: string, holidays: string[] = [], extraTrading: string[] = []): boolean {
  if (extraTrading.includes(iso)) return true;
  if (holidays.includes(iso)) return false;
  const wd = weekdayIndex(iso);
  return wd <= 4; // Saturday..Wednesday
}

/** ISO date of the Saturday that starts the week of `iso`. */
export function weekStart(iso: string): string {
  return addDays(iso, -weekdayIndex(iso));
}

/** Jalali month key 'JY-JM' e.g. '1405-09' */
export function jalaliMonthKey(iso: string): string {
  const j = toJalali(iso);
  return `${j.jy}-${pad(j.jm, 2)}`;
}

export function jalaliYear(iso: string): number {
  return toJalali(iso).jy;
}

/** '۱۴۰۵/۰۹/۲۳' style text with the requested digit mode. */
export function formatJalali(iso: string): string {
  const j = toJalali(iso);
  return `${j.jy}/${pad(j.jm, 2)}/${pad(j.jd, 2)}`;
}

export function formatJalaliLong(iso: string): string {
  const j = toJalali(iso);
  return `${weekdayName(iso)} ${j.jd} ${JALALI_MONTHS[j.jm - 1]} ${j.jy}`;
}

/** Convert '۱۴۰۵/۰۹/۲۳' (or with '-' and Latin digits) to ISO Gregorian, or null. */
export function parseJalali(text: string): string | null {
  const normalized = text
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]+/g, '-')
    .replace(/^-|-$/g, '');
  const parts = normalized.split('-').filter(Boolean);
  if (parts.length !== 3) return null;
  const [jy, jm, jd] = parts.map(Number);
  if (!jy || !jm || !jd) return null;
  if (jy < 1200 || jy > 1700) return null;
  if (jm < 1 || jm > 12) return null;
  if (jd < 1 || jd > jalaliMonthLength(jy, jm)) return null;
  return fromJalali({ jy, jm, jd });
}

/** Today's date on the user's machine, as ISO 'YYYY-MM-DD'. */
export function todayIso(): string {
  const now = new Date();
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1, 2)}-${pad(now.getDate(), 2)}`;
}

export function nowTime(): string {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** Valid ISO calendar date check. */
export function isValidIso(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [gy, gm, gd] = iso.split('-').map(Number);
  if (gm < 1 || gm > 12 || gd < 1) return false;
  const days = new Date(Date.UTC(gy, gm, 0)).getUTCDate();
  return gd <= days;
}

export function diffDays(fromIso: string, toIso: string): number {
  return dayNumberFromIso(toIso) - dayNumberFromIso(fromIso);
}

/** All day ISO strings for a Jalali month, in order. */
export function jalaliMonthDays(jy: number, jm: number): string[] {
  const out: string[] = [];
  const len = jalaliMonthLength(jy, jm);
  const firstDay = j2d(jy, jm, 1);
  for (let i = 0; i < len; i += 1) out.push(isoFromDayNumber(firstDay + i));
  return out;
}
