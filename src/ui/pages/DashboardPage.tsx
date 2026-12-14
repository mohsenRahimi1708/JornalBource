import { useStore } from '../../data/store';
import { formatSignedToman } from '../../core/money';
import { BarChart, Card, Empty, Kpi, LineChart } from '../components';
import { buildInsights, monthlySeries, periodTotals } from '../../domain/analytics';
import type { PageId } from '../App';
import { toJalali, JALALI_MONTHS } from '../../core/jalali';
import { KPI_DEFS } from '../../domain/types';

export function DashboardPage({ navigate }: { navigate: (page: PageId, sub?: string) => void }) {
  const { db, summary, ledger, portfolio, cash, fmt, symbolOf } = useStore();
  const periods = periodTotals(ledger, fmt.today);
  const months = monthlySeries(ledger.sells).slice(-12);
  const insights = buildInsights(ledger, db.transactions, db.settings.minSample);
  const recentSells = ledger.sells.slice().reverse().slice(0, 6);
  const j = toJalali(fmt.today);
  const cumulative = summary.perf.cumulative;

  const tone = (v: number) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
  const kpiValues: Record<string, { value: string; tone?: 'pos' | 'neg'; note?: string }> = {
    invested: { value: fmt.toman(summary.invested), note: 'بهای تمام‌شده موقعیت‌های باز' },
    portfolioValue: { value: portfolio.totalValue === null ? '—' : fmt.toman(portfolio.totalValue) },
    realized: {
      value: formatSignedToman(summary.realized, fmt.digits),
      tone: tone(summary.realized) || undefined,
      note: `${fmt.n(summary.perf.trades)} معامله بسته‌شده`,
    },
    unrealized: {
      value: summary.unrealized === null ? 'قیمت ثبت نشده' : formatSignedToman(summary.unrealized, fmt.digits),
      tone: summary.unrealized === null ? undefined : tone(summary.unrealized) || undefined,
      note: portfolio.unpricedCount ? `${fmt.n(portfolio.unpricedCount)} نماد بدون قیمت` : undefined,
    },
    totalPnl: {
      value: summary.totalPnl === null ? '—' : formatSignedToman(summary.totalPnl, fmt.digits),
      tone: summary.totalPnl === null ? undefined : tone(summary.totalPnl) || undefined,
      note: summary.totalPnl === null ? 'برای محاسبه، قیمت روز را ثبت کنید' : undefined,
    },
    returnPct: {
      value: summary.totalReturnBp === null ? '—' : fmt.bp(summary.totalReturnBp),
      tone: tone(summary.totalReturnBp ?? 0) || undefined,
    },
    closedTrades: { value: fmt.n(summary.perf.trades) },
    winRate: {
      value: summary.perf.winRateBp === null ? '—' : fmt.bp(summary.perf.winRateBp),
      note: `${fmt.n(summary.perf.wins)} برد از ${fmt.n(summary.perf.trades)} معامله`,
    },
    avgWin: { value: fmt.toman(summary.perf.avgWin) },
    avgLoss: { value: fmt.toman(summary.perf.avgLoss), tone: summary.perf.avgLoss ? 'neg' : undefined },
    bestSymbol: { value: summary.bestSymbol ?? '—' },
    worstSymbol: { value: summary.worstSymbol ?? '—' },
    cash: {
      value: !db.settings.cashEnabled || cash.cash === null ? 'خاموش' : fmt.toman(cash.cash),
      note: db.settings.cashEnabled ? 'بر اساس موجودی اولیه' : 'برای نمایش، محاسبه نقد را فعال کنید',
    },
    discipline: {
      value: summary.disciplineBp === null ? '—' : fmt.bp(summary.disciplineBp),
      note: 'درصد خروج‌های طبق برنامه',
    },
  };
  const visibleKpis = KPI_DEFS.filter((item) => db.settings.visibleKpis.includes(item.id));

  return (
    <>
      <header className="topbar">
        <div>
          <h1>داشبورد</h1>
          <div className="topbar-sub">
            {fmt.dateLong(fmt.today)} — {JALALI_MONTHS[j.jm - 1]} {j.jy}
          </div>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" onClick={() => navigate('analytics')}>تحلیل کامل</button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('trades', 'new')}>
            + ثبت معامله
          </button>
        </div>
      </header>

      <div className="page-grid">
        <div className="cols-4" style={{ display: 'grid', gap: 16 }}>
          {visibleKpis.length ? visibleKpis.map((item) => (
            <Kpi
              key={item.id}
              label={item.label}
              value={kpiValues[item.id]?.value ?? '—'}
              tone={kpiValues[item.id]?.tone}
              note={kpiValues[item.id]?.note}
            />
          )) : (
            <Card className="span-4">
              <Empty>
                شاخصی برای داشبورد انتخاب نشده است.{' '}
                <button type="button" className="btn btn-sm" onClick={() => navigate('settings')}>تنظیم شاخص‌ها</button>
              </Empty>
            </Card>
          )}
        </div>

        <div className="cols-4" style={{ display: 'grid', gap: 16 }}>
          <Kpi label="سود امروز" value={formatSignedToman(periods.today, fmt.digits)} tone={tone(periods.today) || undefined} />
          <Kpi label="سود این هفته" value={formatSignedToman(periods.week, fmt.digits)} tone={tone(periods.week) || undefined} />
          <Kpi label="سود این ماه" value={formatSignedToman(periods.month, fmt.digits)} tone={tone(periods.month) || undefined} />
          <Kpi label="سود امسال" value={formatSignedToman(periods.year, fmt.digits)} tone={tone(periods.year) || undefined} />
        </div>

        <div className="page-grid cols-2">
          <Card title="روند سود انباشته">
            <LineChart
              points={cumulative.map((value, i) => ({
                label: ledger.cycles[i] ? fmt.date(ledger.cycles[i].closeDate) : String(i + 1),
                value,
              }))}
              height={200}
            />
            <div className="legend" style={{ marginTop: 8 }}>
              <span><span className="legend-dot" style={{ background: 'var(--primary)' }} />سود محقق‌شده تجمعی (تومان)</span>
            </div>
          </Card>

          <Card title="سود ماهانه">
            <BarChart
              points={months.map((m) => ({ label: m.label.split(' ')[0], value: m.pnl }))}
              height={200}
            />
            {!months.length && <Empty>پس از ثبت اولین فروش، نمودار ماهانه ساخته می‌شود.</Empty>}
          </Card>
        </div>

        <div className="page-grid cols-2">
          <Card
            title="سبد باز"
            actions={<button type="button" className="btn btn-sm" onClick={() => navigate('portfolio')}>همه</button>}
          >
            {portfolio.positions.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>نماد</th>
                      <th>تعداد</th>
                      <th>میانگین خرید</th>
                      <th>ارزش</th>
                      <th>سود/زیان</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.positions.slice(0, 6).map((p) => (
                      <tr key={p.instrumentId}>
                        <td><strong>{symbolOf(p.instrumentId)}</strong></td>
                        <td className="num">{fmt.n(p.quantity)}</td>
                        <td className="num">{fmt.toman(p.avgPrice)}</td>
                        <td className="num">{p.marketValue === null ? '—' : fmt.toman(p.marketValue)}</td>
                        <td className={`num ${p.unrealizedPnl === null ? 'neutral' : p.unrealizedPnl > 0 ? 'pos' : p.unrealizedPnl < 0 ? 'neg' : ''}`}>
                          {p.unrealizedPnl === null ? '—' : formatSignedToman(p.unrealizedPnl, fmt.digits)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>هیچ موقعیت بازی ندارید.</Empty>
            )}
          </Card>

          <Card title="آخرین فروش‌ها" actions={<button type="button" className="btn btn-sm" onClick={() => navigate('trades')}>همه معاملات</button>}>
            {recentSells.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>تاریخ</th>
                      <th>نماد</th>
                      <th>سود/زیان</th>
                      <th>بازده</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSells.map((s) => (
                      <tr key={s.txId}>
                        <td>{fmt.date(s.date)}</td>
                        <td><SymbolName id={s.instrumentId} /></td>
                        <td className={`num ${s.realizedPnl > 0 ? 'pos' : s.realizedPnl < 0 ? 'neg' : ''}`}>
                          {formatSignedToman(s.realizedPnl, fmt.digits)}
                        </td>
                        <td className="num">{s.returnBp === null ? '—' : fmt.bp(s.returnBp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>هنوز فروشی ثبت نشده است.</Empty>
            )}
          </Card>
        </div>

        <Card title="بینش‌های رفتاری" actions={<button type="button" className="btn btn-sm" onClick={() => navigate('psychology')}>روان‌شناسی</button>}>
          {insights.length ? (
            <div className="stack">
              {insights.map((i) => (
                <div key={i.id} className="row" style={{ alignItems: 'flex-start' }}>
                  <span className={`badge ${i.tone === 'good' ? 'pos' : i.tone === 'bad' ? 'neg' : 'primary'}`}>
                    {i.tone === 'good' ? 'مثبت' : i.tone === 'bad' ? 'هشدار' : 'نکته'}
                  </span>
                  <span className="grow small">{i.text}</span>
                  <span className="tiny muted nowrap">نمونه: {fmt.n(i.sample)}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty>
              برای ساخت بینش، حداقل {fmt.n(db.settings.minSample)} خروج با ثبت احساس لازم است.
            </Empty>
          )}
        </Card>
      </div>
    </>
  );
}

function SymbolName({ id }: { id: string }) {
  const { symbolOf } = useStore();
  return <>{symbolOf(id)}</>;
}

