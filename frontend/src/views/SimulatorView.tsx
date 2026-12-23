import { useState } from 'react';
import { Download, Play, RotateCcw } from 'lucide-react';
import { api, DEFAULT_PARAMS } from '../api';
import { InfoDrawer } from '../components/InfoDrawer';
import { MetricCard } from '../components/MetricCard';
import { NumberField } from '../components/NumberField';
import { PlotCard } from '../components/PlotCard';
import { TrajectoryCanvas } from '../components/TrajectoryCanvas';
import type { SimulationResult, TrajectoryParams } from '../types';

interface SimulatorViewProps {
  params: TrajectoryParams;
  onParamsChange: (p: TrajectoryParams) => void;
  sim: SimulationResult | null;
  onRun: (p: TrajectoryParams) => Promise<void>;
  loading: boolean;
}

export function SimulatorView({ params, onParamsChange, sim, onRun, loading }: SimulatorViewProps) {
  const [exportErr, setExportErr] = useState<string | null>(null);

  const update = <K extends keyof TrajectoryParams>(key: K, val: TrajectoryParams[K]) => {
    onParamsChange({ ...params, [key]: val });
  };

  const handleExportCsv = async () => {
    try {
      setExportErr(null);
      await api.downloadTrajectoryCsv(sim?.params ?? params);
    } catch (e) {
      setExportErr(e instanceof Error ? e.message : 'Export failed');
    }
  };

  const m = sim?.metrics;
  const s = sim?.series;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[310px_1fr]">
        {/* Parameter Control Panel */}
        <aside className="panel flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Simulation Parameters
            </h2>
            <button
              type="button"
              onClick={() => onParamsChange({ ...DEFAULT_PARAMS })}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300"
            >
              <RotateCcw className="h-3 w-3" />
              Defaults
            </button>
          </div>

          <div className="space-y-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
              Initial Conditions
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField label="Initial Speed" unit="m/s" value={params.v0} min={0} max={2000} step={5} onChange={(v) => update('v0', v)} />
              <NumberField label="Launch Angle" unit="deg" value={params.launchAngleDeg} min={-89} max={90} step={1} onChange={(v) => update('launchAngleDeg', v)} />
              <NumberField label="Mass" unit="kg" value={params.mass0} min={0.05} max={1000} step={0.1} onChange={(v) => update('mass0', v)} />
              <NumberField label="Gravity g" unit="m/s²" value={params.g} min={0.1} max={50} step={0.01} onChange={(v) => update('g', v)} />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
              Aerodynamics &amp; Atmosphere
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField label="Drag Coeff Cd" value={params.Cd} min={0} max={3} step={0.05} onChange={(v) => update('Cd', v)} />
              <NumberField label="Ref. Area" unit="m²" value={params.area} min={0} max={10} step={0.002} onChange={(v) => update('area', v)} />
              <NumberField label="Sea-Level ρ" unit="kg/m³" value={params.rho} min={0} max={5} step={0.05} onChange={(v) => update('rho', v)} />
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-300">Atmosphere</span>
                <select
                  value={params.atmosphereModel}
                  onChange={(e) => update('atmosphereModel', e.target.value as 'constant' | 'isa')}
                  className="w-full rounded border border-slate-700/90 bg-slate-950/75 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500/80"
                >
                  <option value="constant">Constant ρ</option>
                  <option value="isa">ISA 1976</option>
                </select>
              </label>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
              Wind &amp; Optional Thrust
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField label="Wind X" unit="m/s" value={params.windX} min={-100} max={100} step={1} onChange={(v) => update('windX', v)} />
              <NumberField label="Wind Z" unit="m/s" value={params.windZ} min={-50} max={50} step={1} onChange={(v) => update('windZ', v)} />
              <NumberField label="Thrust" unit="N" value={params.thrust} min={0} max={500} step={1} onChange={(v) => update('thrust', v)} />
              <NumberField label="Thrust Offset" unit="deg" value={params.thrustAngleOffsetDeg} min={-45} max={45} step={1} onChange={(v) => update('thrustAngleOffsetDeg', v)} />
            </div>
            <p className="text-[10px] leading-snug text-slate-500">
              Note: When thrust &gt; 0, force acts along fixed inertial launch angle + offset with constant mass (dm/dt = 0).
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
              Solver Settings
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="col-span-2 block space-y-1">
                <span className="text-[11px] font-medium text-slate-300">ODE Integrator</span>
                <select
                  value={params.solver}
                  onChange={(e) => update('solver', e.target.value as TrajectoryParams['solver'])}
                  className="w-full rounded border border-slate-700/90 bg-slate-950/75 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500/80"
                >
                  <option value="RK45">RK45 (MATLAB ode45 equiv.)</option>
                  <option value="RK23">RK23 (MATLAB ode23 equiv.)</option>
                  <option value="DOP853">DOP853 (8th-order RK)</option>
                  <option value="Radau">Radau (Implicit RK)</option>
                </select>
              </label>
              <NumberField label="Max Time" unit="s" value={params.tMax} min={1} max={300} step={5} onChange={(v) => update('tMax', v)} />
              <NumberField label="Max Step" unit="s" value={params.maxStep} min={0.002} max={1} step={0.01} onChange={(v) => update('maxStep', v)} />
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-2 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => onRun(params)}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {loading ? 'Integrating ODE…' : 'Run Simulation'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex w-full items-center justify-center gap-2 rounded border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-200"
            >
              <Download className="h-3.5 w-3.5" />
              Export Trajectory CSV
            </button>
            {exportErr && <p className="text-[11px] text-rose-400">{exportErr}</p>}
          </div>
        </aside>

        {/* Main Simulation Canvas & Telemetry */}
        <div className="space-y-4">
          {m && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <MetricCard label="Range" value={m.range_m.toFixed(1)} unit="m" accent="cyan" />
              <MetricCard label="Max Altitude" value={m.max_altitude_m.toFixed(1)} unit="m" accent="amber" />
              <MetricCard label="Flight Time" value={m.flight_time_s.toFixed(2)} unit="s" accent="slate" />
              <MetricCard label="Terminal Speed" value={m.terminal_speed_mps.toFixed(1)} unit="m/s" accent="emerald" />
              <MetricCard label="Impact Angle" value={m.impact_angle_deg.toFixed(1)} unit="deg" accent="rose" />
              <MetricCard
                label="Energy Loss"
                value={m.energy_loss_pct.toFixed(1)}
                unit="%"
                sublabel={`${m.num_steps} steps · ${m.elapsed_ms.toFixed(1)} ms`}
                accent="indigo"
              />
            </div>
          )}

          {sim && s ? (
            <>
              <TrajectoryCanvas sim={sim} />

              <div className="grid gap-4 lg:grid-cols-2">
                <PlotCard
                  title="Altitude vs Horizontal Distance"
                  subtitle={`Solver: ${m?.solver_label} | Atmosphere: ${sim.params.atmosphereModel.toUpperCase()}`}
                  filename="altitude_vs_range"
                  data={[
                    {
                      x: s.x,
                      y: s.z,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Trajectory',
                      line: { color: '#22d3ee', width: 2.2 },
                    },
                    {
                      x: [sim.metrics.apogee_x_m],
                      y: [sim.metrics.max_altitude_m],
                      type: 'scatter',
                      mode: 'markers',
                      name: 'Apogee',
                      marker: { color: '#f59e0b', size: 9, symbol: 'triangle-up' },
                    },
                    {
                      x: [sim.metrics.range_m],
                      y: [s.z[s.z.length - 1]],
                      type: 'scatter',
                      mode: 'markers',
                      name: 'Impact',
                      marker: { color: '#f43f5e', size: 9, symbol: 'x' },
                    },
                  ]}
                  layout={{
                    xaxis: { title: { text: 'Downrange x (m)' } },
                    yaxis: { title: { text: 'Altitude z (m)' } },
                  }}
                />

                <PlotCard
                  title="Velocity Components vs Time"
                  subtitle="Horizontal (Vx) and vertical (Vz) inertial velocities"
                  filename="velocity_components"
                  data={[
                    {
                      x: s.t,
                      y: s.vx,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Vx (m/s)',
                      line: { color: '#10b981', width: 2 },
                    },
                    {
                      x: s.t,
                      y: s.vz,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Vz (m/s)',
                      line: { color: '#818cf8', width: 2 },
                    },
                  ]}
                  layout={{
                    xaxis: { title: { text: 'Time (s)' } },
                    yaxis: { title: { text: 'Velocity (m/s)' } },
                  }}
                />

                <PlotCard
                  title="Total Speed vs Time"
                  subtitle={`Peak speed: ${m?.max_speed_mps.toFixed(2)} m/s`}
                  filename="total_speed"
                  data={[
                    {
                      x: s.t,
                      y: s.speed,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Speed |V|',
                      line: { color: '#22d3ee', width: 2 },
                      fill: 'tozeroy',
                      fillcolor: 'rgba(34,211,238,0.08)',
                    },
                  ]}
                  layout={{
                    xaxis: { title: { text: 'Time (s)' } },
                    yaxis: { title: { text: 'Speed (m/s)' } },
                  }}
                />

                <PlotCard
                  title="Acceleration Magnitude vs Time"
                  subtitle={`Derived directly from ODE RHS | Peak: ${m?.max_accel_mps2.toFixed(2)} m/s²`}
                  filename="acceleration_vs_time"
                  data={[
                    {
                      x: s.t,
                      y: s.accel,
                      type: 'scatter',
                      mode: 'lines',
                      name: '|a| (m/s²)',
                      line: { color: '#f59e0b', width: 2 },
                    },
                    {
                      x: s.t,
                      y: s.ax,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'ax (m/s²)',
                      line: { color: '#94a3b8', width: 1.2, dash: 'dot' },
                    },
                    {
                      x: s.t,
                      y: s.az,
                      type: 'scatter',
                      mode: 'lines',
                      name: 'az (m/s²)',
                      line: { color: '#f43f5e', width: 1.2, dash: 'dash' },
                    },
                  ]}
                  layout={{
                    xaxis: { title: { text: 'Time (s)' } },
                    yaxis: { title: { text: 'Acceleration (m/s²)' } },
                  }}
                />
              </div>
            </>
          ) : (
            <div className="panel p-12 text-center text-sm text-slate-400">
              Click <strong>Run Simulation</strong> to integrate the equations of motion.
            </div>
          )}
        </div>
      </div>

      <InfoDrawer
        title="Model Explanation & Interpretation Guide"
        items={[
          {
            heading: 'What is being calculated?',
            body: 'A 2D point-mass state vector y = [x, z, vx, vz, m]ᵀ integrated forward in time until z crosses zero downward (ground impact event).',
          },
          {
            heading: 'Quadratic aerodynamic drag',
            body: 'Drag opposes velocity relative to air: D = ½ρCdA‖v_rel‖v_rel where v_rel = [vx - windX, vz - windZ]. Higher speed, density, Cd, or area increases deceleration.',
          },
          {
            heading: 'Constant vs ISA 1976 atmosphere',
            body: 'In Constant mode, ρ stays fixed. In ISA mode, air density decays realistically with altitude based on the U.S. Standard Atmosphere 1976 layer equations.',
          },
          {
            heading: 'Why does acceleration decrease near apogee?',
            body: 'Near apogee, vertical velocity vanishes and speed reaches its minimum, so drag falls dramatically and net acceleration approaches gravity (9.81 m/s²).',
          },
          {
            heading: 'Key assumptions & limits',
            body: 'No lift, no crossrange motion, constant mass (no propellant burn-down), flat non-rotating Earth, and optional thrust fixed along the initial launch direction.',
          },
          {
            heading: 'Verifying against physics',
            body: 'Set Cd = 0 or ρ = 0 and wind = 0 to reproduce the closed-form vacuum range R = v₀² sin(2θ)/g, apogee z_max = v₀² sin²(θ)/(2g), and symmetric impact angle −θ.',
          },
        ]}
      />
    </div>
  );
}
