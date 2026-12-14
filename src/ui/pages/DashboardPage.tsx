import { useStore } from '../../data/store';
import { formatSignedToman } from '../../core/money';
import { BarChart, Card, Empty, Kpi, LineChart } from '../components';
import { buildInsights, monthlySeries, periodTotals } from '../../domain/analytics';
import type { PageId } from '../App';
import { toJalali, JALALI_MONTHS } from '../../core/jalali';

export function DashboardPage({ navigate }: { navigate: (page: PageId, sub?: string) => void }) {
  const { db, summary, ledger, portfolio, cash, fmt, symbolOf } = useStore();
  const periods = periodTotals(ledger, fmt.today);
  const months = monthlySeries(ledger.sells).slice(-12);
  const insights = buildInsights(ledger, db.transactions, db.settings.minSample);
  const recentSells = ledger.sells.slice().reverse().slice(0, 6);
  const j = toJalali(fmt.today);
  const cumulative = summary.perf.cumulative;

  const tone = (v: number) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');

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
          <Kpi
            label="سود/زیان محقق‌شده"
            value={formatSignedToman(summary.realized, fmt.digits)}
            tone={summary.realized > 0 ? 'pos' : summary.realized < 0 ? 'neg' : undefined}
            note={`${fmt.n(summary.perf.trades)} معامله بسته‌شده`}
          />
          <Kpi
            label="سود/زیان محقق‌نشده"
            value={summary.unrealized === null ? 'قیمت ثبت نشده' : formatSignedToman(summary.unrealized, fmt.digits)}
            tone={summary.unrealized === null ? undefined : summary.unrealized > 0 ? 'pos' : summary.unrealized < 0 ? 'neg' : undefined}
            note={
              !portfolio.positions.length
                ? 'هنوز موقعیت بازی ندارید'
                : portfolio.unpricedCount
                  ? `${fmt.n(portfolio.unpricedCount)} نماد بدون قیمت`
                  : 'همه نمادها قیمت دارند'
            }
          />
          <Kpi
            label="ارزش فعلی سبد"
            value={portfolio.totalValue === null ? '—' : fmt.toman(portfolio.totalValue)}
            note={`بهای تمام‌شده: ${fmt.toman(portfolio.totalCost)}`}
          />
          <Kpi
            label="بازدهی کل"
            value={summary.totalReturnBp === null ? '—' : fmt.bp(summary.totalReturnBp)}
            tone={(summary.totalReturnBp ?? 0) > 0 ? 'pos' : (summary.totalReturnBp ?? 0) < 0 ? 'neg' : undefined}
            note={summary.totalPnl === null ? 'برای محاسبه، قیمت روز را ثبت کنید' : `سود/زیان کل: ${formatSignedToman(summary.totalPnl, fmt.digits)}`}
          />
        </div>

        <div className="cols-4" style={{ display: 'grid', gap: 16 }}>
          <Kpi label="سود امروز" value={formatSignedToman(periods.today, fmt.digits)} tone={tone(periods.today) || undefined} />
          <Kpi label="سود این هفته" value={formatSignedToman(periods.week, fmt.digits)} tone={tone(periods.week) || undefined} />
          <Kpi label="سود این ماه" value={formatSignedToman(periods.month, fmt.digits)} tone={tone(periods.month) || undefined} />
          <Kpi
            label={db.settings.cashEnabled ? 'موجودی نقد' : 'نرخ برد'}
            value={db.settings.cashEnabled && cash.cash !== null ? fmt.toman(cash.cash) : summary.perf.winRateBp === null ? '—' : fmt.bp(summary.perf.winRateBp)}
            note={db.settings.cashEnabled ? 'بر اساس موجودی اولیه' : `${fmt.n(summary.perf.wins)} برد از ${fmt.n(summary.perf.trades)} معامله`}
          />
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

