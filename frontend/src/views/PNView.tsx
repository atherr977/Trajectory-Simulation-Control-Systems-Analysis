import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Play } from 'lucide-react';
import { api } from '../api';
import { InfoDrawer } from '../components/InfoDrawer';
import { MathTex } from '../components/MathTex';
import { MetricCard } from '../components/MetricCard';
import { PlotCard } from '../components/PlotCard';
import type { PNCompareResult, PNResult } from '../types';

export function PNView() {
  const [navConst, setNavConst] = useState(3.0);
  const [mode, setMode] = useState<'corrected' | 'legacy'>('corrected');
  const [single, setSingle] = useState<PNResult | null>(null);
  const [legacyOverlay, setLegacyOverlay] = useState<PNResult | null>(null);
  const [compare, setCompare] = useState<PNCompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async (nVal = navConst, mVal = mode) => {
    setLoading(true);
    setError(null);
    try {
      const [corrRes, legRes, cmpRes] = await Promise.all([
        api.runPN({ N: nVal, mode: mVal }),
        api.runPN({ N: nVal, mode: mVal === 'corrected' ? 'legacy' : 'corrected' }),
        api.comparePN({ ns: [2, 3, 4, 5] }),
      ]);
      setSingle(corrRes);
      setLegacyOverlay(legRes);
      setCompare(cmpRes);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PN simulation failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis(navConst, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const primaryLabel = mode === 'corrected' ? 'Corrected Planar PN' : 'Legacy Diagnostic (Missing v_m)';
  const secondaryLabel = mode === 'corrected' ? 'Legacy Diagnostic (Missing v_m)' : 'Corrected Planar PN';

  return (
    <div className="space-y-4">
      {/* Transparent Explanation Banner */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <strong className="font-semibold">Corrected Kinematic LOS Rate:</strong> Includes full
            relative velocity <MathTex tex="\mathbf{v}_t - \mathbf{v}_m" /> so{' '}
            <MathTex tex="\dot{\lambda} = \frac{r_x (v_{ty}-v_{my}) - r_y (v_{tx}-v_{mx})}{r_x^2 + r_y^2}" />.
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <strong className="font-semibold">Historical Bug Preserved for Comparison:</strong>{' '}
            The original <span className="font-mono">pn_guidance_demo.m</span> omitted interceptor
            velocity from <MathTex tex="\dot{\lambda}" />. Legacy mode retains it as an educational diagnostic only.
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="panel flex flex-wrap items-end gap-4 p-4">
        <div className="min-w-[200px] flex-1 space-y-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-300">Navigation Constant (N)</span>
            <span className="font-mono text-cyan-300">{navConst.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={1.5}
            max={6}
            step={0.5}
            value={navConst}
            onChange={(e) => setNavConst(parseFloat(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded bg-slate-800 accent-cyan-400"
          />
        </div>
        <label className="space-y-1">
          <span className="block text-[11px] font-medium text-slate-300">Primary Model</span>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'corrected' | 'legacy')}
            className="rounded border border-slate-700/90 bg-slate-950/75 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500/80"
          >
            <option value="corrected">Corrected Planar PN</option>
            <option value="legacy">Legacy Diagnostic (Original)</option>
          </select>
        </label>
        <button
          type="button"
          disabled={loading}
          onClick={() => runAnalysis(navConst, mode)}
          className="inline-flex items-center gap-1.5 rounded bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {loading ? 'Integrating…' : 'Run PN Demo'}
        </button>
      </div>

      {error && (
        <div className="rounded border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {single && legacyOverlay && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <MetricCard
              label="Primary Final Sep."
              value={single.miss_distance_m.toFixed(2)}
              unit="m"
              sublabel={single.intercepted ? 'Intercept threshold ≤ 5.5 m' : 'Did not intercept'}
              accent={single.intercepted ? 'emerald' : 'rose'}
            />
            <MetricCard
              label="Comparison Final Sep."
              value={legacyOverlay.miss_distance_m.toFixed(2)}
              unit="m"
              sublabel={secondaryLabel}
              accent="amber"
            />
            <MetricCard label="Navigation Constant" value={single.N.toFixed(1)} accent="cyan" />
            <MetricCard label="Flight Duration" value={single.flight_time_s.toFixed(2)} unit="s" accent="slate" />
            <MetricCard label="Peak Lateral Accel" value={single.max_accel_g.toFixed(1)} unit="g" accent="indigo" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <PlotCard
              title="2D Planar Engagement Trajectories"
              subtitle={`Interceptor (vm = 180 m/s) vs Target (vt = 35 m/s, heading 170°)`}
              filename="pn_trajectories"
              data={[
                {
                  x: single.series.mx,
                  y: single.series.my,
                  type: 'scatter',
                  mode: 'lines',
                  name: primaryLabel,
                  line: { color: mode === 'corrected' ? '#22d3ee' : '#f43f5e', width: 2.3 },
                },
                {
                  x: legacyOverlay.series.mx,
                  y: legacyOverlay.series.my,
                  type: 'scatter',
                  mode: 'lines',
                  name: secondaryLabel,
                  line: { color: mode === 'corrected' ? '#f43f5e' : '#22d3ee', width: 1.7, dash: 'dash' },
                },
                {
                  x: single.series.tx,
                  y: single.series.ty,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Target Path',
                  line: { color: '#f59e0b', width: 2, dash: 'dot' },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'x (m)' } },
                yaxis: { title: { text: 'y (m)' }, scaleanchor: 'x', scaleratio: 1 },
              }}
            />

            <PlotCard
              title="Relative Separation vs Time"
              filename="pn_separation"
              data={[
                {
                  x: single.series.t,
                  y: single.series.separation_m,
                  type: 'scatter',
                  mode: 'lines',
                  name: primaryLabel,
                  line: { color: mode === 'corrected' ? '#10b981' : '#f43f5e', width: 2.2 },
                },
                {
                  x: legacyOverlay.series.t,
                  y: legacyOverlay.series.separation_m,
                  type: 'scatter',
                  mode: 'lines',
                  name: secondaryLabel,
                  line: { color: mode === 'corrected' ? '#f43f5e' : '#10b981', width: 1.7, dash: 'dash' },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'Time (s)' } },
                yaxis: { title: { text: 'Separation r (m)' } },
              }}
            />

            <PlotCard
              title="Line-of-Sight Rate (dλ/dt) & Lateral Accel Command"
              subtitle="Corrected PN drives dλ/dt → 0 on a collision triangle"
              filename="pn_los_rate"
              data={[
                {
                  x: single.series.t,
                  y: single.series.los_rate_rad_s,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'LOS Rate (rad/s)',
                  line: { color: '#818cf8', width: 2 },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'Time (s)' } },
                yaxis: { title: { text: 'LOS Rate (rad/s)' } },
              }}
            />

            {compare && (
              <PlotCard
                title="Navigation Constant Comparison (N = 2, 3, 4, 5)"
                subtitle="Final separation (m): Corrected planar PN vs Legacy diagnostic"
                filename="pn_n_comparison"
                data={[
                  {
                    x: compare.ns,
                    y: compare.corrected.map((r) => r.miss_distance_m),
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: 'Corrected Planar PN',
                    line: { color: '#10b981', width: 2.2 },
                    marker: { size: 7 },
                  },
                  {
                    x: compare.ns,
                    y: compare.legacy.map((r) => r.miss_distance_m),
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: 'Legacy (Missing v_m)',
                    line: { color: '#f43f5e', width: 2, dash: 'dash' },
                    marker: { size: 7, symbol: 'square' },
                  },
                ]}
                layout={{
                  xaxis: { title: { text: 'Navigation Constant N' }, dtick: 1 },
                  yaxis: { title: { text: 'Final Separation (m)' } },
                }}
              />
            )}
          </div>
        </>
      )}

      <InfoDrawer
        title="PN Kinematic Model Notes"
        items={[
          {
            heading: 'What is Proportional Navigation?',
            body: 'PN commands interceptor lateral acceleration proportional to closing velocity and line-of-sight (LOS) rotation rate: a_cmd = N · Vc · (dλ/dt).',
          },
          {
            heading: 'Exact bug fixed in original code',
            body: 'Original src/pn_guidance_demo.m computed lambdaDot = (dx*vty - dy*vtx)/r², ignoring the interceptor velocity (-vmx, -vmy). Subtracting vm yields the true planar LOS rate.',
          },
          {
            heading: 'Scope disclaimer',
            body: 'This is a separate ideal kinematic toy example (no aerodynamic drag, lag, seeker noise, or gravity) and is NOT connected to the main point-mass trajectory simulator.',
          },
        ]}
      />
    </div>
  );
}
