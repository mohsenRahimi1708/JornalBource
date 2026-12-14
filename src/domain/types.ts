import type { FeeRules } from '../core/money';

export type TransactionType = 'buy' | 'sell';
export type CostMethod = 'average' | 'fifo';
export type Market = 'bourse' | 'farabourse' | 'other';
export type Tri = 'yes' | 'no' | 'na';
export type DigitMode = 'fa' | 'en';
export type ThemeMode = 'light' | 'dark' | 'system';

export type EmotionId =
  | 'fear'
  | 'greed'
  | 'calm'
  | 'excitement'
  | 'hurry'
  | 'confidence'
  | 'doubt'
  | 'despair'
  | 'regret'
  | 'fatigue'
  | 'discipline'
  | 'other';

export interface EmotionDef {
  id: EmotionId;
  label: string;
}

export const EMOTIONS: EmotionDef[] = [
  { id: 'fear', label: 'ترس' },
  { id: 'greed', label: 'طمع' },
  { id: 'calm', label: 'آرامش' },
  { id: 'excitement', label: 'هیجان' },
  { id: 'hurry', label: 'عجله' },
  { id: 'confidence', label: 'اعتمادبه‌نفس' },
  { id: 'doubt', label: 'تردید' },
  { id: 'despair', label: 'ناامیدی' },
  { id: 'regret', label: 'پشیمانی' },
  { id: 'fatigue', label: 'خستگی' },
  { id: 'discipline', label: 'انضباط و پایبندی به برنامه' },
  { id: 'other', label: 'سایر' },
];

export function emotionLabel(id?: EmotionId | null): string {
  if (!id) return '—';
  return EMOTIONS.find((e) => e.id === id)?.label ?? 'سایر';
}

export const MARKETS: { id: Market; label: string }[] = [
  { id: 'bourse', label: 'بورس' },
  { id: 'farabourse', label: 'فرابورس' },
  { id: 'other', label: 'سایر' },
];

export interface Instrument {
  id: string;
  symbol: string;
  companyName: string;
  market: Market;
  sector?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  instrumentId: string;
  type: TransactionType;
  /** Gregorian ISO date 'YYYY-MM-DD'; displayed as Jalali. */
  date: string;
  time?: string;
  quantity: number;
  /** Toman per share, integer. */
  unitPrice: number;
  /** Total fees in Toman, integer. */
  fees: number;
  strategyId?: string | null;
  buyReason?: string;
  sellReason?: string;
  emotion?: EmotionId | null;
  emotionIntensity?: number | null;
  plannedExit?: boolean | null;
  followedStopLoss?: Tri | null;
  followedTarget?: Tri | null;
  fearGreedDriven?: boolean | null;
  stopLoss?: number | null;
  targetPrice?: number | null;
  confidence?: number | null;
  riskLevel?: 'low' | 'medium' | 'high' | null;
  marketConditions?: string;
  technicalNote?: string;
  notes?: string;
  reflection?: string;
  lessons?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface PriceSnapshot {
  id: string;
  instrumentId: string;
  price: number;
  recordedAt: string;
  source: 'manual' | 'import';
  notes?: string;
}

export interface Strategy {
  id: string;
  name: string;
  description?: string;
  rules?: string;
  createdAt: string;
}

export type JournalType =
  | 'daily'
  | 'premarket'
  | 'postmarket'
  | 'mistake'
  | 'lesson'
  | 'weekly'
  | 'monthly';

export const JOURNAL_TYPES: { id: JournalType; label: string }[] = [
  { id: 'premarket', label: 'برنامه پیش از بازار' },
  { id: 'postmarket', label: 'بررسی پس از بازار' },
  { id: 'daily', label: 'یادداشت روزانه بازار' },
  { id: 'mistake', label: 'اشتباه معاملاتی' },
  { id: 'lesson', label: 'درس‌آموخته' },
  { id: 'weekly', label: 'مرور هفتگی' },
  { id: 'monthly', label: 'مرور ماهانه' },
];

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string;
  type: JournalType;
  instrumentId?: string | null;
  plan?: string;
  action?: string;
  followedRules?: Tri | null;
  emotion?: EmotionId | null;
  learned?: string;
  improve?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  time: string;
  enabled: boolean;
  kind: 'premarket' | 'postmarket' | 'review' | 'custom';
}

