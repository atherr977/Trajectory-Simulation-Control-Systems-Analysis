import { useEffect, useState } from 'react';
import { GitCompare, Play } from 'lucide-react';
import { api } from '../api';
import { InfoDrawer } from '../components/InfoDrawer';
import { PlotCard } from '../components/PlotCard';
import { chartPalette, useTheme } from '../theme';
import type { AtmosphereProfile, CompareModelsResult, SolverCompareResult, TrajectoryParams } from '../types';

interface ComparisonViewProps {
  baseParams: TrajectoryParams;
}

type PresetId = 'atm' | 'drag' | 'angles' | 'wind';

const PRESETS: { id: PresetId; label: string; desc: string }[] = [
  { id: 'atm', label: 'Constant ρ vs ISA 1976', desc: 'High-speed launch (v₀ = 250 m/s) highlighting altitude-dependent density.' },
  { id: 'drag', label: 'Vacuum vs Aerodynamic Drag', desc: 'Shows energy loss and range reduction due to quadratic drag.' },
  { id: 'angles', label: '35° vs 45° Launch Angle', desc: 'Compares trajectory apex, flight time, and downrange under drag.' },
  { id: 'wind', label: 'Headwind (-10) vs Tailwind (+10)', desc: 'Relative-air drag asymmetry for ±10 m/s horizontal wind.' },
];

