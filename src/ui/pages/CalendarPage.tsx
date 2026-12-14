import { useMemo, useState } from 'react';
import { useStore } from '../../data/store';
import { Card, Empty, Field, Modal } from '../components';
import {
  JALALI_MONTHS,
  WEEKDAYS,
  addDays,
  isDefaultTradingDay,
  jalaliMonthDays,
  toJalali,
  weekdayIndex,
} from '../../core/jalali';
import { formatSignedToman } from '../../core/money';

export function CalendarPage() {
  const { db, fmt, ledger, update } = useStore();
  const today = toJalali(fmt.today);
  const [jy, setJy] = useState(today.jy);
  const [jm, setJm] = useState(today.jm);
  const [selected, setSelected] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  const days = useMemo(() => jalaliMonthDays(jy, jm), [jy, jm]);
  const pnlByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of ledger.sells) map.set(s.date, (map.get(s.date) ?? 0) + s.realizedPnl);
    return map;
  }, [ledger.sells]);
  const tradesByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of db.transactions) map.set(t.date, (map.get(t.date) ?? 0) + 1);
    return map;
  }, [db.transactions]);
  const journalByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of db.journal) map.set(j.date, (map.get(j.date) ?? 0) + 1);
    return map;
  }, [db.journal]);
  const markFor = (iso: string) => db.calendarMarks.find((m) => m.date === iso);

  const shift = (delta: number) => {
    let ny = jy;
    let nm = jm + delta;
    if (nm < 1) {
      nm = 12;
      ny -= 1;
    } else if (nm > 12) {
      nm = 1;
      ny += 1;
    }
    setJy(ny);
    setJm(nm);
  };

  const openDay = (iso: string) => {
    setSelected(iso);
    setNoteText(markFor(iso)?.note ?? '');
  };

  const setMark = (patch: { trading?: boolean | null; note?: string }) => {
    if (!selected) return;
    update((draft) => {
      const existing = draft.calendarMarks.find((m) => m.date === selected);
      if (existing) {
        if (patch.trading !== undefined) existing.trading = patch.trading;
        if (patch.note !== undefined) existing.note = patch.note;
        if (existing.trading == null && !existing.note) {
          draft.calendarMarks = draft.calendarMarks.filter((m) => m.date !== selected);
        }
      } else {
        draft.calendarMarks.push({ date: selected, trading: patch.trading ?? null, note: patch.note });
      }
    });
  };

  const monthTradingDays = days.filter((d) => {
    const mark = markFor(d);
    if (mark && typeof mark.trading === 'boolean') return mark.trading;
    return isDefaultTradingDay(d, db.settings.holidays, db.settings.extraTradingDays);
  }).length;

  const monthPnl = days.reduce((sum, d) => sum + (pnlByDay.get(d) ?? 0), 0);
  const leading = days.length ? weekdayIndex(days[0]) : 0;
  const selectedMark = selected ? markFor(selected) : undefined;
  const selectedTrading = selected
    ? selectedMark && typeof selectedMark.trading === 'boolean'
      ? selectedMark.trading
      : isDefaultTradingDay(selected, db.settings.holidays, db.settings.extraTradingDays)
    : false;

  return (
    <>
      <header className="topbar">
        <div>
          <h1>تقویم معاملاتی</h1>
          <div className="topbar-sub">روزهای معاملاتی به‌صورت پیش‌فرض شنبه تا چهارشنبه است. تعطیلات را خودتان علامت بزنید.</div>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" onClick={() => shift(-1)}>ماه قبل</button>
          <strong>{JALALI_MONTHS[jm - 1]} {fmt.n(jy)}</strong>
          <button type="button" className="btn" onClick={() => shift(1)}>ماه بعد</button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setJy(today.jy);
              setJm(today.jm);
            }}
          >
            ماه جاری
          </button>
        </div>
      </header>

      <div className="page-grid">
        <Card>
          <div className="row-between" style={{ marginBottom: 10 }}>
            <div className="row small">
              <span className="badge primary">روز معاملاتی: {fmt.n(monthTradingDays)}</span>
              <span className={`badge ${monthPnl > 0 ? 'pos' : monthPnl < 0 ? 'neg' : ''}`}>
                سود ماه: {formatSignedToman(monthPnl, fmt.digits)}
              </span>
            </div>
            <div className="legend">
              <span><span className="legend-dot" style={{ background: 'var(--success)' }} />سود</span>
              <span><span className="legend-dot" style={{ background: 'var(--danger)' }} />زیان</span>
              <span><span className="cal-dot" />یادداشت</span>
            </div>
          </div>

          <div className="cal-grid" style={{ marginBottom: 6 }}>
            {WEEKDAYS.map((w) => <div key={w} className="cal-head">{w}</div>)}
          </div>
          <div className="cal-grid">
            {Array.from({ length: leading }, (_, i) => <div key={`pad-${i}`} />)}
            {days.map((iso) => {
              const mark = markFor(iso);
              const trading = mark && typeof mark.trading === 'boolean' ? mark.trading : isDefaultTradingDay(iso, db.settings.holidays, db.settings.extraTradingDays);
              const pnl = pnlByDay.get(iso);
              const day = toJalali(iso).jd;
              return (
                <button
                  key={iso}
                  type="button"
                  className={[
                    'cal-cell',
                    trading ? '' : 'closed',
                    iso === fmt.today ? 'today' : '',
                  ].join(' ').trim()}
                  onClick={() => openDay(iso)}
                  title={mark?.note ?? undefined}
                >
                  <span className="cal-day">{fmt.n(day)}</span>
                  {pnl !== undefined && (
                    <span className={`cal-pnl num ${pnl > 0 ? 'pos' : pnl < 0 ? 'neg' : ''}`}>
                      {formatSignedToman(pnl, fmt.digits).replace(' تومان', '')}
                    </span>
                  )}
                  <span className="row" style={{ gap: 3 }}>
                    {tradesByDay.get(iso) ? <span className="tiny muted">{fmt.n(tradesByDay.get(iso)!)} معامله</span> : null}
                    {journalByDay.get(iso) ? <span className="cal-dot" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <div className="page-grid cols-2">
          <Card title="روزهای علامت‌خورده">
            {db.calendarMarks.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th>تاریخ</th><th>وضعیت</th><th>یادداشت</th></tr></thead>
                  <tbody>
                    {db.calendarMarks
                      .slice()
                      .sort((a, b) => (a.date < b.date ? -1 : 1))
                      .map((m) => (
                        <tr key={m.date}>
                          <td>{fmt.date(m.date)}</td>
                          <td>
                            {m.trading === true ? <span className="badge pos">معاملاتی</span> : m.trading === false ? <span className="badge neg">تعطیل</span> : <span className="badge">—</span>}
                          </td>
                          <td className="small">{m.note ?? '—'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>هنوز روزی علامت نخورده است.</Empty>
            )}
          </Card>

          <Card title="راهنما">
            <div className="stack small muted">
              <p>برای تغییر وضعیت یک روز، روی آن کلیک کنید.</p>
              <p>تعطیلات رسمی را دستی علامت بزنید؛ این برنامه تقویم تعطیلات را خودکار نمی‌شناسد.</p>
              <p>سود هر روز از فروش‌های همان روز به‌دست می‌آید.</p>
            </div>
          </Card>
        </div>
      </div>

      {selected && (
        <Modal
          title={`روز ${fmt.dateLong(selected)}`}
          onClose={() => setSelected(null)}
          footer={<button type="button" className="btn btn-primary" onClick={() => setSelected(null)}>بستن</button>}
        >
          <div className="stack">
            <div className="row small">
              <span className="muted">وضعیت فعلی:</span>
              <span className={`badge ${selectedTrading ? 'pos' : 'neg'}`}>{selectedTrading ? 'روز معاملاتی' : 'تعطیل'}</span>
              <span className="muted">سود روز:</span>
              <span className={`num ${toneOf(pnlByDay.get(selected) ?? 0)}`}>
                {pnlByDay.has(selected) ? formatSignedToman(pnlByDay.get(selected)!, fmt.digits) : '—'}
              </span>
            </div>

            <div className="row">
              <button type="button" className="btn btn-sm" onClick={() => setMark({ trading: true })}>علامت‌گذاری معاملاتی</button>
              <button type="button" className="btn btn-sm" onClick={() => setMark({ trading: false })}>علامت‌گذاری تعطیل</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setMark({ trading: null })}>بازگشت به پیش‌فرض</button>
            </div>

            <Field label="یادداشت روز">
              <textarea className="textarea" value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            </Field>
            <button type="button" className="btn btn-sm" onClick={() => { setMark({ note: noteText }); setSelected(null); }}>
              ذخیره یادداشت
            </button>

            <div className="small muted">
              فردا: {fmt.date(addDays(selected, 1))}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

function toneOf(value: number): string {
  return value > 0 ? 'pos' : value < 0 ? 'neg' : '';
}
