import { useState } from 'react';
import { useStore } from '../../data/store';
import { Card, Empty, Field, Kpi, Modal } from '../components';
import { formatSignedToman, parseAmount } from '../../core/money';
import { formatJalali, parseJalali, todayIso } from '../../core/jalali';

export function PortfolioPage() {
  const { db, fmt, portfolio, ledger, symbolOf, addPrice } = useStore();
  const [priceFor, setPriceFor] = useState<string | null>(null);
  const [priceText, setPriceText] = useState('');
  const [dateText, setDateText] = useState(fmt.date(todayIso()));
  const [error, setError] = useState('');

  const savePrice = () => {
    if (!priceFor) return;
    const price = parseAmount(priceText);
    if (!price || price <= 0) {
      setError('قیمت باید عددی بزرگ‌تر از صفر باشد.');
      return;
    }
    const date = parseJalali(dateText) ?? todayIso();
    addPrice(priceFor, price, date);
    setPriceFor(null);
    setPriceText('');
    setError('');
  };


  const totalUnrealized = portfolio.totalUnrealized;
  const tone = (v: number | null) => (v === null ? undefined : v > 0 ? 'pos' : v < 0 ? 'neg' : undefined);

  return (
    <>
      <header className="topbar">
        <div>
          <h1>سبد دارایی</h1>
          <div className="topbar-sub">برای محاسبه سود محقق‌نشده، قیمت روز هر نماد را ثبت کنید.</div>
        </div>
      </header>

      <div className="page-grid">
        <div className="cols-4" style={{ display: 'grid', gap: 16 }}>
          <Kpi label="تعداد موقعیت باز" value={fmt.n(portfolio.positions.length)} note={`${fmt.n(portfolio.unpricedCount)} نماد بدون قیمت`} />
          <Kpi label="بهای تمام‌شده" value={fmt.toman(portfolio.totalCost)} />
          <Kpi label="ارزش بازار" value={portfolio.totalValue === null ? '—' : fmt.toman(portfolio.totalValue)} />
          <Kpi
            label="سود/زیان محقق‌نشده"
            value={totalUnrealized === null ? '—' : formatSignedToman(totalUnrealized, fmt.digits)}
            tone={tone(totalUnrealized)}
          />
        </div>

        <Card title="موقعیت‌های باز">
          {portfolio.positions.length ? (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>نماد</th>
                    <th>تعداد</th>
                    <th>میانگین خرید</th>
                    <th>بهای تمام‌شده</th>
                    <th>آخرین قیمت</th>
                    <th>ارزش بازار</th>
                    <th>سود/زیان</th>
                    <th>بازده</th>
                    <th>وزن</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {portfolio.positions.map((p) => (
                    <tr key={p.instrumentId}>
                      <td><strong>{symbolOf(p.instrumentId)}</strong></td>
                      <td className="num">{fmt.n(p.quantity)}</td>
                      <td className="num">{fmt.n(p.avgPrice)}</td>
                      <td className="num">{fmt.n(p.costBasis)}</td>
                      <td className="num">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setPriceFor(p.instrumentId);
                            setPriceText(p.lastPrice ? String(p.lastPrice) : '');
                            setDateText(p.lastPriceDate ? fmt.date(p.lastPriceDate) : fmt.date(todayIso()));
                            setError('');
                          }}
                        >
                          {p.lastPrice === null ? 'ثبت قیمت' : fmt.n(p.lastPrice)}
                        </button>
                        {p.lastPriceDate && <div className="tiny muted">{fmt.date(p.lastPriceDate)}</div>}
                      </td>
                      <td className="num">{p.marketValue === null ? '—' : fmt.n(p.marketValue)}</td>
                      <td className={`num ${tone(p.unrealizedPnl) ?? ''}`}>
                        {p.unrealizedPnl === null ? '—' : formatSignedToman(p.unrealizedPnl, fmt.digits)}
                      </td>
                      <td className={`num ${tone(p.unrealizedBp) ?? ''}`}>{p.unrealizedBp === null ? '—' : fmt.bp(p.unrealizedBp)}</td>
                      <td className="num">{p.weightBp === null ? '—' : fmt.bp(p.weightBp)}</td>
                      <td className="nowrap small muted">از صفحه معاملات</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>هیچ موقعیت بازی ندارید. با ثبت خرید، موقعیت‌ها اینجا ساخته می‌شوند.</Empty>
          )}
        </Card>

        <div className="page-grid cols-2">
          <Card title="تاریخچه قیمت‌ها">
            {db.prices.length ? (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr><th>تاریخ</th><th>نماد</th><th>قیمت</th></tr>
                  </thead>
                  <tbody>
                    {db.prices
                      .slice()
                      .sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : -1))
                      .slice(0, 12)
                      .map((p) => (
                        <tr key={p.id}>
                          <td>{fmt.date(p.recordedAt)}</td>
                          <td>{symbolOf(p.instrumentId)}</td>
                          <td className="num">{fmt.toman(p.price)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>قیمتی ثبت نشده است.</Empty>
            )}
          </Card>

          <Card title="خلاصه معاملات">
            <div className="stack small">
              <div className="row-between"><span className="muted"> خریدها</span><span className="num">{fmt.n(countType(db.transactions, 'buy'))}</span></div>
              <div className="row-between"><span className="muted"> فروش‌ها</span><span className="num">{fmt.n(countType(db.transactions, 'sell'))}</span></div>
              <div className="row-between"><span className="muted"> چرخه‌های کامل (معامله بسته‌شده)</span><span className="num">{fmt.n(ledger.cycles.length)}</span></div>
              <div className="row-between"><span className="muted"> نمادهای ثبت‌شده</span><span className="num">{fmt.n(db.instruments.length)}</span></div>
              <div className="row-between"><span className="muted"> آخرین تاریخ قیمت</span><span>{db.prices.length ? fmt.date(db.prices[db.prices.length - 1].recordedAt) : '—'}</span></div>
            </div>
          </Card>
        </div>
      </div>

      {priceFor && (
        <Modal
          title={`ثبت قیمت ${symbolOf(priceFor)}`}
          onClose={() => setPriceFor(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setPriceFor(null)}>انصراف</button>
              <button type="button" className="btn btn-primary" onClick={savePrice}>ذخیره</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label="قیمت هر سهم (تومان) *">
              <input className="input num" inputMode="numeric" value={priceText} onChange={(e) => setPriceText(e.target.value)} />
            </Field>
            <Field label="تاریخ">
              <input className="input" value={dateText} onChange={(e) => setDateText(e.target.value)} placeholder={formatJalali(todayIso())} />
            </Field>
          </div>
          {error && <p className="error-text" style={{ marginTop: 10 }}>{error}</p>}
        </Modal>
      )}
    </>
  );
}

function countType(list: { type: string }[], type: string): number {
  return list.filter((t) => t.type === type).length;
}