export function ComparisonView({ baseParams }: ComparisonViewProps) {
  const { theme } = useTheme();
  const pal = chartPalette(theme);
  const [preset, setPreset] = useState<PresetId>('atm');
  const [cmpResult, setCmpResult] = useState<CompareModelsResult | null>(null);
  const [solverResult, setSolverResult] = useState<SolverCompareResult | null>(null);
  const [atmProfile, setAtmProfile] = useState<AtmosphereProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runPreset = async (pId: PresetId) => {
    setPreset(pId);
    setLoading(true);
    setError(null);
    try {
      let a: TrajectoryParams = { ...baseParams };
      let b: TrajectoryParams = { ...baseParams };
      let la = 'Config A';
      let lb = 'Config B';

      if (pId === 'atm') {
        a = { ...baseParams, v0: 250, tMax: 90, atmosphereModel: 'constant' };
        b = { ...baseParams, v0: 250, tMax: 90, atmosphereModel: 'isa' };
        la = 'Constant ρ (1.225 kg/m³)';
        lb = 'ISA 1976 Atmosphere';
      } else if (pId === 'drag') {
        a = { ...baseParams, Cd: 0, windX: 0, windZ: 0 };
        b = { ...baseParams };
        la = 'Vacuum (Zero Drag)';
        lb = `With Drag (Cd = ${baseParams.Cd})`;
      } else if (pId === 'angles') {
        a = { ...baseParams, launchAngleDeg: 35 };
        b = { ...baseParams, launchAngleDeg: 45 };
        la = 'Launch 35°';
        lb = 'Launch 45°';
      } else if (pId === 'wind') {
        a = { ...baseParams, windX: -10 };
        b = { ...baseParams, windX: 10 };
        la = 'Headwind (-10 m/s)';
        lb = 'Tailwind (+10 m/s)';
      }

      const [cmp, solvers, atm] = await Promise.all([
        api.compareModels({ params_a: a, params_b: b, label_a: la, label_b: lb }),
        api.compareSolvers(baseParams),
        api.getAtmosphereProfile(20000),
      ]);
      setCmpResult(cmp);
      setSolverResult(solvers);
      setAtmProfile(atm);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Comparison failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runPreset('atm');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const metricRows = [
    { key: 'range_m', label: 'Horizontal Range', unit: 'm', digits: 2 },
    { key: 'max_altitude_m', label: 'Maximum Altitude', unit: 'm', digits: 2 },
    { key: 'flight_time_s', label: 'Flight Time', unit: 's', digits: 3 },
    { key: 'terminal_speed_mps', label: 'Terminal Speed', unit: 'm/s', digits: 2 },
    { key: 'impact_angle_deg', label: 'Impact Angle', unit: 'deg', digits: 2 },
    { key: 'energy_loss_pct', label: 'Kinetic Energy Loss', unit: '%', digits: 2 },
  ];

  return (
    <div className="space-y-4">
      <div className="panel grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-4">
        {PRESETS.map((p) => {
          const active = preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => runPreset(p.id)}
              className="rounded-lg border p-3 text-left transition"
              style={{
                borderColor: active ? 'var(--accent)' : 'var(--border-color)',
                backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-inset)',
              }}
            >
              <div
                className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: active ? 'var(--accent)' : 'var(--text-primary)' }}
              >
                <GitCompare className="h-3.5 w-3.5" />
                {p.label}
              </div>
              <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                {p.desc}
              </p>
            </button>
          );
        })}
      </div>

      {error && <div className="callout-rose px-4 py-2.5 text-xs">{error}</div>}

      {cmpResult && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <PlotCard
              title="Overlaid Trajectories (Altitude vs Range)"
              subtitle={`${cmpResult.label_a} vs ${cmpResult.label_b}`}
              filename="model_comparison_trajectory"
              data={[
                {
                  x: cmpResult.sim_a.series.x,
                  y: cmpResult.sim_a.series.z,
                  type: 'scatter',
                  mode: 'lines',
                  name: cmpResult.label_a,
                  line: { color: pal.primary, width: 2.3 },
                },
                {
                  x: cmpResult.sim_b.series.x,
                  y: cmpResult.sim_b.series.z,
                  type: 'scatter',
                  mode: 'lines',
                  name: cmpResult.label_b,
                  line: { color: pal.secondary, width: 2.3, dash: 'dash' },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'Downrange x (m)' } },
                yaxis: { title: { text: 'Altitude z (m)' } },
              }}
            />

            <PlotCard
              title="Speed Profile Comparison"
              filename="model_comparison_speed"
              data={[
                {
                  x: cmpResult.sim_a.series.t,
                  y: cmpResult.sim_a.series.speed,
                  type: 'scatter',
                  mode: 'lines',
                  name: cmpResult.label_a,
                  line: { color: pal.primary, width: 2.2 },
                },
                {
                  x: cmpResult.sim_b.series.t,
                  y: cmpResult.sim_b.series.speed,
                  type: 'scatter',
                  mode: 'lines',
                  name: cmpResult.label_b,
                  line: { color: pal.secondary, width: 2.2, dash: 'dash' },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'Time (s)' } },
                yaxis: { title: { text: 'Speed (m/s)' } },
              }}
            />
          </div>

          <div className="panel overflow-hidden">
            <div className="border-b px-4 py-2.5" style={{ borderColor: 'var(--border-color)' }}>
              <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Metric Difference Table
              </h3>
            </div>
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
                    <th className="px-4 py-2 font-medium">Metric</th>
                    <th className="px-4 py-2 font-medium" style={{ color: 'var(--accent)' }}>
                      {cmpResult.label_a}
                    </th>
                    <th className="px-4 py-2 font-medium" style={{ color: 'var(--amber)' }}>
                      {cmpResult.label_b}
                    </th>
                    <th className="px-4 py-2 font-medium">Difference (B − A)</th>
                    <th className="px-4 py-2 font-medium">% Change</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-[11px]">
                  {metricRows.map((row) => {
                    const d = cmpResult.deltas[row.key];
                    return (
                      <tr
                        key={row.key}
                        className="border-b last:border-b-0 transition hover:bg-slate-500/5"
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        <td className="px-4 py-2 font-sans" style={{ color: 'var(--text-primary)' }}>
                          {row.label} ({row.unit})
                        </td>
                        <td className="px-4 py-2" style={{ color: 'var(--accent)' }}>
                          {d.a.toFixed(row.digits)}
                        </td>
                        <td className="px-4 py-2" style={{ color: 'var(--amber)' }}>
                          {d.b.toFixed(row.digits)}
                        </td>
                        <td
                          className="px-4 py-2 font-medium"
                          style={{ color: d.diff >= 0 ? 'var(--teal)' : 'var(--rose)' }}
                        >
                          {d.diff >= 0 ? '+' : ''}
                          {d.diff.toFixed(row.digits)}
                        </td>
                        <td
                          className="px-4 py-2 font-medium"
                          style={{ color: d.pct >= 0 ? 'var(--teal)' : 'var(--rose)' }}
                        >
                          {d.pct >= 0 ? '+' : ''}
                          {d.pct.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {atmProfile && (
          <PlotCard
            title="ISA 1976 Air Density vs Altitude (0–20 km)"
            subtitle="Compared to constant sea-level density (1.225 kg/m³)"
            filename="isa_density_profile"
            data={[
              {
                x: atmProfile.rho_kg_m3,
                y: atmProfile.altitude_m.map((z) => z / 1000),
                type: 'scatter',
                mode: 'lines',
                name: 'ISA 1976 ρ(z)',
                line: { color: pal.primary, width: 2.2 },
              },
              {
                x: atmProfile.altitude_m.map(() => atmProfile.constant_rho_kg_m3),
                y: atmProfile.altitude_m.map((z) => z / 1000),
                type: 'scatter',
                mode: 'lines',
                name: 'Constant Sea-Level ρ',
                line: { color: pal.secondary, width: 1.8, dash: 'dash' },
              },
            ]}
            layout={{
              xaxis: { title: { text: 'Air Density ρ (kg/m³)' } },
              yaxis: { title: { text: 'Altitude (km)' } },
            }}
          />
        )}

        {solverResult && (
          <PlotCard
            title="Solver Error vs Function Evaluations"
            subtitle={`Reference: DOP853 (rtol=1e-11), Range = ${solverResult.reference.range_m.toFixed(5)} m`}
            filename="solver_accuracy_tradeoff"
            data={[
              {
                x: solverResult.rows.map((r) => r.nfev),
                y: solverResult.rows.map((r) => Math.max(r.range_err_m, 1e-10)),
                text: solverResult.rows.map((r) => `${r.solver} (rtol=${r.relTol.toExponential(0)})`),
                type: 'scatter',
                mode: 'markers+text',
                textposition: 'top center',
                textfont: { size: 9, color: pal.text },
                marker: { color: pal.teal, size: 10 },
                name: 'Solver Config',
              },
            ]}
            layout={{
              xaxis: { title: { text: 'RHS Function Evaluations (nfev)' } },
              yaxis: { type: 'log', title: { text: '|Range Error| (m, log scale)' } },
            }}
          />
        )}
      </div>

      {solverResult && (
        <div className="panel overflow-hidden">
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div>
              <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Numerical ODE Solver Benchmark
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {solverResult.note}
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => runPreset(preset)}
              className="btn-secondary !py-1 !text-[11px]"
            >
              <Play className="h-3 w-3" />
              Re-benchmark
            </button>
          </div>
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
                  <th className="px-4 py-2 font-medium">Solver Config</th>
                  <th className="px-4 py-2 font-medium">RelTol / AbsTol</th>
                  <th className="px-4 py-2 font-medium">Range (m)</th>
                  <th className="px-4 py-2 font-medium">|Range Err| (m)</th>
                  <th className="px-4 py-2 font-medium">Steps</th>
                  <th className="px-4 py-2 font-medium">RHS Evals</th>
                  <th className="px-4 py-2 font-medium">Time (ms)</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[11px]">
                {solverResult.rows.map((r) => (
                  <tr
                    key={`${r.solver}-${r.relTol}`}
                    className="border-b last:border-b-0 transition hover:bg-slate-500/5"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <td className="px-4 py-2 font-sans" style={{ color: 'var(--text-primary)' }}>
                      {r.label}
                    </td>
                    <td className="px-4 py-2" style={{ color: 'var(--text-muted)' }}>
                      {r.relTol.toExponential(0)} / {r.absTol.toExponential(0)}
                    </td>
                    <td className="px-4 py-2" style={{ color: 'var(--accent)' }}>
                      {r.range_m.toFixed(5)}
                    </td>
                    <td className="px-4 py-2" style={{ color: 'var(--amber)' }}>
                      {r.range_err_m.toExponential(2)}
                    </td>
                    <td className="px-4 py-2" style={{ color: 'var(--text-secondary)' }}>
                      {r.num_steps}
                    </td>
                    <td className="px-4 py-2" style={{ color: 'var(--text-secondary)' }}>
                      {r.nfev}
                    </td>
                    <td className="px-4 py-2" style={{ color: 'var(--teal)' }}>
                      {r.elapsed_ms.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <InfoDrawer
        title="Comparison & Numerical Trade-offs"
        items={[
          {
            heading: 'Constant vs ISA 1976 density',
            body: 'At low launch speeds (e.g., 120 m/s, apogee ~300 m) the difference is small (<1%). At higher velocities (250+ m/s, apogee >2 km), thinning air significantly extends range.',
          },
          {
            heading: 'RK45 vs RK23 vs DOP853 vs Radau',
            body: 'RK45 (MATLAB ode45 equivalent) offers the best speed/accuracy balance for smooth non-stiff ODEs. Tighter tolerances reduce error exponentially at the cost of extra RHS evaluations.',
          },
          {
            heading: 'MATLAB parity',
            body: 'In MATLAB, run scripts/run_solver_comparison.m to benchmark native ode45, ode23, and ode113 against an ode45 (RelTol=1e-11) reference.',
          },
        ]}
      />
    </div>
  );
}
