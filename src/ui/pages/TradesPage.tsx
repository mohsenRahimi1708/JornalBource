import { useMemo, useState } from 'react';
import { useStore } from '../../data/store';
import { Card, Empty, Field, Modal, Tabs } from '../components';
import { downloadText } from '../../data/storage';
import {
  feeFor,
  formatSignedToman,
  parseAmount,
  safeMul,
  toPersianDigits,
} from '../../core/money';
import { formatJalali, parseJalali, todayIso, nowTime } from '../../core/jalali';
import { EMOTIONS, MARKETS, uid } from '../../domain/types';
import type { EmotionId, Market, Transaction, TransactionType, Tri } from '../../domain/types';
import { buildLedger, transactionNet } from '../../domain/engine';
import { matchesTransactionSearch } from '../../domain/search';

type Filter = 'all' | 'buy' | 'sell';

interface TxDraft {
  id: string;
  instrumentId: string;
  type: TransactionType;
  dateText: string;
  time: string;
  quantityText: string;
  unitPriceText: string;
  feesText: string;
  autoFee: boolean;
  strategyId: string;
  reason: string;
  emotion: EmotionId | '';
  intensity: string;
  plannedExit: '' | 'yes' | 'no';
  followedStopLoss: '' | Tri;
  followedTarget: '' | Tri;
  fearGreed: boolean;
  stopLossText: string;
  targetText: string;
  notes: string;
  reflection: string;
  lessons: string;
}

function emptyDraft(instrumentId: string): TxDraft {
  return {
    id: uid('tx'),
    instrumentId,
    type: 'buy',
    dateText: formatJalali(todayIso()),
    time: nowTime(),
    quantityText: '',
    unitPriceText: '',
    feesText: '',
    autoFee: true,
    strategyId: '',
    reason: '',
    emotion: '',
    intensity: '',
    plannedExit: '',
    followedStopLoss: '',
    followedTarget: '',
    fearGreed: false,
    stopLossText: '',
    targetText: '',
    notes: '',
    reflection: '',
    lessons: '',
  };
}

function draftFrom(tx: Transaction): TxDraft {
  return {
    id: tx.id,
    instrumentId: tx.instrumentId,
    type: tx.type,
    dateText: formatJalali(tx.date),
    time: tx.time ?? '',
    quantityText: String(tx.quantity),
    unitPriceText: String(tx.unitPrice),
    feesText: String(tx.fees),
    autoFee: false,
    strategyId: tx.strategyId ?? '',
    reason: (tx.type === 'buy' ? tx.buyReason : tx.sellReason) ?? '',
    emotion: tx.emotion ?? '',
    intensity: tx.emotionIntensity ? String(tx.emotionIntensity) : '',
    plannedExit: tx.plannedExit === true ? 'yes' : tx.plannedExit === false ? 'no' : '',
    followedStopLoss: tx.followedStopLoss ?? '',
    followedTarget: tx.followedTarget ?? '',
    fearGreed: tx.fearGreedDriven === true,
    stopLossText: tx.stopLoss ? String(tx.stopLoss) : '',
    targetText: tx.targetPrice ? String(tx.targetPrice) : '',
    notes: tx.notes ?? '',
    reflection: tx.reflection ?? '',
    lessons: tx.lessons ?? '',
  };
}

function grossFromDraft(quantityText: string, priceText: string): number | null {
  const quantity = parseAmount(quantityText);
  const price = parseAmount(priceText);
  if (quantity === null || price === null) return null;
  try {
    return safeMul(quantity, price);
  } catch {
    return null;
  }
}