export interface CalendarMark {
  date: string;
  trading?: boolean | null;
  note?: string;
}

export interface Settings {
  digits: DigitMode;
  theme: ThemeMode;
  costMethod: CostMethod;
  fees: FeeRules;
  cashEnabled: boolean;
  openingCash: number;
  visibleKpis: string[];
  minSample: number;
  pin: string | null;
  holidays: string[];
  extraTradingDays: string[];
  remindersEnabled: boolean;
  currencyUnitNote: string;
}

export interface Database {
  version: number;
  instruments: Instrument[];
  transactions: Transaction[];
  prices: PriceSnapshot[];
  strategies: Strategy[];
  journal: JournalEntry[];
  reminders: Reminder[];
  calendarMarks: CalendarMark[];
  settings: Settings;
}

export const DEFAULT_STRATEGIES: { name: string; description: string }[] = [
  { name: 'حمایت و مقاومت', description: 'خرید روی حمایت و فروش روی مقاومت' },
  { name: 'شکست سطوح', description: 'ورود پس از شکست معتبر سطح کلیدی' },
  { name: 'پولبک', description: 'ورود در اصلاح روند صعودی' },
  { name: 'همراهی با روند', description: 'معامله در جهت روند اصلی' },
  { name: 'سرمایه‌گذاری ارزشی', description: 'خرید سهام زیر ارزش ذاتی' },
  { name: 'نوسان‌گیری', description: 'خرید و فروش کوتاه‌مدت' },
  { name: 'سرمایه‌گذاری بلندمدت', description: 'نگهداری چندماهه تا چندساله' },
];

export const KPI_DEFS: { id: string; label: string }[] = [
  { id: 'invested', label: 'سرمایه در گردش' },
  { id: 'portfolioValue', label: 'ارزش فعلی سبد' },
  { id: 'realized', label: 'سود/زیان محقق‌شده' },
  { id: 'unrealized', label: 'سود/زیان محقق‌نشده' },
  { id: 'totalPnl', label: 'سود/زیان کل' },
  { id: 'returnPct', label: 'بازدهی کل' },
  { id: 'closedTrades', label: 'معاملات بسته‌شده' },
  { id: 'winRate', label: 'نرخ برد' },
  { id: 'avgWin', label: 'میانگین سود معاملات برنده' },
  { id: 'avgLoss', label: 'میانگین زیان معاملات بازنده' },
  { id: 'bestSymbol', label: 'بهترین نماد' },
  { id: 'worstSymbol', label: 'ضعیف‌ترین نماد' },
  { id: 'cash', label: 'موجودی نقد' },
  { id: 'discipline', label: 'شاخص انضباط' },
];

export function defaultSettings(): Settings {
  return {
    digits: 'fa',
    theme: 'system',
    costMethod: 'average',
    fees: { buyCommissionMilli: 0, sellCommissionMilli: 0, sellTaxMilli: 0, minFee: 0 },
    cashEnabled: false,
    openingCash: 0,
    visibleKpis: KPI_DEFS.map((k) => k.id),
    minSample: 3,
    pin: null,
    holidays: [],
    extraTradingDays: [],
    remindersEnabled: false,
    currencyUnitNote: 'همه مبالغ به تومان است.',
  };
}

export function emptyDatabase(): Database {
  return {
    version: 1,
    instruments: [],
    transactions: [],
    prices: [],
    strategies: DEFAULT_STRATEGIES.map((s, i) => ({
      id: `strategy-${i + 1}`,
      name: s.name,
      description: s.description,
      createdAt: new Date().toISOString(),
    })),
    journal: [],
    reminders: [],
    calendarMarks: [],
    settings: defaultSettings(),
  };
}

export function uid(prefix = 'id'): string {
  const cryptoObj = globalThis.crypto as Crypto | undefined;
  if (cryptoObj && 'randomUUID' in cryptoObj) {
    return `${prefix}-${cryptoObj.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
