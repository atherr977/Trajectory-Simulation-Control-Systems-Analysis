interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  sublabel?: string;
  accent?: 'cyan' | 'amber' | 'emerald' | 'rose' | 'indigo' | 'slate';
}

const ACCENT_STYLE: Record<NonNullable<MetricCardProps['accent']>, { bar: string; val: string }> = {
  cyan: { bar: 'var(--accent)', val: 'var(--accent)' },
  amber: { bar: 'var(--amber)', val: 'var(--amber)' },
  emerald: { bar: 'var(--teal)', val: 'var(--teal)' },
  rose: { bar: 'var(--rose)', val: 'var(--rose)' },
  indigo: { bar: 'var(--indigo)', val: 'var(--indigo)' },
  slate: { bar: 'var(--border-strong)', val: 'var(--text-primary)' },
};

export function MetricCard({ label, value, unit, sublabel, accent = 'slate' }: MetricCardProps) {
  const tone = ACCENT_STYLE[accent];
  return (
    <div
      className="panel px-3.5 py-3"
      style={{ borderTop: `2px solid ${tone.bar}` }}
    >
      <div
        className="text-[11px] font-medium"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span
          className="font-mono text-[17px] font-semibold leading-tight tabular-nums"
          style={{ color: tone.val }}
        >
          {value}
        </span>
        {unit && (
          <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {unit}
          </span>
        )}
      </div>
      {sublabel && (
        <div className="mt-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {sublabel}
        </div>
      )}
    </div>
  );
}
