interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  sublabel?: string;
  accent?: 'cyan' | 'amber' | 'emerald' | 'rose' | 'indigo' | 'slate';
}

const ACCENT_MAP: Record<NonNullable<MetricCardProps['accent']>, string> = {
  cyan: 'border-l-cyan-400 text-cyan-300',
  amber: 'border-l-amber-400 text-amber-300',
  emerald: 'border-l-emerald-400 text-emerald-300',
  rose: 'border-l-rose-400 text-rose-300',
  indigo: 'border-l-indigo-400 text-indigo-300',
  slate: 'border-l-slate-500 text-slate-100',
};

export function MetricCard({ label, value, unit, sublabel, accent = 'slate' }: MetricCardProps) {
  return (
    <div className={`panel border-l-2 px-3.5 py-2.5 ${ACCENT_MAP[accent].split(' ')[0]}`}>
      <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className={`font-mono text-lg font-semibold tabular-nums ${ACCENT_MAP[accent].split(' ')[1]}`}>
          {value}
        </span>
        {unit && <span className="font-mono text-[11px] text-slate-400">{unit}</span>}
      </div>
      {sublabel && <div className="mt-0.5 text-[10px] text-slate-500">{sublabel}</div>}
    </div>
  );
}