export function TradesPage({ autoNew = false }: { autoNew?: boolean }) {
  const { db, fmt, ledger, symbolOf, saveTransaction, removeTransaction, addInstrument } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<TxDraft | null>(() => (autoNew ? emptyDraft(db.instruments[0]?.id ?? '') : null));
  const [showInstrument, setShowInstrument] = useState(false);
  const [inst, setInst] = useState({ symbol: '', companyName: '', market: 'bourse' as Market, sector: '' });
  const [error, setError] = useState('');
  const [pageError, setPageError] = useState('');
  const instrumentsById = useMemo(() => new Map(db.instruments.map((i) => [i.id, i] as const)), [db.instruments]);
  const strategiesById = useMemo(() => new Map(db.strategies.map((s) => [s.id, s] as const)), [db.strategies]);

  const rows = useMemo(() => {
    return db.transactions
      .filter((t) => (filter === 'all' ? true : t.type === filter))
      .filter((t) => matchesTransactionSearch(t, query, instrumentsById, strategiesById))
      .slice()
      .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
  }, [db.transactions, filter, query, instrumentsById, strategiesById]);

  const sellByTx = new Map(ledger.sells.map((s) => [s.txId, s]));

  const save = () => {
    if (!draft) return;
    setError('');
    if (!draft.instrumentId) {
      setError('ابتدا نماد را انتخاب یا ثبت کنید.');
      return;
    }
    const date = parseJalali(draft.dateText);
    if (!date) {
      setError('تاریخ شمسی معتبر نیست. نمونه: ۱۴۰۵/۰۹/۲۳');
      return;
    }
    const quantity = parseAmount(draft.quantityText);
    if (!quantity || quantity <= 0) {
      setError('تعداد باید عددی بزرگ‌تر از صفر باشد.');
      return;
    }
    const unitPrice = parseAmount(draft.unitPriceText);
    if (unitPrice === null || unitPrice < 0) {
      setError('قیمت واحد معتبر نیست.');
      return;
    }
    let gross: number;
    try {
      gross = safeMul(quantity, unitPrice);
    } catch {
      setError('ارزش معامله از محدوده امن محاسباتی بیشتر است.');
      return;
    }
    if (draft.type === 'sell' && !draft.emotion) {
      setError('برای فروش، ثبت احساس الزامی است.');
      return;
    }
    const autoFee = feeFor(gross, db.settings.fees, draft.type);
    const fees = draft.autoFee ? autoFee : draft.feesText.trim() ? parseAmount(draft.feesText) : 0;
    if (fees === null) {
      setError('مبلغ کارمزد معتبر یا در محدوده مجاز نیست.');
      return;
    }
    const existing = db.transactions.find((t) => t.id === draft.id);
    const now = new Date().toISOString();
    const tx: Transaction = {
      id: draft.id,
      instrumentId: draft.instrumentId,
      type: draft.type,
      date,
      time: draft.time || undefined,
      quantity,
      unitPrice,
      fees,
      strategyId: draft.strategyId || null,
      emotion: draft.emotion || null,
      emotionIntensity: draft.intensity ? Number(draft.intensity) : null,
      plannedExit: draft.plannedExit === '' ? null : draft.plannedExit === 'yes',
      followedStopLoss: draft.followedStopLoss || null,
      followedTarget: draft.followedTarget || null,
      fearGreedDriven: draft.fearGreed,
      stopLoss: draft.stopLossText ? parseAmount(draft.stopLossText) : null,
      targetPrice: draft.targetText ? parseAmount(draft.targetText) : null,
      notes: draft.notes || undefined,
      reflection: draft.reflection || undefined,
      lessons: draft.lessons || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    if (draft.type === 'buy') tx.buyReason = draft.reason;
    else tx.sellReason = draft.reason;

    const candidateTransactions = [...db.transactions.filter((item) => item.id !== tx.id), tx];
    let candidateLedger: ReturnType<typeof buildLedger>;
    try {
      candidateLedger = buildLedger(candidateTransactions, db.settings.costMethod);
    } catch (cause) {
      if (cause instanceof RangeError) {
        setError('جمع یا ارزش معاملات از محدوده امن محاسباتی بیشتر است.');
        return;
      }
      throw cause;
    }
    const previousIssues = new Set(ledger.issues.map((issue) => `${issue.transactionId}:${issue.kind}`));
    const introducedIssue = candidateLedger.issues.find(
      (issue) => issue.transactionId === tx.id || !previousIssues.has(`${issue.transactionId}:${issue.kind}`),
    );
    if (introducedIssue || candidateLedger.issues.length > ledger.issues.length) {
      setError(introducedIssue?.message ?? 'این تغییر باعث ایجاد خطای موجودی در دفتر معاملات می‌شود.');
      return;
    }

    saveTransaction(tx);
    setPageError('');
    setDraft(null);
  };

  const createInstrument = () => {
    if (!inst.symbol.trim()) {
      setError('نام نماد را وارد کنید.');
      return;
    }
    const created = addInstrument({
      symbol: inst.symbol.trim(),
      companyName: inst.companyName.trim() || inst.symbol.trim(),
      market: inst.market,
      sector: inst.sector.trim() || undefined,
    });
    setInlineInstrument(created.id);
    setInst({ symbol: '', companyName: '', market: 'bourse', sector: '' });
    setShowInstrument(false);
  };

  const setInlineInstrument = (id: string) => setDraft((d) => (d ? { ...d, instrumentId: id } : d));

  const exportCsv = () => {
    const header = ['تاریخ', 'نماد', 'نوع', 'تعداد', 'قیمت واحد', 'کارمزد', 'ارزش کل', 'استراتژی', 'احساس', 'یادداشت'];
    const lines = rows.map((t) => {
      return [
        formatJalali(t.date),
        symbolOf(t.instrumentId),
        t.type === 'buy' ? 'خرید' : 'فروش',
        t.quantity,
        t.unitPrice,
        t.fees,
        transactionNet(t),
        db.strategies.find((s) => s.id === t.strategyId)?.name ?? '',
        t.emotion ? EMOTIONS.find((e) => e.id === t.emotion)?.label ?? '' : '',
        (t.notes ?? '').replace(/[\r\n]+/g, ' '),
      ].join(',');
    });
    downloadText(`tahlilyar-trades-${todayIso()}.csv`, `\uFEFF${[header.join(','), ...lines].join('\n')}`, 'text/csv');
  };

  return (
    <>
      <header className="topbar">
        <div>
          <h1>معاملات</h1>
          <div className="topbar-sub">هر ردیف یک اجرا است؛ سود با روش {db.settings.costMethod === 'average' ? 'میانگین موزون' : 'FIFO'} محاسبه می‌شود.</div>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" onClick={() => setShowInstrument(true)}>+ نماد جدید</button>
          <button type="button" className="btn" onClick={exportCsv} disabled={!rows.length}>خروجی CSV</button>
          <button type="button" className="btn btn-primary" onClick={() => setDraft(emptyDraft(db.instruments[0]?.id ?? ''))}>
            + ثبت معامله
          </button>
        </div>
      </header>

      {pageError && <p className="error-text" role="alert" style={{ marginBottom: 12 }}>{pageError}</p>}

      <Card>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <Tabs
            value={filter}
            onChange={setFilter}
            options={[
              { id: 'all', label: 'همه' },
              { id: 'buy', label: 'خریدها' },
              { id: 'sell', label: 'فروش‌ها' },
            ]}
          />
          <input
            className="input"
            style={{ maxWidth: 260 }}
            placeholder="جستجو در نماد، تاریخ، شرکت، استراتژی، احساس و یادداشت…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="جستجو"
          />
        </div>

        {rows.length ? (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>تاریخ</th>
                  <th>نماد</th>
                  <th>نوع</th>
                  <th>تعداد</th>
                  <th>قیمت واحد</th>
                  <th>کارمزد</th>
                  <th>سود/زیان</th>
                  <th>استراتژی</th>
                  <th>احساس</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => {
                  const sell = sellByTx.get(t.id);
                  return (
                    <tr key={t.id}>
                      <td className="nowrap">{fmt.date(t.date)}{t.time ? <span className="tiny muted"> {t.time}</span> : null}</td>
                      <td><strong>{symbolOf(t.instrumentId)}</strong></td>
                      <td><span className={`badge ${t.type === 'buy' ? 'primary' : 'warn'}`}>{t.type === 'buy' ? 'خرید' : 'فروش'}</span></td>
                      <td className="num">{fmt.n(t.quantity)}</td>
                      <td className="num">{fmt.n(t.unitPrice)}</td>
                      <td className="num">{fmt.n(t.fees)}</td>
                      <td className={`num ${sell ? (sell.realizedPnl > 0 ? 'pos' : sell.realizedPnl < 0 ? 'neg' : '') : 'neutral'}`}>
                        {sell ? formatSignedToman(sell.realizedPnl, fmt.digits) : '—'}
                      </td>
                      <td className="small">{db.strategies.find((s) => s.id === t.strategyId)?.name ?? '—'}</td>
                      <td className="small">{t.emotion ? EMOTIONS.find((e) => e.id === t.emotion)?.label : '—'}</td>
                      <td className="nowrap">
                        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDraft(draftFrom(t))}>ویرایش</button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => {
                            if (!window.confirm('این معامله حذف شود؟')) return;
                            const candidate = db.transactions.filter((item) => item.id !== t.id);
                            let candidateLedger: ReturnType<typeof buildLedger>;
                            try {
                              candidateLedger = buildLedger(candidate, db.settings.costMethod);
                            } catch (cause) {
                              if (cause instanceof RangeError) {
                                setPageError('جمع یا ارزش معاملات از محدوده امن محاسباتی بیشتر است.');
                                return;
                              }
                              throw cause;
                            }
                            const previousIssues = new Set(ledger.issues.map((issue) => `${issue.transactionId}:${issue.kind}`));
                            const introducedIssue = candidateLedger.issues.find(
                              (issue) => !previousIssues.has(`${issue.transactionId}:${issue.kind}`),
                            );
                            if (introducedIssue || candidateLedger.issues.length > ledger.issues.length) {
                              setPageError('حذف این معامله باعث می‌شود یک فروش از موجودی بیشتر شود. ابتدا معاملات وابسته را اصلاح کنید.');
                              return;
                            }
                            setPageError('');
                            removeTransaction(t.id);
                          }}
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>
            معامله‌ای یافت نشد.{' '}
            <button type="button" className="btn btn-sm" onClick={() => setDraft(emptyDraft(db.instruments[0]?.id ?? ''))}>ثبت اولین معامله</button>
          </Empty>
        )}
      </Card>

      {ledger.issues.length > 0 && (
        <Card title="هشدارهای محاسباتی" className="no-print">
          <div className="stack">
            {ledger.issues.slice(0, 5).map((issue, i) => (
              <div key={`${issue.transactionId}-${i}`} className="small">
                <span className="badge neg">هشدار</span> {issue.message}
              </div>
            ))}
          </div>
        </Card>
      )}

      {showInstrument && (
        <Modal
          title="ثبت نماد جدید"
          layer={70}
          onClose={() => setShowInstrument(false)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setShowInstrument(false)}>انصراف</button>
              <button type="button" className="btn btn-primary" onClick={createInstrument}>ثبت نماد</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label="نماد *">
              <input className="input" value={inst.symbol} onChange={(e) => setInst({ ...inst, symbol: e.target.value })} placeholder="مثل: فولاد" />
            </Field>
            <Field label="نام شرکت">
              <input className="input" value={inst.companyName} onChange={(e) => setInst({ ...inst, companyName: e.target.value })} />
            </Field>
            <Field label="بازار">
              <select className="select" value={inst.market} onChange={(e) => setInst({ ...inst, market: e.target.value as Market })}>
                {MARKETS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            </Field>
            <Field label="صنعت">
              <input className="input" value={inst.sector} onChange={(e) => setInst({ ...inst, sector: e.target.value })} />
            </Field>
          </div>
          {error && <p className="error-text" style={{ marginTop: 10 }}>{error}</p>}
        </Modal>
      )}

      {draft && (
        <Modal
          title={db.transactions.some((t) => t.id === draft.id) ? 'ویرایش معامله' : 'ثبت معامله'}
          onClose={() => { setDraft(null); setError(''); }}
          footer={
            <>
              <button type="button" className="btn" onClick={() => { setDraft(null); setError(''); }}>انصراف</button>
              <button type="button" className="btn btn-primary" onClick={save}>ذخیره</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label="نماد *" className={db.instruments.length ? '' : 'full'}>
              {db.instruments.length ? (
                <select className="select" value={draft.instrumentId} onChange={(e) => setDraft({ ...draft, instrumentId: e.target.value })}>
                  <option value="">انتخاب نماد…</option>
                  {db.instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol}</option>)}
                </select>
              ) : (
                <div className="row">
                  <span className="small muted">هنوز نمادی ثبت نشده است.</span>
                  <button type="button" className="btn btn-sm" onClick={() => setShowInstrument(true)}>+ نماد جدید</button>
                </div>
              )}
            </Field>

            <Field label="نوع معامله *">
              <select className="select" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as TransactionType })}>
                <option value="buy">خرید</option>
                <option value="sell">فروش</option>
              </select>
            </Field>

            <Field label="تاریخ شمسی *" hint="مثال: ۱۴۰۵/۰۹/۲۳">
              <input className="input" value={draft.dateText} onChange={(e) => setDraft({ ...draft, dateText: e.target.value })} />
            </Field>

            <Field label="ساعت">
              <input className="input" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} placeholder="12:30" />
            </Field>

            <Field label="تعداد *">
              <input className="input num" inputMode="numeric" value={draft.quantityText} onChange={(e) => setDraft({ ...draft, quantityText: e.target.value })} />
            </Field>

            <Field label="قیمت هر سهم (تومان) *">
              <input className="input num" inputMode="numeric" value={draft.unitPriceText} onChange={(e) => setDraft({ ...draft, unitPriceText: e.target.value })} />
            </Field>

            <Field
              label="کارمزد (تومان)"
              hint={draft.autoFee ? 'خودکار از تنظیمات کارمزد' : 'مقدار دستی'}
            >
              <div className="row">
                <input
                  className="input num grow"
                  inputMode="numeric"
                  disabled={draft.autoFee}
                  value={
                    draft.autoFee
                      ? String(grossFromDraft(draft.quantityText, draft.unitPriceText) === null
                        ? '—'
                        : feeFor(grossFromDraft(draft.quantityText, draft.unitPriceText) ?? 0, db.settings.fees, draft.type))
                      : draft.feesText
                  }
                  onChange={(e) => setDraft({ ...draft, feesText: e.target.value })}
                />
                <label className="small nowrap" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <input type="checkbox" checked={draft.autoFee} onChange={(e) => setDraft({ ...draft, autoFee: e.target.checked })} />
                  خودکار
                </label>
              </div>
            </Field>

            <Field label="استراتژی">
              <select className="select" value={draft.strategyId} onChange={(e) => setDraft({ ...draft, strategyId: e.target.value })}>
                <option value="">بدون استراتژی</option>
                {db.strategies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>

            <Field label={draft.type === 'buy' ? 'دلیل خرید' : 'دلیل فروش'} className="full">
              <textarea className="textarea" value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} />
            </Field>

            {draft.type === 'sell' && (
              <>
                <Field label="احساس هنگام فروش *" className="full">
                  <div className="chip-row">
                    {EMOTIONS.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        className="chip"
                        aria-pressed={draft.emotion === e.id}
                        onClick={() => setDraft({ ...draft, emotion: e.id })}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="شدت احساس (۱ تا ۵)" hint="۱ = خیلی کم، ۵ = خیلی شدید">
                  <input className="input num" inputMode="numeric" value={draft.intensity} onChange={(e) => setDraft({ ...draft, intensity: e.target.value })} />
                </Field>
                <Field label="خروج طبق برنامه بود؟">
                  <select className="select" value={draft.plannedExit} onChange={(e) => setDraft({ ...draft, plannedExit: e.target.value as TxDraft['plannedExit'] })}>
                    <option value="">—</option>
                    <option value="yes">بله</option>
                    <option value="no">نه</option>
                  </select>
                </Field>
                <Field label="حد ضرر رعایت شد؟">
                  <select className="select" value={draft.followedStopLoss} onChange={(e) => setDraft({ ...draft, followedStopLoss: e.target.value as TxDraft['followedStopLoss'] })}>
                    <option value="">—</option>
                    <option value="yes">بله</option>
                    <option value="no">نه</option>
                    <option value="na">حد ضرر نداشتم</option>
                  </select>
                </Field>
                <Field label="هدف قیمتی رعایت شد؟">
                  <select className="select" value={draft.followedTarget} onChange={(e) => setDraft({ ...draft, followedTarget: e.target.value as TxDraft['followedTarget'] })}>
                    <option value="">—</option>
                    <option value="yes">بله</option>
                    <option value="no">نه</option>
                    <option value="na">هدف نداشتم</option>
                  </select>
                </Field>
                <label className="small full" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="checkbox" checked={draft.fearGreed} onChange={(e) => setDraft({ ...draft, fearGreed: e.target.checked })} />
                  این فروش تحت تأثیر ترس یا طمع بود
                </label>
              </>
            )}

            {draft.type === 'buy' && (
              <>
                <Field label="حد ضرر (تومان)">
                  <input className="input num" inputMode="numeric" value={draft.stopLossText} onChange={(e) => setDraft({ ...draft, stopLossText: e.target.value })} />
                </Field>
                <Field label="هدف قیمتی (تومان)">
                  <input className="input num" inputMode="numeric" value={draft.targetText} onChange={(e) => setDraft({ ...draft, targetText: e.target.value })} />
                </Field>
              </>
            )}

            <Field label="یادداشت" className="full">
              <textarea className="textarea" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </Field>
          </div>

          <p className="hint" style={{ marginTop: 12 }}>
            ارزش کل: {grossFromDraft(draft.quantityText, draft.unitPriceText) === null
              ? '—'
              : toPersianDigits(String(grossFromDraft(draft.quantityText, draft.unitPriceText)))}
            {' '}تومان
          </p>
          {error && <p className="error-text">{error}</p>}
        </Modal>
      )}
    </>
  );
}
