import { useRef, useState } from 'react';
import { useStore } from '../../data/store';
import { Card, Empty, Field, Kpi } from '../components';
import { FEE_PRESET_IRAN, formatScaled, parseAmount, parseScaled } from '../../core/money';
import { backupFilename, downloadText, parseBackup } from '../../data/storage';
import { KPI_DEFS, uid } from '../../domain/types';
import type { CostMethod, DigitMode, ThemeMode } from '../../domain/types';

export function SettingsPage() {
  const { db, fmt, update, saveSettings, replaceAll, reset, symbolOf } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [newStrategy, setNewStrategy] = useState('');
  const [reminder, setReminder] = useState({ title: '', time: '09:00' });
  const settings = db.settings;
  const feeText = (milli: number) => formatScaled(milli, 10000, 4, 'en');

  const flash = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2500);
  };

  const exportBackup = () => {
    downloadText(backupFilename(fmt.today), JSON.stringify(db, null, 2));
    flash('نسخه پشتیبان دانلود شد.');
  };

  const importBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseBackup(text);
      if (!window.confirm('داده‌های فعلی با فایل پشتیبان جایگزین شوند؟')) return;
      replaceAll(parsed);
      flash('بازیابی انجام شد.');
    } catch {
      flash('فایل پشتیبان خوانده نشد.');
    }
  };

  const usedInstrumentIds = new Set(db.transactions.map((t) => t.instrumentId));

  return (
    <>
      <header className="topbar">
        <div>
          <h1>تنظیمات</h1>
          <div className="topbar-sub">همه داده‌ها روی همین دستگاه می‌مانند. پشتیبان بگیرید.</div>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" onClick={exportBackup}>دانلود پشتیبان</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>بازیابی از فایل</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importBackup(file);
              e.target.value = '';
            }}
          />
        </div>
      </header>

      {message && <div className="toast">{message}</div>}

      <div className="page-grid cols-2">
        <Card title="نمایش">
          <div className="form-grid">
            <Field label="نوع رقم">
              <select className="select" value={settings.digits} onChange={(e) => saveSettings({ digits: e.target.value as DigitMode })}>
                <option value="fa">فارسی (۱۲۳)</option>
                <option value="en">لاتین (123)</option>
              </select>
            </Field>
            <Field label="پوسته">
              <select className="select" value={settings.theme} onChange={(e) => saveSettings({ theme: e.target.value as ThemeMode })}>
                <option value="system">مطابق سیستم</option>
                <option value="light">روشن</option>
                <option value="dark">تاریک</option>
              </select>
            </Field>
            <Field label="حداقل نمونه برای بینش" hint="زیر این تعداد، بینش ساخته نمی‌شود.">
              <input
                className="input num"
                inputMode="numeric"
                value={String(settings.minSample)}
                onChange={(e) => {
                  const n = parseAmount(e.target.value);
                  if (n !== null && n >= 1) saveSettings({ minSample: n });
                }}
              />
            </Field>
          </div>
        </Card>

        <Card title="محاسبه سود">
          <div className="form-grid">
            <Field label="روش بهای تمام‌شده">
              <select className="select" value={settings.costMethod} onChange={(e) => saveSettings({ costMethod: e.target.value as CostMethod })}>
                <option value="average">میانگین موزون</option>
                <option value="fifo">FIFO (قدیمی‌ترین خرید اول)</option>
              </select>
            </Field>
            <Field label="واحد پول">
              <input className="input" value="تومان" disabled />
            </Field>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>
            تغییر روش، سود محقق‌شده همه معاملات را دوباره محاسبه می‌کند.
          </p>
        </Card>

        <Card
          title="کارمزدها"
          actions={
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => saveSettings({ fees: { ...FEE_PRESET_IRAN } })}
              title="کارمزد پیش‌فرض کارگزاران ایرانی"
            >
              اعمال پیش‌فرض ایران
            </button>
          }
        >
          <div className="form-grid">
            <Field label="کارمزد خرید (درصد)" hint="مثال: 0.3712">
              <input
                className="input num"
                value={feeText(settings.fees.buyCommissionMilli)}
                onChange={(e) => {
                  const v = parseScaled(e.target.value, 10000);
                  if (v !== null) saveSettings({ fees: { ...settings.fees, buyCommissionMilli: v } });
                }}
              />
            </Field>
            <Field label="کارمزد فروش (درصد)">
              <input
                className="input num"
                value={feeText(settings.fees.sellCommissionMilli)}
                onChange={(e) => {
                  const v = parseScaled(e.target.value, 10000);
                  if (v !== null) saveSettings({ fees: { ...settings.fees, sellCommissionMilli: v } });
                }}
              />
            </Field>
            <Field label="مالیات فروش (درصد)">
              <input
                className="input num"
                value={feeText(settings.fees.sellTaxMilli)}
                onChange={(e) => {
                  const v = parseScaled(e.target.value, 10000);
                  if (v !== null) saveSettings({ fees: { ...settings.fees, sellTaxMilli: v } });
                }}
              />
            </Field>
            <Field label="حداقل کارمزد (تومان)">
              <input
                className="input num"
                inputMode="numeric"
                value={String(settings.fees.minFee)}
                onChange={(e) => {
                  const v = parseAmount(e.target.value);
                  saveSettings({ fees: { ...settings.fees, minFee: v ?? 0 } });
                }}
              />
            </Field>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>
            نرخ‌ها فقط عدد پیش‌فرض هستند. نرخ واقعی کارگزار خود را وارد کنید. مبلغ کارمزد هنگام ثبت معامله خودکار محاسبه می‌شود.
          </p>
        </Card>

        <Card title="نقدینگی">
          <div className="form-grid">
            <Field label="محاسبه موجودی نقد">
              <select
                className="select"
                value={settings.cashEnabled ? 'yes' : 'no'}
                onChange={(e) => saveSettings({ cashEnabled: e.target.value === 'yes' })}
              >
                <option value="no">خاموش</option>
                <option value="yes">روشن</option>
              </select>
            </Field>
            <Field label="موجودی اولیه (تومان)">
              <input
                className="input num"
                inputMode="numeric"
                value={String(settings.openingCash)}
                onChange={(e) => saveSettings({ openingCash: parseAmount(e.target.value) ?? 0 })}
              />
            </Field>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>
            موجودی نقد = موجودی اولیه − خریدها + فروش‌ها (با کارمزد).
          </p>
        </Card>

        <Card title="شاخص‌های داشبورد" className="span-2">
          <div className="chip-row">
            {KPI_DEFS.map((k) => {
              const active = settings.visibleKpis.includes(k.id);
              return (
                <button
                  key={k.id}
                  type="button"
                  className="chip"
                  aria-pressed={active}
                  onClick={() =>
                    saveSettings({
                      visibleKpis: active
                        ? settings.visibleKpis.filter((id) => id !== k.id)
                        : [...settings.visibleKpis, k.id],
                    })
                  }
                >
                  {k.label}
                </button>
              );
            })}
          </div>
          <p className="hint" style={{ marginTop: 8 }}>
            این فهرست برای شخصی‌سازی داشبورد شماست. داشبورد فعلی چهار شاخص اصلی را نشان می‌دهد.
          </p>
        </Card>

        <Card title="نمادها" className="span-2">
          {db.instruments.length ? (
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>نماد</th><th>شرکت</th><th>بازار</th><th>صنعت</th><th>معاملات</th><th /></tr></thead>
                <tbody>
                  {db.instruments.map((i) => (
                    <tr key={i.id}>
                      <td><strong>{i.symbol}</strong></td>
                      <td className="small">{i.companyName}</td>
                      <td className="small">{i.market === 'bourse' ? 'بورس' : i.market === 'farabourse' ? 'فرابورس' : 'سایر'}</td>
                      <td className="small">{i.sector ?? '—'}</td>
                      <td className="num">{fmt.n(db.transactions.filter((t) => t.instrumentId === i.id).length)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          style={{ color: 'var(--danger)' }}
                          disabled={usedInstrumentIds.has(i.id)}
                          title={usedInstrumentIds.has(i.id) ? 'نماد دارای معامله است و حذف نمی‌شود.' : ''}
                          onClick={() => {
                            if (window.confirm(`نماد ${i.symbol} حذف شود؟`)) {
                              update((draft) => {
                                draft.instruments = draft.instruments.filter((x) => x.id !== i.id);
                              });
                            }
                          }}
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>نمادی ثبت نشده است. از صفحه معاملات نماد اضافه کنید.</Empty>
          )}
        </Card>

        <Card title="استراتژی‌ها">
          <div className="stack">
            {db.strategies.map((s) => (
              <div key={s.id} className="row-between">
                <div>
                  <strong className="small">{s.name}</strong>
                  <div className="tiny muted">{s.description}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    if (db.transactions.some((t) => t.strategyId === s.id)) {
                      flash('این استراتژی در معاملات استفاده شده و حذف نمی‌شود.');
                      return;
                    }
                    if (window.confirm(`استراتژی «${s.name}» حذف شود؟`)) {
                      update((draft) => {
                        draft.strategies = draft.strategies.filter((x) => x.id !== s.id);
                      });
                    }
                  }}
                >
                  حذف
                </button>
              </div>
            ))}
            <div className="row">
              <input
                className="input grow"
                placeholder="نام استراتژی جدید"
                value={newStrategy}
                onChange={(e) => setNewStrategy(e.target.value)}
              />
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (!newStrategy.trim()) return;
                  update((draft) => {
                    draft.strategies.push({ id: uid('strategy'), name: newStrategy.trim(), createdAt: new Date().toISOString() });
                  });
                  setNewStrategy('');
                }}
              >
                افزودن
              </button>
            </div>
          </div>
        </Card>

        <Card title="یادآورها">
          <div className="stack">
            {db.reminders.length ? (
              db.reminders.map((r) => (
                <div key={r.id} className="row-between">
                  <div className="small">
                    <strong>{r.title}</strong> <span className="muted">— {r.time}</span>
                  </div>
                  <div className="row">
                    <label className="tiny muted" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={r.enabled}
                        onChange={(e) =>
                          update((draft) => {
                            const item = draft.reminders.find((x) => x.id === r.id);
                            if (item) item.enabled = e.target.checked;
                          })
                        }
                      />
                      فعال
                    </label>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => update((draft) => { draft.reminders = draft.reminders.filter((x) => x.id !== r.id); })}
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="small muted">یادآوری ثبت نشده است.</p>
            )}
            <div className="row">
              <input className="input grow" placeholder="عنوان یادآور" value={reminder.title} onChange={(e) => setReminder({ ...reminder, title: e.target.value })} />
              <input className="input" style={{ width: 90 }} value={reminder.time} onChange={(e) => setReminder({ ...reminder, time: e.target.value })} />
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (!reminder.title.trim()) return;
                  update((draft) => {
                    draft.reminders.push({ id: uid('reminder'), title: reminder.title.trim(), time: reminder.time, enabled: true, kind: 'custom' });
                  });
                  setReminder({ title: '', time: '09:00' });
                }}
              >
                افزودن
              </button>
            </div>
            <p className="hint">
              یادآورها فقط ذخیره می‌شوند؛ این نسخه اعلان سیستمی نمی‌فرستد.
            </p>
          </div>
        </Card>

        <Card title="داده‌ها و پشتیبان">
          <div className="page-grid cols-4" style={{ gap: 10, marginBottom: 12 }}>
            <Kpi label="نمادها" value={fmt.n(db.instruments.length)} />
            <Kpi label="معاملات" value={fmt.n(db.transactions.length)} />
            <Kpi label="یادداشت‌ها" value={fmt.n(db.journal.length)} />
            <Kpi label="قیمت‌ها" value={fmt.n(db.prices.length)} />
          </div>
          <div className="row">
            <button type="button" className="btn" onClick={exportBackup}>دانلود پشتیبان JSON</button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (window.confirm('همه داده‌ها پاک شوند؟ این کار قابل بازگشت نیست.')) {
                  reset();
                  flash('همه داده‌ها پاک شد.');
                }
              }}
            >
              پاک کردن همه داده‌ها
            </button>
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            فایل پشتیبان شامل همه معاملات، قیمت‌ها، یادداشت‌ها و تنظیمات است. آن را جای امن نگه دارید.
          </p>
        </Card>

        <Card title="درباره">
          <div className="stack small">
            <div className="row-between"><span className="muted">نسخه</span><span className="num">۱٫۰٫۰</span></div>
            <div className="row-between"><span className="muted">مرورگر ذخیره‌سازی</span><span>IndexedDB با پشتیبان localStorage</span></div>
            <div className="row-between"><span className="muted">نماد فعال اول</span><span>{db.instruments[0] ? symbolOf(db.instruments[0].id) : '—'}</span></div>
            <p className="muted">
              تحلیل‌یار یک برنامه محلی است. هیچ داده‌ای به سرور فرستاده نمی‌شود.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
