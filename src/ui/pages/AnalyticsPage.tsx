import { useState } from 'react';
import { useStore } from '../../data/store';
import { BarChart, Card, DistributionBar, Empty, Kpi, LineChart, Tabs } from '../components';
import {
  dailySeries,
  monthlySeries,
  symbolStats,
  strategyStats,
} from '../../domain/analytics';
import { formatSignedToman } from '../../core/money';
import { downloadText } from '../../data/storage';
import { formatJalali, todayIso } from '../../core/jalali';

type Tab = 'overview' | 'symbols' | 'strategies' | 'calendar';

export function AnalyticsPage() {
  const { db, fmt, ledger, summary, symbolOf } = useStore();
  const [tab, setTab] = useState<Tab>('overview');
  const perf = summary.perf;
  const sells = ledger.sells;
  const months = monthlySeries(sells);
  const days = dailySeries(sells).slice(-30);
  const symbols = symbolStats(ledger).filter((s) => s.trades > 0);
  const strategies = strategyStats(ledger, db.strategies, db.transactions).filter((s) => s.executions > 0);
  const tone = (v: number | null) => (v === null ? undefined : v > 0 ? 'pos' : v < 0 ? 'neg' : undefined);

  const exportReport = () => {
    const lines = [
      ['گزارش تحلیل‌یار', formatJalali(todayIso())],
      ['معیار', 'مقدار'],
      ['معاملات بسته‌شده', String(perf.trades)],
      ['برد', String(perf.wins)],
      ['باخت', String(perf.losses)],
      ['سربه‌سر', String(perf.breakEven)],
      ['نرخ برد (درصد)', perf.winRateBp === null ? '—' : (perf.winRateBp / 100).toFixed(2)],
      ['سود ناخالص (تومان)', String(perf.grossProfit)],
      ['زیان ناخالص (تومان)', String(perf.grossLoss)],
      ['سود خالص (تومان)', String(perf.netPnl)],
      ['میانگین برد (تومان)', String(perf.avgWin)],
      ['میانگین باخت (تومان)', String(perf.avgLoss)],
      ['بیشترین برد پیاپی', String(perf.maxConsecutiveWins)],
      ['بیشترین باخت پیاپی', String(perf.maxConsecutiveLosses)],
      ['میانگین روز نگهداری', perf.avgHoldingDays === null ? '—' : String(perf.avgHoldingDays)],
      ['بیشترین افت سرمایه (تومان)', String(perf.maxDrawdown)],
    ];
    downloadText(`tahlilyar-report-${todayIso()}.csv`, `\uFEFF${lines.map((l) => l.join(',')).join('\n')}`, 'text/csv');
  };

  return (
    <>
      <header className="topbar">
        <div>
          <h1>تحلیل و گزارش</h1>
          <div className="topbar-sub">همه اعداد از اجراهای ثبت‌شده محاسبه می‌شوند. معامله = یک چرخه کامل.</div>
        </div>
        <div className="toolbar">
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { id: 'overview', label: 'کلی' },
              { id: 'symbols', label: 'نمادها' },
              { id: 'strategies', label: 'استراتژی‌ها' },
              { id: 'calendar', label: 'زمانی' },
            ]}
          />
          <button type="button" className="btn" onClick={exportReport} disabled={!perf.trades}>خروجی گزارش</button>
          <button type="button" className="btn" onClick={() => window.print()}>PDF / چاپ</button>
        </div>
      </header>

      {tab === 'overview' && (
        <div className="page-grid">
          <div className="cols-4" style={{ display: 'grid', gap: 16 }}>
            <Kpi label="معاملات بسته‌شده" value={fmt.n(perf.trades)} note={`${fmt.n(ledger.sells.length)} اجرای فروش`} />
            <Kpi label="نرخ برد" value={perf.winRateBp === null ? '—' : fmt.bp(perf.winRateBp)} note={`${fmt.n(perf.wins)} برد / ${fmt.n(perf.losses)} باخت`} />
            <Kpi label="سود خالص" value={formatSignedToman(perf.netPnl, fmt.digits)} tone={tone(perf.netPnl)} />
            <Kpi label="انتظار ریاضی هر معامله" value={formatSignedToman(perf.expectancy, fmt.digits)} tone={tone(perf.expectancy)} />
          </div>

          <div className="page-grid cols-3">
            <Card title="میانگین‌ها">
              <div className="stack small">
                <div className="row-between"><span className="muted">میانگین سود معاملات برنده</span><span className="num pos">{fmt.toman(perf.avgWin)}</span></div>
                <div className="row-between"><span className="muted">میانگین زیان معاملات بازنده</span><span className="num neg">{fmt.toman(perf.avgLoss)}</span></div>
                <div className="row-between"><span className="muted">نسبت سود به زیان</span><span className="num">{perf.profitFactorBp === null ? '—' : (perf.profitFactorBp / 10000).toFixed(2)}</span></div>
                <div className="row-between"><span className="muted">میانگین روز نگهداری</span><span className="num">{perf.avgHoldingDays === null ? '—' : fmt.n(perf.avgHoldingDays)}</span></div>
              </div>
            </Card>
            <Card title="رکوردها">
              <div className="stack small">
                <div className="row-between"><span className="muted">بهترین معامله</span><span className="num pos">{perf.best ? formatSignedToman(perf.best.realizedPnl, fmt.digits) : '—'}</span></div>
                <div className="row-between"><span className="muted">بدترین معامله</span><span className="num neg">{perf.worst ? formatSignedToman(perf.worst.realizedPnl, fmt.digits) : '—'}</span></div>
                <div className="row-between"><span className="muted">بیشترین برد پیاپی</span><span className="num">{fmt.n(perf.maxConsecutiveWins)}</span></div>
                <div className="row-between"><span className="muted">بیشترین باخت پیاپی</span><span className="num">{fmt.n(perf.maxConsecutiveLosses)}</span></div>
              </div>
            </Card>
            <Card title="ریسک">
              <div className="stack small">
                <div className="row-between"><span className="muted">بیشترین افت سرمایه</span><span className="num neg">{fmt.toman(perf.maxDrawdown)}</span></div>
                <div className="row-between"><span className="muted">افت نسبی</span><span className="num">{perf.maxDrawdownBp === null ? '—' : fmt.bp(perf.maxDrawdownBp)}</span></div>
                <div className="row-between"><span className="muted">بهترین نماد</span><span>{summary.bestSymbol ?? '—'}</span></div>
                <div className="row-between"><span className="muted">ضعیف‌ترین نماد</span><span>{summary.worstSymbol ?? '—'}</span></div>
              </div>
            </Card>
          </div>

          <div className="page-grid cols-2">
            <Card title="سود ماهانه">
              <BarChart points={months.map((m) => ({ label: m.label, value: m.pnl }))} />
            </Card>
            <Card title="سود انباشته">
              <LineChart
                points={perf.cumulative.map((value, i) => ({ label: ledger.cycles[i] ? fmt.date(ledger.cycles[i].closeDate) : String(i + 1), value }))}
              />
            </Card>
          </div>
        </div>
      )}

      {tab === 'symbols' && (
        <div className="page-grid">
          <Card title="عملکرد نمادها">
            {symbols.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>نماد</th><th>سود خالص</th><th>معاملات</th><th>نرخ برد</th><th>میانگین بازده</th><th>میانگین روز نگهداری</th>
                    </tr>
                  </thead>
                  <tbody>
                    {symbols.map((s) => (
                      <tr key={s.instrumentId}>
                        <td><strong>{symbolOf(s.instrumentId)}</strong></td>
                        <td className={`num ${s.netPnl > 0 ? 'pos' : s.netPnl < 0 ? 'neg' : ''}`}>{formatSignedToman(s.netPnl, fmt.digits)}</td>
                        <td className="num">{fmt.n(s.trades)}</td>
                        <td className="num">{s.winRateBp === null ? '—' : fmt.bp(s.winRateBp)}</td>
                        <td className={`num ${tone(s.avgReturnBp) ?? ''}`}>{s.avgReturnBp === null ? '—' : fmt.bp(s.avgReturnBp)}</td>
                        <td className="num">{s.avgHoldingDays === null ? '—' : fmt.n(s.avgHoldingDays)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>پس از ثبت چرخه کامل یک نماد، آمار آن اینجا نمایش داده می‌شود.</Empty>
            )}
          </Card>
          <Card title="مقایسه سود نمادها">
            <BarChart points={symbols.map((s) => ({ label: symbolOf(s.instrumentId), value: s.netPnl }))} />
          </Card>
        </div>
      )}

      {tab === 'strategies' && (
        <div className="page-grid">
          <Card title="نتیجه استراتژی‌ها">
            {strategies.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr><th>استراتژی</th><th>اجراها</th><th>سود محقق‌شده</th><th>نرخ برد</th><th>میانگین هر اجرا</th></tr>
                  </thead>
                  <tbody>
                    {strategies.map((s) => (
                      <tr key={s.strategyId}>
                        <td><strong>{s.name}</strong></td>
                        <td className="num">{fmt.n(s.executions)}</td>
                        <td className={`num ${s.realized > 0 ? 'pos' : s.realized < 0 ? 'neg' : ''}`}>{formatSignedToman(s.realized, fmt.digits)}</td>
                        <td className="num">{s.winRateBp === null ? '—' : fmt.bp(s.winRateBp)}</td>
                        <td className={`num ${s.avgPnl > 0 ? 'pos' : s.avgPnl < 0 ? 'neg' : ''}`}>{formatSignedToman(s.avgPnl, fmt.digits)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>برای فروش‌های خود استراتژی انتخاب کنید تا این بخش پر شود.</Empty>
            )}
          </Card>
          <Card title="سهم سود هر استراتژی">
            <DistributionBar items={strategies.map((s) => ({ label: s.name, value: Math.round(s.realized / 1000), tone: s.realized >= 0 ? 'pos' : 'neg' }))} />
            <p className="hint">مقادیر نسبی (هزار تومان) برای مقایسه نمایش داده شده‌اند.</p>
          </Card>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="page-grid cols-2">
          <Card title="سود ۳۰ روز اخیر">
            <BarChart points={days.map((d) => ({ label: d.label.slice(5), value: d.pnl }))} />
          </Card>
          <Card title="سود روزانه">
            {days.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th>تاریخ</th><th>سود/زیان</th></tr></thead>
                  <tbody>
                    {days.slice().reverse().map((d) => (
                      <tr key={d.date}><td>{d.label}</td><td className={`num ${d.pnl > 0 ? 'pos' : d.pnl < 0 ? 'neg' : ''}`}>{formatSignedToman(d.pnl, fmt.digits)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>داده‌ای برای نمایش نیست.</Empty>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
