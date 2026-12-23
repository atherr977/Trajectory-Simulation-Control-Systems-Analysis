import { useEffect, useState } from 'react';
import { AlertTriangle, Download, Play } from 'lucide-react';
import { api, triggerCsvDownload } from '../api';
import { InfoDrawer } from '../components/InfoDrawer';
import { MetricCard } from '../components/MetricCard';
import { NumberField } from '../components/NumberField';
import { PlotCard } from '../components/PlotCard';
import type { MonteCarloResult, TrajectoryParams } from '../types';

interface MonteCarloViewProps {
  baseParams: TrajectoryParams;
}

export function MonteCarloView({ baseParams }: MonteCarloViewProps) {
  const [nRuns, setNRuns] = useState(500);
  const [stdWindX, setStdWindX] = useState(2.0);
  const [stdLaunchAngleDeg, setStdLaunchAngleDeg] = useState(0.5);
  const [relStdV0Pct, setRelStdV0Pct] = useState(1.0);
  const [relStdCdPct, setRelStdCdPct] = useState(5.0);
  const [seed, setSeed] = useState(7);
  const [atmModel, setAtmModel] = useState<'constant' | 'isa'>(baseParams.atmosphereModel);
  const [scatterVar, setScatterVar] = useState<'windX' | 'launchAngleDeg' | 'v0' | 'Cd'>('windX');

  const [result, setResult] = useState<MonteCarloResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runMC = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.runMonteCarlo({
        n_runs: nRuns,
        base_params: { ...baseParams, atmosphereModel: atmModel },
        std_wind_x: stdWindX,
        std_launch_angle_deg: stdLaunchAngleDeg,
        rel_std_v0: relStdV0Pct / 100.0,
        rel_std_cd: relStdCdPct / 100.0,
        seed,
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Monte Carlo failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runMC();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exportCsv = () => {
    if (!result) return;
    const header = 'Run,Range_m,TerminalSpeed_mps\n';
    const rows = result.ranges
      .map((r, i) => `${i + 1},${r.toFixed(4)},${result.terminalSpeeds[i].toFixed(4)}`)
      .join('\n');
    triggerCsvDownload(header + rows, `monte_carlo_n${result.nRuns}_seed${result.seed}.csv`);
  };

  const scatterLabels: Record<typeof scatterVar, string> = {
    windX: 'Horizontal Wind (m/s)',
    launchAngleDeg: 'Launch Angle (deg)',
    v0: 'Initial Speed (m/s)',
    Cd: 'Drag Coefficient (-)',
  };

  return (
    <div className="space-y-4">
      {/* Honesty / Statistical Methodology Banner */}
      <div className="flex items-start gap-3 rounded-lg border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <strong className="font-semibold">One-Dimensional Dispersion Only:</strong>{' '}
          This point-mass model has no crossrange state or lateral wind uncertainty. The reported{' '}
          <span className="font-mono">rangeMAD_m</span> is the <strong>1D Median Absolute Deviation</strong>{' '}
          of downrange impact from the median — it is <strong>NOT</strong> a 2D Circular Error Probable (CEP).
        </div>
      </div>

      {/* Controls */}
      <div className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 xl:items-end">
        <NumberField label="Runs" value={nRuns} min={10} max={3000} step={50} onChange={(v) => setNRuns(Math.round(v))} />
        <NumberField label="Wind σ" unit="m/s" value={stdWindX} min={0} max={20} step={0.5} onChange={setStdWindX} />
        <NumberField label="Angle σ" unit="deg" value={stdLaunchAngleDeg} min={0} max={10} step={0.1} onChange={setStdLaunchAngleDeg} />
        <NumberField label="v₀ σ" unit="%" value={relStdV0Pct} min={0} max={20} step={0.2} onChange={setRelStdV0Pct} />
        <NumberField label="Cd σ" unit="%" value={relStdCdPct} min={0} max={40} step={1} onChange={setRelStdCdPct} />
        <NumberField label="RNG Seed" value={seed} min={0} max={999999} step={1} onChange={(v) => setSeed(Math.round(v))} />
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-slate-300">Atmosphere</span>
          <select
            value={atmModel}
            onChange={(e) => setAtmModel(e.target.value as 'constant' | 'isa')}
            className="w-full rounded border border-slate-700/90 bg-slate-950/75 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500/80"
          >
            <option value="constant">Constant ρ</option>
            <option value="isa">ISA 1976</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={runMC}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {loading ? 'Simulating…' : 'Run MC'}
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={exportCsv}
            title="Export Monte Carlo CSV"
            className="inline-flex items-center justify-center rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-500/60 hover:text-cyan-200 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {result && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <MetricCard label="Mean Range" value={result.stats.rangeMean.toFixed(1)} unit="m" accent="cyan" />
            <MetricCard label="Range SD (1σ)" value={result.stats.rangeStd.toFixed(2)} unit="m" accent="slate" />
            <MetricCard label="Median Range" value={result.stats.rangeMedian.toFixed(1)} unit="m" accent="emerald" />
            <MetricCard
              label="Range MAD (1D)"
              value={result.stats.rangeMAD_m.toFixed(2)}
              unit="m"
              sublabel="NOT 2D CEP"
              accent="amber"
            />
            <MetricCard
              label="Min / Max Range"
              value={`${result.stats.rangeMin.toFixed(0)} / ${result.stats.rangeMax.toFixed(0)}`}
              unit="m"
              sublabel={`P5–P95: ${result.stats.rangeP05.toFixed(0)}–${result.stats.rangeP95.toFixed(0)} m`}
              accent="indigo"
            />
            <MetricCard
              label="Mean Term. Speed"
              value={result.stats.terminalSpeedMean.toFixed(1)}
              unit="m/s"
              sublabel={`${result.nRuns} runs · ${(result.stats.elapsed_ms / 1000).toFixed(2)} s`}
              accent="slate"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <PlotCard
              title="1D Downrange Distribution Histogram"
              subtitle={`Seed = ${result.seed} | Mean = ${result.stats.rangeMean.toFixed(1)} m | Median = ${result.stats.rangeMedian.toFixed(1)} m`}
              filename="mc_range_histogram"
              data={[
                {
                  x: result.ranges,
                  type: 'histogram',
                  nbinsx: 28,
                  name: 'Impact Ranges',
                  marker: {
                    color: 'rgba(34, 211, 238, 0.6)',
                    line: { color: '#22d3ee', width: 1 },
                  },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'Downrange Impact Range (m)' } },
                yaxis: { title: { text: 'Run Count' } },
                shapes: [
                  {
                    type: 'line',
                    x0: result.stats.rangeMean,
                    x1: result.stats.rangeMean,
                    y0: 0,
                    y1: 1,
                    yref: 'paper',
                    line: { color: '#f59e0b', width: 2, dash: 'dash' },
                  },
                  {
                    type: 'line',
                    x0: result.stats.rangeMedian,
                    x1: result.stats.rangeMedian,
                    y0: 0,
                    y1: 1,
                    yref: 'paper',
                    line: { color: '#10b981', width: 2, dash: 'dot' },
                  },
                ],
                annotations: [
                  {
                    x: result.stats.rangeMean,
                    y: 0.96,
                    yref: 'paper',
                    text: `Mean`,
                    showarrow: false,
                    font: { color: '#fbbf24', size: 10 },
                    bgcolor: 'rgba(7,11,20,0.75)',
                  },
                ],
              }}
            />

            <PlotCard
              title="Terminal Speed Distribution"
              subtitle={`SD = ${result.stats.terminalSpeedStd.toFixed(2)} m/s`}
              filename="mc_terminal_speed_histogram"
              data={[
                {
                  x: result.terminalSpeeds,
                  type: 'histogram',
                  nbinsx: 24,
                  name: 'Terminal Speeds',
                  marker: {
                    color: 'rgba(16, 185, 129, 0.6)',
                    line: { color: '#10b981', width: 1 },
                  },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'Terminal Speed (m/s)' } },
                yaxis: { title: { text: 'Run Count' } },
              }}
            />

            <PlotCard
              title={`Uncertainty Driver Scatter: ${scatterLabels[scatterVar]} vs Range`}
              subtitle={`Pearson correlation r = ${result.correlations[scatterVar].toFixed(3)}`}
              filename={`mc_scatter_${scatterVar}`}
              rightSlot={
                <select
                  value={scatterVar}
                  onChange={(e) => setScatterVar(e.target.value as typeof scatterVar)}
                  className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-200"
                >
                  <option value="windX">Wind X</option>
                  <option value="launchAngleDeg">Launch Angle</option>
                  <option value="v0">Initial Speed</option>
                  <option value="Cd">Drag Coeff Cd</option>
                </select>
              }
              data={[
                {
                  x: result.samples[scatterVar],
                  y: result.samples.range,
                  type: 'scatter',
                  mode: 'markers',
                  marker: { color: '#818cf8', size: 4, opacity: 0.65 },
                  name: 'MC Sample',
                },
              ]}
              layout={{
                xaxis: { title: { text: scatterLabels[scatterVar] } },
                yaxis: { title: { text: 'Downrange Impact Range (m)' } },
              }}
            />

            <PlotCard
              title="Correlation with Downrange Impact (Pearson r)"
              subtitle="Identifies which randomized input drives the largest spread"
              filename="mc_driver_correlations"
              data={[
                {
                  x: [
                    result.correlations.windX,
                    result.correlations.launchAngleDeg,
                    result.correlations.v0,
                    result.correlations.Cd,
                  ],
                  y: ['Wind X', 'Launch Angle', 'Initial Speed', 'Drag Coeff Cd'],
                  type: 'bar',
                  orientation: 'h',
                  marker: {
                    color: [
                      result.correlations.windX,
                      result.correlations.launchAngleDeg,
                      result.correlations.v0,
                      result.correlations.Cd,
                    ].map((r) => (r >= 0 ? '#10b981' : '#f43f5e')),
                  },
                },
              ]}
              layout={{
                margin: { l: 110, r: 22, t: 24, b: 44 },
                xaxis: { title: { text: 'Pearson Correlation r' }, range: [-1.05, 1.05] },
              }}
            />
          </div>
        </>
      )}

      <InfoDrawer
        title="Monte Carlo Methodology & Statistics"
        items={[
          {
            heading: 'Reproducibility via fixed seed',
            body: 'Setting the same RNG seed (default 7, matching src/run_monte_carlo.m) guarantees identical random draws so experiments can be audited and reproduced.',
          },
          {
            heading: 'MAD vs Standard Deviation',
            body: 'SD measures root-mean-square deviation from the mean; MAD = median(|Rᵢ − median(R)|) is a robust measure of spread less affected by extreme tails.',
          },
          {
            heading: 'Why no CEP is reported',
            body: 'Circular Error Probable (CEP) is strictly a 2D radial metric (median miss distance in downrange + crossrange). Because this model has no crossrange state, labeling 1D spread as CEP would be mathematically incorrect.',
          },
        ]}
      />
    </div>
  );
}
