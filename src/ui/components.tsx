import { useEffect, type ReactNode } from 'react';

export function Card({ title, actions, children, className = '' }: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || actions) && (
        <div className="card-head">
          {typeof title === 'string' ? <h2>{title}</h2> : title}
          {actions ? <div className="row">{actions}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, note, tone }: {
  label: string;
  value: string;
  note?: string;
  tone?: 'pos' | 'neg';
}) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <span className={`kpi-value ${tone ?? ''}`.trim()}>{value}</span>
      {note ? <span className="kpi-note">{note}</span> : null}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Modal({ title, onClose, children, footer, layer = 60 }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  layer?: number;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title} style={{ zIndex: layer }} onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <div className="modal">
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="بستن">✕</button>
        </div>
        {children}
        {footer ? <div className="modal-actions">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Field({ label, hint, error, children, className = '' }: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`field ${className}`.trim()}>
      <label>{label}</label>
      {children}
      {error ? <span className="error-text">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Tabs<T extends string>({ value, options, onChange }: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  return (
    <div className="pill-tabs" role="tablist">
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- charts (hand-written SVG) ---------------- */

export function BarChart({ points, height = 190, colorFor }: {
  points: { label: string; value: number }[];
  height?: number;
  colorFor?: (value: number) => string;
}) {
  if (!points.length) return <Empty>داده‌ای برای نمایش نیست.</Empty>;
  const width = Math.max(320, points.length * 46);
  const padTop = 16;
  const padBottom = 26;
  const padSide = 8;
  const maxAbs = Math.max(1, ...points.map((p) => Math.abs(p.value)));
  const zeroY = padTop + ((height - padTop - padBottom) * maxAbs) / (maxAbs * 2);
  const scale = (height - padTop - padBottom) / (maxAbs * 2);
  const barWidth = Math.min(28, (width - padSide * 2) / points.length - 10);
  const labelStep = Math.ceil(points.length / 14);

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg width={width} height={height} role="img" aria-label="نمودار ستونی">
        <line x1={0} x2={width} y1={zeroY} y2={zeroY} stroke="var(--border)" strokeWidth={1} />
        {points.map((p, i) => {
          const x = padSide + (i + 0.5) * ((width - padSide * 2) / points.length);
          const h = Math.max(1, Math.abs(p.value) * scale);
          const y = p.value >= 0 ? zeroY - h : zeroY;
          const color = colorFor ? colorFor(p.value) : p.value >= 0 ? 'var(--success)' : 'var(--danger)';
          return (
            <g key={`${p.label}-${i}`}>
              <rect x={x - barWidth / 2} y={y} width={barWidth} height={h} rx={4} fill={color}>
                <title>{`${p.label}: ${p.value.toLocaleString('en-US')}`}</title>
              </rect>
              {i % labelStep === 0 && (
                <text x={x} y={height - 8} textAnchor="middle" fontSize={10} fill="var(--muted)">
                  {p.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function LineChart({ points, height = 190, color = 'var(--primary)' }: {
  points: { label: string; value: number }[];
  height?: number;
  color?: string;
}) {
  if (points.length < 2) return <Empty>برای نمودار خطی حداقل دو نقطه لازم است.</Empty>;
  const width = Math.max(320, points.length * 40);
  const padTop = 14;
  const padBottom = 24;
  const padSide = 10;
  const values = points.map((p) => p.value);
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const span = max - min || 1;
  const x = (i: number) => padSide + (i * (width - padSide * 2)) / (points.length - 1);
  const y = (v: number) => padTop + ((max - v) * (height - padTop - padBottom)) / span;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const area = `${path} L ${x(points.length - 1).toFixed(1)} ${height - padBottom} L ${x(0).toFixed(1)} ${height - padBottom} Z`;
  const labelStep = Math.ceil(points.length / 8);

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg width={width} height={height} role="img" aria-label="نمودار خطی">
        <line x1={0} x2={width} y1={y(0)} y2={y(0)} stroke="var(--border)" strokeDasharray="3 4" />
        <path d={area} fill={color} opacity={0.1} />
        <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={`${p.label}-${i}`}>
            <circle cx={x(i)} cy={y(p.value)} r={2.6} fill={color}>
              <title>{`${p.label}: ${p.value.toLocaleString('en-US')}`}</title>
            </circle>
            {i % labelStep === 0 && (
              <text x={x(i)} y={height - 6} textAnchor="middle" fontSize={10} fill="var(--muted)">
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function DistributionBar({ items }: {
  items: { label: string; value: number; tone?: 'pos' | 'neg' }[];
}) {
  const total = items.reduce((sum, i) => sum + Math.abs(i.value), 0);
  if (!total) return <Empty>داده‌ای ثبت نشده است.</Empty>;
  return (
    <div className="stack">
      {items.map((i) => (
        <div className="progress-row" key={i.label}>
          <span className="nowrap" title={i.label}>{i.label}</span>
          <span className="bar-track">
            <span
              className="bar-fill"
              style={{
                width: `${Math.max(2, Math.round((Math.abs(i.value) / total) * 100))}%`,
                background: i.tone === 'neg' ? 'var(--danger)' : i.tone === 'pos' ? 'var(--success)' : 'var(--primary)',
              }}
            />
          </span>
          <span className={`num small center ${i.tone ?? ''}`.trim()}>{i.value}</span>
        </div>
      ))}
    </div>
  );
}
