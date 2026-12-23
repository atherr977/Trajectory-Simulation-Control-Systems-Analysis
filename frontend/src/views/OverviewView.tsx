import {
  Activity,
  ArrowRight,
  Compass,
  GitCompare,
  Play,
  Radar,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { MetricCard } from '../components/MetricCard';
import type { NavSection, SimulationResult, StatusResponse } from '../types';

interface OverviewViewProps {
  status: StatusResponse | null;
  lastSim: SimulationResult | null;
  onNavigate: (section: NavSection) => void;
  onRunBaseline: () => void;
  loading: boolean;
}

const MODULE_CARDS: { id: NavSection; title: string; desc: string; icon: React.ComponentType<{ className?: string }>; tag: string }[] = [
  {
    id: 'simulator',
    title: 'Trajectory Simulator',
    desc: 'Interactive 2D point-mass ODE integration with animated playback, telemetry, drag, wind, thrust, and ISA atmosphere.',
    icon: Play,
    tag: 'Primary',
  },
  {
    id: 'sensitivity',
    title: 'Parameter Analysis',
    desc: 'One-parameter sweeps and local normalized sensitivity indices for launch angle, velocity, Cd, density, wind, and area.',
    icon: TrendingUp,
    tag: 'Sweep',
  },
  {
    id: 'monte-carlo',
    title: 'Monte Carlo Dispersion',
    desc: 'Reproducible 1D downrange uncertainty study reporting Mean, SD, Median, and MAD (explicitly not 2D CEP).',
    icon: Activity,
    tag: 'Stochastic',
  },
  {
    id: 'control',
    title: 'Control Systems',
    desc: 'Illustrative second-order transfer function with Bode magnitude/phase, step & impulse responses, and s-plane poles.',
    icon: SlidersHorizontal,
    tag: 'Illustrative',
  },
  {
    id: 'pn',
    title: 'PN Demonstration',
    desc: 'Corrected planar proportional navigation vs legacy unvalidated LOS-rate equation omitting interceptor velocity.',
    icon: Radar,
    tag: 'Diagnostic',
  },
  {
    id: 'comparison',
    title: 'Model Comparison',
    desc: 'Side-by-side overlay of Constant vs ISA density, vacuum vs drag, launch angles, and ODE solver accuracy benchmarks.',
    icon: GitCompare,
    tag: 'Verification',
  },
];

export function OverviewView({ status, lastSim, onNavigate, onRunBaseline, loading }: OverviewViewProps) {
  const m = lastSim?.metrics ?? status?.last_metrics ?? null;
  const p = lastSim?.params ?? status?.last_params ?? null;

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="panel grid gap-6 p-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-medium text-cyan-300">
            <Compass className="h-3.5 w-3.5" />
            Jadavpur University · Electronics &amp; Telecommunication Engineering
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Trajectory Simulation &amp; Dispersion Analysis
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            An interactive engineering workstation built around a modular point-mass trajectory
            simulation project. Experiment with aerodynamic drag, wind, altitude-dependent ISA
            atmosphere, numerical ODE solvers, Monte Carlo uncertainty, classical second-order
            control responses, and planar proportional-navigation kinematics.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center gap-2 rounded bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              <Play className="h-3.5 w-3.5" />
              Open Trajectory Simulator
            </button>
            <button
              type="button"
              onClick={onRunBaseline}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-cyan-200 disabled:opacity-50"
            >
              {loading ? 'Running…' : 'Run Baseline Simulation'}
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Session Status</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-medium text-emerald-300">
                <span className={`h-2 w-2 rounded-full ${
                  status?.status === 'Running' ? 'bg-amber-400' :
                  status?.status === 'Failed' ? 'bg-rose-400' :
                  status?.status === 'Completed' ? 'bg-emerald-400' : 'bg-slate-400'
                }`} />
                {status?.status ?? 'Idle'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Total Simulations Run</span>
              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                {status?.total_simulations ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Active Solver</span>
              <span className="font-mono text-cyan-300">
                {m?.solver ?? p?.solver ?? 'RK45'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Atmosphere Mode</span>
              <span className="font-mono text-slate-200 uppercase">
                {p?.atmosphereModel ?? 'constant'}
              </span>
            </div>
          </div>
          {status?.engine && (
            <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] leading-snug text-amber-200">
              <strong className="font-semibold">Execution Engine:</strong>{' '}
              {status.engine.engine_label}
            </div>
          )}
        </div>
      </div>

      {/* Key engineering telemetry from latest run */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Latest Trajectory Metrics &amp; Parameters
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <MetricCard label="Initial Velocity" value={p ? p.v0.toFixed(1) : '—'} unit="m/s" accent="slate" />
          <MetricCard label="Launch Angle" value={p ? p.launchAngleDeg.toFixed(1) : '—'} unit="deg" accent="slate" />
          <MetricCard label="Max Altitude" value={m ? m.max_altitude_m.toFixed(1) : '—'} unit="m" accent="amber" />
          <MetricCard label="Horizontal Range" value={m ? m.range_m.toFixed(1) : '—'} unit="m" accent="cyan" />
          <MetricCard label="Flight Duration" value={m ? m.flight_time_s.toFixed(2) : '—'} unit="s" accent="slate" />
          <MetricCard label="Terminal Velocity" value={m ? m.terminal_speed_mps.toFixed(1) : '—'} unit="m/s" accent="emerald" />
          <MetricCard label="Impact Angle" value={m ? m.impact_angle_deg.toFixed(1) : '—'} unit="deg" accent="rose" />
          <MetricCard label="Drag Coefficient" value={p ? p.Cd.toFixed(3) : '—'} unit="Cd" accent="slate" />
          <MetricCard label="Sea-Level Density" value={p ? p.rho.toFixed(3) : '—'} unit="kg/m³" accent="slate" />
          <MetricCard label="Horizontal Wind" value={p ? p.windX.toFixed(1) : '—'} unit="m/s" accent="indigo" />
        </div>
      </div>

      {/* Module Navigation */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Simulation &amp; Analysis Modules
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.id)}
                className="panel group flex flex-col justify-between p-4 text-left transition hover:border-cyan-500/60"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-700 bg-slate-900 text-cyan-300 group-hover:border-cyan-500/50">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded border border-slate-700/80 bg-slate-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {card.tag}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-100 group-hover:text-cyan-200">
                    {card.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-400">{card.desc}</p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-[11px] font-medium text-cyan-400">
                  Launch module
                  <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent simulation log */}
      <div className="panel overflow-hidden">
        <div className="border-b border-slate-800/80 px-4 py-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Recent Simulation History
          </h3>
        </div>
        {!status || status.history.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            No simulation runs recorded yet in this session.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-2 font-medium">#</th>
                  <th className="px-4 py-2 font-medium">Module</th>
                  <th className="px-4 py-2 font-medium">Summary</th>
                  <th className="px-4 py-2 font-medium">Time (UTC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {status.history.slice(0, 8).map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-2 font-mono text-slate-500">{entry.id}</td>
                    <td className="px-4 py-2 font-medium text-cyan-300">{entry.module}</td>
                    <td className="px-4 py-2 font-mono text-[11px] text-slate-200">{entry.summary}</td>
                    <td className="px-4 py-2 font-mono text-[11px] text-slate-400">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
