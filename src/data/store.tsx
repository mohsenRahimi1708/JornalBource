import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { buildLedger, buildPortfolio, cashBalance } from '../domain/engine';
import type { Ledger, PortfolioView } from '../domain/engine';
import { buildSummary } from '../domain/analytics';
import type { Summary } from '../domain/analytics';
import { formatBp, formatNumber, formatToman, type DigitMode } from '../core/money';
import { formatJalali, formatJalaliLong, todayIso } from '../core/jalali';
import { loadDatabase, saveDatabase } from './storage';
import { emptyDatabase, uid } from '../domain/types';
import type { Database, Instrument, JournalEntry, PriceSnapshot, Settings, Transaction } from '../domain/types';

export interface Formatters {
  n: (value: number) => string;
  toman: (value: number) => string;
  bp: (value: number | null) => string;
  date: (iso: string) => string;
  dateLong: (iso: string) => string;
  digits: DigitMode;
  today: string;
}

export interface Store {
  db: Database;
  ready: boolean;
  ledger: Ledger;
  portfolio: PortfolioView;
  summary: Summary;
  cash: { cash: number | null; invested: number; returned: number };
  symbolOf: (instrumentId: string) => string;
  fmt: Formatters;
  update: (fn: (draft: Database) => void) => void;
  reset: () => void;
  replaceAll: (db: Database) => void;
  addInstrument: (input: Omit<Instrument, 'id' | 'createdAt' | 'updatedAt'>) => Instrument;
  saveTransaction: (tx: Transaction) => void;
  removeTransaction: (id: string) => void;
  addPrice: (instrumentId: string, price: number, date?: string) => void;
  saveJournal: (entry: JournalEntry) => void;
  removeJournal: (id: string) => void;
  saveSettings: (patch: Partial<Settings>) => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(() => emptyDatabase());
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    loadDatabase().then((loaded) => {
      if (!alive) return;
      setDb(loaded);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void saveDatabase(db);
    }, 250);
    return () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    };
  }, [db, ready]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (dark: boolean) => root.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (db.settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const listener = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
    apply(db.settings.theme === 'dark');
  }, [db.settings.theme]);

  const derived = useMemo(() => {
    const ledger = buildLedger(db.transactions, db.settings.costMethod);
    const latestPrices = new Map<string, { price: number; date: string }>();
    for (const p of [...db.prices].sort((a, b) => (a.recordedAt < b.recordedAt ? -1 : 1))) {
      latestPrices.set(p.instrumentId, { price: p.price, date: p.recordedAt });
    }
    const portfolio = buildPortfolio(ledger, latestPrices);
    const realized = ledger.sells.reduce((sum, s) => sum + s.realizedPnl, 0);
    const symbolOf = (instrumentId: string) =>
      db.instruments.find((i) => i.id === instrumentId)?.symbol ?? 'نماد حذف‌شده';
    const summary = buildSummary(ledger, portfolio.positions, db.transactions, realized, symbolOf);
    const cash = cashBalance(db.transactions, db.settings.openingCash, db.settings.cashEnabled);
    return { ledger, portfolio, summary, cash, symbolOf };
  }, [db.transactions, db.prices, db.instruments, db.settings.costMethod, db.settings.cashEnabled, db.settings.openingCash]);

  const today = todayIso();
  const digits = db.settings.digits;
  const fmt: Formatters = useMemo(
    () => ({
      n: (v: number) => formatNumber(v, digits),
      toman: (v: number) => formatToman(v, digits),
      bp: (v: number | null) => (v === null ? '—' : formatBp(v, digits)),
      date: (iso: string) => (iso ? formatJalali(iso) : '—'),
      dateLong: (iso: string) => (iso ? formatJalaliLong(iso) : '—'),
      digits,
      today,
    }),
    [digits, today],
  );

  const value: Store = {
    db,
    ready,
    ...derived,
    fmt,
    update: (fn) => setDb((prev) => {
      const draft: Database = JSON.parse(JSON.stringify(prev)) as Database;
      fn(draft);
      return draft;
    }),
    reset: () => setDb(emptyDatabase()),
    replaceAll: (next) => setDb(next),
    addInstrument: (input) => {
      const now = new Date().toISOString();
      const instrument: Instrument = { ...input, id: uid('inst'), createdAt: now, updatedAt: now };
      setDb((prev) => ({ ...prev, instruments: [...prev.instruments, instrument] }));
      return instrument;
    },
    saveTransaction: (tx) =>
      setDb((prev) => {
        const exists = prev.transactions.some((t) => t.id === tx.id);
        return {
          ...prev,
          transactions: exists
            ? prev.transactions.map((t) => (t.id === tx.id ? tx : t))
            : [...prev.transactions, tx],
        };
      }),
    removeTransaction: (id) =>
      setDb((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      })),
    addPrice: (instrumentId, price, date) =>
      setDb((prev) => {
        const snapshot: PriceSnapshot = {
          id: uid('price'),
          instrumentId,
          price,
          recordedAt: date ?? todayIso(),
          source: 'manual',
        };
        return { ...prev, prices: [...prev.prices, snapshot] };
      }),
    saveJournal: (entry) =>
      setDb((prev) => {
        const exists = prev.journal.some((j) => j.id === entry.id);
        return {
          ...prev,
          journal: exists ? prev.journal.map((j) => (j.id === entry.id ? entry : j)) : [...prev.journal, entry],
        };
      }),
    removeJournal: (id) => setDb((prev) => ({ ...prev, journal: prev.journal.filter((j) => j.id !== id) })),
    saveSettings: (patch) =>
      setDb((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } })),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
