import { useEffect, useState } from 'react';
import { useStore } from '../data/store';
import { DashboardPage } from './pages/DashboardPage';
import { TradesPage } from './pages/TradesPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { PsychologyPage } from './pages/PsychologyPage';
import { JournalPage } from './pages/JournalPage';
import { CalendarPage } from './pages/CalendarPage';
import { SettingsPage } from './pages/SettingsPage';

export type PageId =
  | 'dashboard'
  | 'trades'
  | 'portfolio'
  | 'analytics'
  | 'psychology'
  | 'journal'
  | 'calendar'
  | 'settings';

const NAV: { id: PageId; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'داشبورد', icon: '▦' },
  { id: 'trades', label: 'معاملات', icon: '⇅' },
  { id: 'portfolio', label: 'سبد دارایی', icon: '◫' },
  { id: 'analytics', label: 'تحلیل و گزارش', icon: '◔' },
  { id: 'psychology', label: 'روان‌شناسی', icon: '◍' },
  { id: 'journal', label: 'دفترچه', icon: '✎' },
  { id: 'calendar', label: 'تقویم', icon: '▦' },
  { id: 'settings', label: 'تنظیمات', icon: '⚙' },
];

const MOBILE_NAV: PageId[] = ['dashboard', 'trades', 'portfolio', 'journal', 'settings'];

function parseHash(): { page: PageId; sub: string } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [page, ...rest] = raw.split('/');
  const found = NAV.find((n) => n.id === page);
  return { page: found ? found.id : 'dashboard', sub: rest.join('/') };
}

export function App() {
  const { ready, db, fmt } = useStore();
  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (page: PageId, sub = '') => {
    window.location.hash = `#${page}${sub ? `/${sub}` : ''}`;
  };

  const page = route.page;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">ت</span>
          <div>
            <strong>تحلیل‌یار</strong>
            <small>دفترچه معاملات بورس تهران</small>
          </div>
        </div>
        <nav className="nav" aria-label="منوی اصلی">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-item"
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <span className="nav-icon" aria-hidden>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div>امروز: {fmt.dateLong(fmt.today)}</div>
          <div className="tiny">داده‌ها فقط روی همین دستگاه ذخیره می‌شوند.</div>
        </div>
      </aside>

      <main className="main">
        {!ready ? (
          <div className="card center">در حال بارگذاری داده‌ها…</div>
        ) : (
          <>
            {page === 'dashboard' && <DashboardPage navigate={navigate} />}
            {page === 'trades' && <TradesPage autoNew={route.sub === 'new'} />}
            {page === 'portfolio' && <PortfolioPage />}
            {page === 'analytics' && <AnalyticsPage />}
            {page === 'psychology' && <PsychologyPage />}
            {page === 'journal' && <JournalPage />}
            {page === 'calendar' && <CalendarPage />}
            {page === 'settings' && <SettingsPage />}
          </>
        )}
        <div className="tiny muted center" style={{ marginTop: 24 }}>
          تحلیل‌یار ۱.۰ — همه مبالغ به تومان — {fmt.n(db.instruments.length)} نماد، {fmt.n(db.transactions.length)} معامله
        </div>
      </main>

      <nav className="mobile-nav" aria-label="منوی موبایل">
        {MOBILE_NAV.map((id) => {
          const item = NAV.find((n) => n.id === id)!;
          return (
            <button
              key={id}
              type="button"
              aria-current={page === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <span className="nav-icon" aria-hidden>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
