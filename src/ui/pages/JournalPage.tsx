import { useMemo, useState } from 'react';
import { useStore } from '../../data/store';
import { Card, Empty, Field, Modal, Tabs } from '../components';
import { parseJalali } from '../../core/jalali';
import { JOURNAL_TYPES, EMOTIONS, uid } from '../../domain/types';
import type { JournalEntry, JournalType, Tri } from '../../domain/types';

type Filter = 'all' | JournalType;

function emptyEntry(todayText: string): JournalEntry {
  const now = new Date().toISOString();
  return {
    id: uid('journal'),
    title: '',
    content: '',
    date: parseJalali(todayText) ?? new Date().toISOString().slice(0, 10),
    type: 'daily',
    instrumentId: null,
    plan: '',
    action: '',
    followedRules: null,
    emotion: null,
    learned: '',
    improve: '',
    createdAt: now,
    updatedAt: now,
  };
}

export function JournalPage() {
  const { db, fmt, saveJournal, removeJournal } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [draft, setDraft] = useState<JournalEntry | null>(null);
  const [dateText, setDateText] = useState(fmt.date(fmt.today));
  const [error, setError] = useState('');

  const entries = useMemo(
    () =>
      db.journal
        .filter((j) => (filter === 'all' ? true : j.type === filter))
        .slice()
        .sort((a, b) => (a.date === b.date ? (a.updatedAt < b.updatedAt ? 1 : -1) : a.date < b.date ? 1 : -1)),
    [db.journal, filter],
  );

  const openNew = () => {
    setDraft(emptyEntry(fmt.date(fmt.today)));
    setDateText(fmt.date(fmt.today));
    setError('');
  };

  const openEdit = (entry: JournalEntry) => {
    setDraft({ ...entry });
    setDateText(fmt.date(entry.date));
    setError('');
  };

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) {
      setError('عنوان را وارد کنید.');
      return;
    }
    const date = parseJalali(dateText);
    if (!date) {
      setError('تاریخ معتبر نیست. نمونه: ۱۴۰۵/۰۹/۲۳');
      return;
    }
    saveJournal({ ...draft, date, title: draft.title.trim(), updatedAt: new Date().toISOString() });
    setDraft(null);
  };

  return (
    <>
      <header className="topbar">
        <div>
          <h1>دفترچه معاملات</h1>
          <div className="topbar-sub">برنامه، بررسی روز، اشتباه‌ها و درس‌ها را اینجا بنویسید.</div>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>+ یادداشت جدید</button>
      </header>

      <Card>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <Tabs
            value={filter}
            onChange={setFilter}
            options={[{ id: 'all' as Filter, label: 'همه' }, ...JOURNAL_TYPES.map((t) => ({ id: t.id as Filter, label: t.label }))]}
          />
        </div>

        {entries.length ? (
          <div className="stack">
            {entries.map((entry) => (
              <article key={entry.id} className="card" style={{ padding: 14 }}>
                <div className="row-between">
                  <div className="row">
                    <span className="badge primary">{JOURNAL_TYPES.find((t) => t.id === entry.type)?.label}</span>
                    <strong>{entry.title}</strong>
                  </div>
                  <div className="row">
                    <span className="tiny muted">{fmt.date(entry.date)}</span>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => openEdit(entry)}>ویرایش</button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => {
                        if (window.confirm('این یادداشت حذف شود؟')) removeJournal(entry.id);
                      }}
                    >
                      حذف
                    </button>
                  </div>
                </div>
                {entry.content && <p className="small" style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}>{entry.content}</p>}
                <div className="row tiny muted" style={{ marginTop: 8 }}>
                  {entry.emotion && <span>احساس: {EMOTIONS.find((e) => e.id === entry.emotion)?.label}</span>}
                  {entry.followedRules && <span>پایبندی به قواعد: {entry.followedRules === 'yes' ? 'بله' : entry.followedRules === 'no' ? 'نه' : '—'}</span>}
                  {entry.learned && <span>درس: {entry.learned}</span>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty>هنوز یادداشتی ندارید. با «یادداشت جدید» شروع کنید.</Empty>
        )}
      </Card>

      {draft && (
        <Modal
          title={db.journal.some((j) => j.id === draft.id) ? 'ویرایش یادداشت' : 'یادداشت جدید'}
          onClose={() => setDraft(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setDraft(null)}>انصراف</button>
              <button type="button" className="btn btn-primary" onClick={save}>ذخیره</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label="عنوان *" className="full">
              <input className="input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="نوع">
              <select className="select" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as JournalType })}>
                {JOURNAL_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </Field>
            <Field label="تاریخ">
              <input className="input" value={dateText} onChange={(e) => setDateText(e.target.value)} />
            </Field>
            <Field label="نماد (اختیاری)">
              <select className="select" value={draft.instrumentId ?? ''} onChange={(e) => setDraft({ ...draft, instrumentId: e.target.value || null })}>
                <option value="">—</option>
                {db.instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol}</option>)}
              </select>
            </Field>
            <Field label="احساس">
              <select className="select" value={draft.emotion ?? ''} onChange={(e) => setDraft({ ...draft, emotion: (e.target.value || null) as JournalEntry['emotion'] })}>
                <option value="">—</option>
                {EMOTIONS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
              </select>
            </Field>
            <Field label="متن یادداشت" className="full">
              <textarea className="textarea" value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} />
            </Field>
            <Field label="برنامه" className="full">
              <textarea className="textarea" value={draft.plan ?? ''} onChange={(e) => setDraft({ ...draft, plan: e.target.value })} />
            </Field>
            <Field label="اقدام انجام‌شده" className="full">
              <textarea className="textarea" value={draft.action ?? ''} onChange={(e) => setDraft({ ...draft, action: e.target.value })} />
            </Field>
            <Field label="قواعد را رعایت کردم؟">
              <select className="select" value={draft.followedRules ?? ''} onChange={(e) => setDraft({ ...draft, followedRules: (e.target.value || null) as Tri | null })}>
                <option value="">—</option>
                <option value="yes">بله</option>
                <option value="no">نه</option>
                <option value="na">قاعده‌ای نداشتم</option>
              </select>
            </Field>
            <Field label="چه یاد گرفتم">
              <input className="input" value={draft.learned ?? ''} onChange={(e) => setDraft({ ...draft, learned: e.target.value })} />
            </Field>
            <Field label="دفعه بعد چه بهتر می‌کنم" className="full">
              <input className="input" value={draft.improve ?? ''} onChange={(e) => setDraft({ ...draft, improve: e.target.value })} />
            </Field>
          </div>
          {error && <p className="error-text" style={{ marginTop: 10 }}>{error}</p>}
        </Modal>
      )}
    </>
  );
}
