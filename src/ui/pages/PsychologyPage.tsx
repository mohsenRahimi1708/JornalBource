import { useStore } from '../../data/store';
import { BarChart, Card, DistributionBar, Empty, Kpi } from '../components';
import { buildInsights, emotionAnalytics } from '../../domain/analytics';
import { formatSignedToman } from '../../core/money';

export function PsychologyPage() {
  const { db, fmt, ledger, summary } = useStore();
  const { emotions, discipline } = emotionAnalytics(ledger, db.transactions);
  const insights = buildInsights(ledger, db.transactions, db.settings.minSample);
  const sellsTotal = discipline.sells;

  return (
    <>
      <header className="topbar">
        <div>
          <h1>روان‌شناسی معاملات</h1>
          <div className="topbar-sub">هر فروش باید احساس ثبت‌شده داشته باشد. آمار با حداقل {fmt.n(db.settings.minSample)} نمونه ساخته می‌شود.</div>
        </div>
      </header>

      <div className="page-grid">
        <div className="cols-4" style={{ display: 'grid', gap: 16 }}>
          <Kpi label="فروش‌های ثبت‌شده" value={fmt.n(sellsTotal)} />
          <Kpi
            label="خروج طبق برنامه"
            value={discipline.plannedBp === null ? '—' : fmt.bp(discipline.plannedBp)}
            note={`${fmt.n(discipline.planned)} برنامه‌ریزی‌شده / ${fmt.n(discipline.unplanned)} بدون برنامه`}
          />
          <Kpi
            label="سود خروج‌های برنامه‌ریزی‌شده"
            value={formatSignedToman(discipline.plannedPnl, fmt.digits)}
            tone={discipline.plannedPnl > 0 ? 'pos' : discipline.plannedPnl < 0 ? 'neg' : undefined}
          />
          <Kpi
            label="سود خروج‌های بدون برنامه"
            value={formatSignedToman(discipline.unplannedPnl, fmt.digits)}
            tone={discipline.unplannedPnl > 0 ? 'pos' : discipline.unplannedPnl < 0 ? 'neg' : undefined}
          />
        </div>

        <div className="page-grid cols-2">
          <Card title="احساس‌ها در فروش">
            {emotions.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr><th>احساس</th><th>تعداد</th><th>نرخ برد</th><th>میانگین نتیجه</th><th>شدت میانگین</th></tr>
                  </thead>
                  <tbody>
                    {emotions.map((e) => (
                      <tr key={e.emotion}>
                        <td><strong>{e.label}</strong></td>
                        <td className="num">{fmt.n(e.count)}</td>
                        <td className="num">{e.winRateBp === null ? '—' : fmt.bp(e.winRateBp)}</td>
                        <td className={`num ${e.avgPnl > 0 ? 'pos' : e.avgPnl < 0 ? 'neg' : ''}`}>{formatSignedToman(e.avgPnl, fmt.digits)}</td>
                        <td className="num">{e.avgIntensity === null ? '—' : fmt.n(e.avgIntensity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>هنوز احساسی ثبت نشده است.</Empty>
            )}
          </Card>

          <Card title="میانگین نتیجه هر احساس">
            <BarChart points={emotions.map((e) => ({ label: e.label, value: e.avgPnl }))} />
          </Card>
        </div>

        <div className="page-grid cols-2">
          <Card title="پایبندی به حد ضرر و هدف">
            <div className="stack">
              <DistributionBar
                items={[
                  { label: 'حد ضرر رعایت شد', value: discipline.stopFollowed, tone: 'pos' },
                  { label: 'حد ضرر رعایت نشد', value: discipline.stopBroken, tone: 'neg' },
                ]}
              />
              <DistributionBar
                items={[
                  { label: 'هدف رعایت شد', value: discipline.targetFollowed, tone: 'pos' },
                  { label: 'هدف رعایت نشد', value: discipline.targetBroken, tone: 'neg' },
                ]}
              />
              <div className="row-between small">
                <span className="muted">فروش‌های ترس/طمع‌محور</span>
                <span className="num">{fmt.n(discipline.fearGreedCount)}</span>
              </div>
            </div>
          </Card>

          <Card title="میانگین بازده بر اساس انضباط">
            <div className="stack small">
              <div className="row-between">
                <span className="muted">خروج برنامه‌ریزی‌شده</span>
                <span className={`num ${(discipline.avgReturnWhenPlannedBp ?? 0) > 0 ? 'pos' : (discipline.avgReturnWhenPlannedBp ?? 0) < 0 ? 'neg' : ''}`}>
                  {discipline.avgReturnWhenPlannedBp === null ? '—' : fmt.bp(discipline.avgReturnWhenPlannedBp)}
                </span>
              </div>
              <div className="row-between">
                <span className="muted">خروج بدون برنامه</span>
                <span className={`num ${(discipline.avgReturnWhenUnplannedBp ?? 0) > 0 ? 'pos' : (discipline.avgReturnWhenUnplannedBp ?? 0) < 0 ? 'neg' : ''}`}>
                  {discipline.avgReturnWhenUnplannedBp === null ? '—' : fmt.bp(discipline.avgReturnWhenUnplannedBp)}
                </span>
              </div>
              <div className="row-between">
                <span className="muted">نرخ برد کل</span>
                <span className="num">{summary.perf.winRateBp === null ? '—' : fmt.bp(summary.perf.winRateBp)}</span>
              </div>
            </div>
          </Card>
        </div>

        <Card title="بینش‌ها">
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
              داده کافی نیست. حداقل {fmt.n(db.settings.minSample)} فروش با ثبت احساس، برنامه و حد ضرر لازم است.
            </Empty>
          )}
          <p className="hint" style={{ marginTop: 10 }}>
            این بینش‌ها قاعده‌محور هستند و فقط از داده‌های خودتان ساخته می‌شوند.
          </p>
        </Card>
      </div>
    </>
  );
}
