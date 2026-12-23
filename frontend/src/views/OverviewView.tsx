import {
  Activity,
  ArrowRight,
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
      {/* Intro section */}
      <div className="panel grid gap-6 p-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
            Jadavpur University · Electronics &amp; Telecommunication Engineering
          </div>
          <h2
            className="text-2xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Trajectory Simulation &amp; Dispersion Analysis
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            An interactive engineering workspace built around a modular point-mass trajectory
            simulation project. Experiment with aerodynamic drag, wind, altitude-dependent ISA
            atmosphere, numerical ODE solvers, Monte Carlo uncertainty, classical second-order
            control responses, and planar proportional-navigation kinematics.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button type="button" onClick={() => onNavigate('simulator')} className="btn-primary">
              <Play className="h-3.5 w-3.5" />
              Open Trajectory Simulator
            </button>
            <button
              type="button"
              onClick={onRunBaseline}
              disabled={loading}
              className="btn-secondary"
            >
              {loading ? 'Running…' : 'Run Baseline Simulation'}
            </button>
          </div>
        </div>

        <div
          className="flex flex-col justify-between gap-3 rounded-lg border p-4"
          style={{
            borderColor: 'var(--border-color)',
            backgroundColor: 'var(--bg-inset)',
          }}
        >
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Session Status</span>
              <span className="font-mono font-semibold" style={{ color: 'var(--teal)' }}>
                {status?.status ?? 'Idle'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Total Simulations</span>
              <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                {status?.total_simulations ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Active Solver</span>
              <span className="font-mono font-medium" style={{ color: 'var(--accent)' }}>
                {m?.solver ?? p?.solver ?? 'RK45'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Atmosphere Mode</span>
              <span className="font-mono uppercase" style={{ color: 'var(--text-primary)' }}>
                {p?.atmosphereModel ?? 'constant'}
              </span>
            </div>
          </div>
          {status?.engine && (
            <div className="callout-amber p-2.5 text-[11px] leading-snug">
              <strong>Engine:</strong> {status.engine.engine_label}
            </div>
          )}
        </div>
      </div>

      {/* Key metrics */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          Latest Trajectory Metrics &amp; Parameters
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <MetricCard label="Initial Velocity" value={p ? p.v0.toFixed(1) : '—'} unit="m/s" />
          <MetricCard label="Launch Angle" value={p ? p.launchAngleDeg.toFixed(1) : '—'} unit="deg" />
          <MetricCard label="Max Altitude" value={m ? m.max_altitude_m.toFixed(1) : '—'} unit="m" accent="amber" />
          <MetricCard label="Horizontal Range" value={m ? m.range_m.toFixed(1) : '—'} unit="m" accent="cyan" />
          <MetricCard label="Flight Duration" value={m ? m.flight_time_s.toFixed(2) : '—'} unit="s" />
          <MetricCard label="Terminal Velocity" value={m ? m.terminal_speed_mps.toFixed(1) : '—'} unit="m/s" accent="emerald" />
          <MetricCard label="Impact Angle" value={m ? m.impact_angle_deg.toFixed(1) : '—'} unit="deg" accent="rose" />
          <MetricCard label="Drag Coefficient" value={p ? p.Cd.toFixed(3) : '—'} unit="Cd" />
          <MetricCard label="Sea-Level Density" value={p ? p.rho.toFixed(3) : '—'} unit="kg/m³" />
          <MetricCard label="Horizontal Wind" value={p ? p.windX.toFixed(1) : '—'} unit="m/s" accent="indigo" />
        </div>
      </div>

      {/* Modules */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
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
                className="panel panel-interactive group flex flex-col justify-between p-4 text-left"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--accent)',
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                      style={{
                        borderColor: 'var(--border-color)',
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {card.tag}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {card.title}
                  </h4>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {card.desc}
                  </p>
                </div>
                <div
                  className="mt-4 flex items-center gap-1 text-xs font-medium"
                  style={{ color: 'var(--accent)' }}
                >
                  Open module
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* History */}
      <div className="panel overflow-hidden">
        <div className="border-b px-4 py-3" style={{ borderColor: 'var(--border-color)' }}>
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Recent Simulation History
          </h3>
        </div>
        {!status || status.history.length === 0 ? (
          <div className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            No simulation runs recorded yet in this session.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead
                className="border-b text-[11px]"
                style={{
                  borderColor: 'var(--border-color)',
                  backgroundColor: 'var(--bg-inset)',
                  color: 'var(--text-muted)',
                }}
              >
                <tr>
                  <th className="px-4 py-2 font-medium">#</th>
                  <th className="px-4 py-2 font-medium">Module</th>
                  <th className="px-4 py-2 font-medium">Summary</th>
                  <th className="px-4 py-2 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {status.history.slice(0, 8).map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b last:border-b-0 transition hover:bg-slate-500/5"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <td className="px-4 py-2 font-mono" style={{ color: 'var(--text-muted)' }}>
                      {entry.id}
                    </td>
                    <td className="px-4 py-2 font-medium" style={{ color: 'var(--accent)' }}>
                      {entry.module}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {entry.summary}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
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
