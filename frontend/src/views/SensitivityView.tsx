import { useEffect, useState } from 'react';
import { Download, Play } from 'lucide-react';
import { api, triggerCsvDownload } from '../api';
import { InfoDrawer } from '../components/InfoDrawer';
import { MetricCard } from '../components/MetricCard';
import { NumberField } from '../components/NumberField';
import { PlotCard } from '../components/PlotCard';
import { chartPalette, useTheme } from '../theme';
import type { SweepResult, TrajectoryParams } from '../types';

interface SensitivityViewProps {
  baseParams: TrajectoryParams;
}

const SWEEP_CONFIGS: Record<string, { label: string; start: number; end: number; step: number; unit: string }> = {
  launchAngleDeg: { label: 'Launch Angle', start: 20, end: 70, step: 1, unit: 'deg' },
  v0: { label: 'Initial Velocity', start: 60, end: 240, step: 5, unit: 'm/s' },
  Cd: { label: 'Drag Coefficient', start: 0, end: 1.0, step: 0.05, unit: '-' },
  rho: { label: 'Air Density', start: 0, end: 2.0, step: 0.1, unit: 'kg/m³' },
  windX: { label: 'Horizontal Wind', start: -20, end: 20, step: 1, unit: 'm/s' },
  area: { label: 'Reference Area', start: 0.002, end: 0.04, step: 0.002, unit: 'm²' },
  mass0: { label: 'Initial Mass', start: 0.5, end: 10.0, step: 0.25, unit: 'kg' },
};

export function SensitivityView({ baseParams }: SensitivityViewProps) {
  const { theme } = useTheme();
  const pal = chartPalette(theme);
  const [paramName, setParamName] = useState('launchAngleDeg');
  const [start, setStart] = useState(20);
  const [end, setEnd] = useState(70);
  const [numCases, setNumCases] = useState(26);
  const [compareMode, setCompareMode] = useState<'none' | 'isa' | 'vacuum' | 'headwind'>('none');
  const [result, setResult] = useState<SweepResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleParamSelect = (name: string) => {
    setParamName(name);
    const cfg = SWEEP_CONFIGS[name];
    setStart(cfg.start);
    setEnd(cfg.end);
  };

  const runSweep = async () => {
    setLoading(true);
    setError(null);
    try {
      let compareParams: TrajectoryParams | null = null;
      if (compareMode === 'isa') compareParams = { ...baseParams, atmosphereModel: 'isa' };
      if (compareMode === 'vacuum') compareParams = { ...baseParams, Cd: 0, windX: 0, windZ: 0 };
      if (compareMode === 'headwind') compareParams = { ...baseParams, windX: -10 };

      const res = await api.runSweep({
        base_params: baseParams,
        param_name: paramName,
        start,
        end,
        num_cases: numCases,
        compare_params: compareParams,
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sweep failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSweep();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exportCsv = () => {
    if (!result) return;
    const header = `${result.param_name},Range_m,TerminalSpeed_mps,ImpactAngle_deg,MaxAltitude_m,FlightTime_s\n`;
    const rows = result.rows
      .map(
        (r) =>
          `${r.param_value.toFixed(4)},${r.range_m.toFixed(4)},${r.terminal_speed_mps.toFixed(4)},${r.impact_angle_deg.toFixed(4)},${r.max_altitude_m.toFixed(4)},${r.flight_time_s.toFixed(4)}`
      )
      .join('\n');
    triggerCsvDownload(header + rows, `parameter_sweep_${result.param_name}.csv`);
  };

  const compareLabel =
    compareMode === 'isa'
      ? 'ISA 1976 Atmosphere'
      : compareMode === 'vacuum'
      ? 'Zero Drag (Vacuum)'
      : compareMode === 'headwind'
      ? 'Headwind (-10 m/s)'
      : '';

  return (
    <div className="space-y-4">
      <div className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
        <label className="block space-y-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            Swept Parameter
          </span>
          <select value={paramName} onChange={(e) => handleParamSelect(e.target.value)} className="field-input">
            {Object.entries(SWEEP_CONFIGS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} ({v.unit})
              </option>
            ))}
          </select>
        </label>
        <NumberField label="Start" unit={SWEEP_CONFIGS[paramName].unit} value={start} step={SWEEP_CONFIGS[paramName].step} onChange={setStart} />
        <NumberField label="End" unit={SWEEP_CONFIGS[paramName].unit} value={end} step={SWEEP_CONFIGS[paramName].step} onChange={setEnd} />
        <NumberField label="Cases" value={numCases} min={2} max={100} step={1} onChange={(v) => setNumCases(Math.round(v))} />
        <label className="block space-y-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            Overlay Config
          </span>
          <select
            value={compareMode}
            onChange={(e) => setCompareMode(e.target.value as typeof compareMode)}
            className="field-input"
          >
            <option value="none">None</option>
            <option value="isa">ISA 1976 Density</option>
            <option value="vacuum">Zero Drag (Vacuum)</option>
            <option value="headwind">Headwind (-10 m/s)</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button type="button" disabled={loading} onClick={runSweep} className="btn-primary flex-1">
            <Play className="h-3.5 w-3.5" />
            {loading ? 'Running…' : 'Sweep'}
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={exportCsv}
            title="Export sweep table CSV"
            className="btn-secondary !px-2.5"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error && <div className="callout-rose px-4 py-2.5 text-xs">{error}</div>}

      {result && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              label="Maximum Range"
              value={result.summary.max_range_row.range_m.toFixed(1)}
              unit="m"
              sublabel={`at ${result.param_label} = ${result.summary.max_range_row.param_value.toFixed(3)} ${result.param_unit}`}
              accent="emerald"
            />
            <MetricCard
              label="Minimum Range"
              value={result.summary.min_range_row.range_m.toFixed(1)}
              unit="m"
              sublabel={`at ${result.param_label} = ${result.summary.min_range_row.param_value.toFixed(3)} ${result.param_unit}`}
              accent="rose"
            />
            <MetricCard
              label="Range Span"
              value={(result.summary.max_range_row.range_m - result.summary.min_range_row.range_m).toFixed(1)}
              unit="m"
              sublabel={`across ${result.rows.length} cases`}
              accent="cyan"
            />
            <MetricCard
              label="Top Sensitivity Driver"
              value={result.local_sensitivities[0]?.label ?? '—'}
              sublabel={result.local_sensitivities[0] ? `elasticity ${result.local_sensitivities[0].normalized_sensitivity.toFixed(2)}` : undefined}
              accent="amber"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <PlotCard
              title={`${result.param_label} vs Horizontal Range`}
              filename={`sweep_${result.param_name}_range`}
              data={[
                {
                  x: result.rows.map((r) => r.param_value),
                  y: result.rows.map((r) => r.range_m),
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Baseline',
                  line: { color: pal.primary, width: 2.1 },
                  marker: { size: 5 },
                },
                ...(result.compare_rows
                  ? [
                      {
                        x: result.compare_rows.map((r) => r.param_value),
                        y: result.compare_rows.map((r) => r.range_m),
                        type: 'scatter' as const,
                        mode: 'lines+markers' as const,
                        name: compareLabel,
                        line: { color: pal.secondary, width: 2, dash: 'dash' as const },
                        marker: { size: 4 },
                      },
                    ]
                  : []),
              ]}
              layout={{
                xaxis: { title: { text: `${result.param_label} (${result.param_unit})` } },
                yaxis: { title: { text: 'Horizontal Range (m)' } },
              }}
            />

            <PlotCard
              title={`${result.param_label} vs Terminal Speed`}
              filename={`sweep_${result.param_name}_speed`}
              data={[
                {
                  x: result.rows.map((r) => r.param_value),
                  y: result.rows.map((r) => r.terminal_speed_mps),
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Terminal Speed',
                  line: { color: pal.teal, width: 2.1 },
                  marker: { size: 5 },
                },
                ...(result.compare_rows
                  ? [
                      {
                        x: result.compare_rows.map((r) => r.param_value),
                        y: result.compare_rows.map((r) => r.terminal_speed_mps),
                        type: 'scatter' as const,
                        mode: 'lines' as const,
                        name: compareLabel,
                        line: { color: pal.secondary, width: 1.8, dash: 'dash' as const },
                      },
                    ]
                  : []),
              ]}
              layout={{
                xaxis: { title: { text: `${result.param_label} (${result.param_unit})` } },
                yaxis: { title: { text: 'Terminal Speed (m/s)' } },
              }}
            />

            <PlotCard
              title={`${result.param_label} vs Impact Angle`}
              filename={`sweep_${result.param_name}_angle`}
              data={[
                {
                  x: result.rows.map((r) => r.param_value),
                  y: result.rows.map((r) => r.impact_angle_deg),
                  type: 'scatter',
                  mode: 'lines+markers',
                  name: 'Impact Angle',
                  line: { color: pal.indigo, width: 2.1 },
                  marker: { size: 5 },
                },
              ]}
              layout={{
                xaxis: { title: { text: `${result.param_label} (${result.param_unit})` } },
                yaxis: { title: { text: 'Impact Angle (deg)' } },
              }}
            />

            <PlotCard
              title="Local Range Sensitivity (Elasticity)"
              subtitle="Signed % change in range per +1% param (or +1 unit for angle/wind)"
              filename="local_sensitivity_bars"
              data={[
                {
                  x: result.local_sensitivities.map((s) => s.normalized_sensitivity),
                  y: result.local_sensitivities.map((s) => s.label),
                  type: 'bar',
                  orientation: 'h',
                  marker: {
                    color: result.local_sensitivities.map((s) =>
                      s.normalized_sensitivity >= 0 ? pal.teal : pal.rose
                    ),
                  },
                },
              ]}
              layout={{
                margin: { l: 135, r: 22, t: 24, b: 44 },
                xaxis: { title: { text: 'Normalized Sensitivity (%)' } },
                yaxis: { automargin: true, autorange: 'reversed' },
              }}
            />
          </div>

          <div className="panel overflow-hidden">
            <div
              className="flex items-center justify-between border-b px-4 py-2.5"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                Parameter Sweep Table
              </h3>
              <div className="flex gap-3 text-[11px]">
                <span style={{ color: 'var(--teal)' }}>● Max Range</span>
                <span style={{ color: 'var(--rose)' }}>● Min Range</span>
              </div>
            </div>
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead
                  className="sticky top-0 border-b text-[11px]"
                  style={{
                    borderColor: 'var(--border-color)',
                    backgroundColor: 'var(--bg-inset)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <tr>
                    <th className="px-4 py-2 font-medium">
                      {result.param_label} ({result.param_unit})
                    </th>
                    <th className="px-4 py-2 font-medium">Range (m)</th>
                    <th className="px-4 py-2 font-medium">Max Altitude (m)</th>
                    <th className="px-4 py-2 font-medium">Flight Time (s)</th>
                    <th className="px-4 py-2 font-medium">Terminal Speed (m/s)</th>
                    <th className="px-4 py-2 font-medium">Impact Angle (deg)</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-[11px]">
                  {result.rows.map((row, idx) => {
                    const isMax = idx === result.summary.max_range_idx;
                    const isMin = idx === result.summary.min_range_idx;
                    return (
                      <tr
                        key={`${row.param_value}-${idx}`}
                        className="border-b last:border-b-0"
                        style={{
                          borderColor: 'var(--border-color)',
                          backgroundColor: isMax
                            ? 'var(--teal-soft)'
                            : isMin
                            ? 'var(--rose-soft)'
                            : undefined,
                          color: isMax
                            ? 'var(--teal)'
                            : isMin
                            ? 'var(--rose)'
                            : 'var(--text-secondary)',
                        }}
                      >
                        <td className="px-4 py-1.5 font-medium">
                          {row.param_value.toFixed(3)}
                          {isMax && <span className="ml-2 text-[9px] font-bold uppercase">MAX</span>}
                          {isMin && <span className="ml-2 text-[9px] font-bold uppercase">MIN</span>}
                        </td>
                        <td className="px-4 py-1.5">{row.range_m.toFixed(2)}</td>
                        <td className="px-4 py-1.5">{row.max_altitude_m.toFixed(2)}</td>
                        <td className="px-4 py-1.5">{row.flight_time_s.toFixed(2)}</td>
                        <td className="px-4 py-1.5">{row.terminal_speed_mps.toFixed(2)}</td>
                        <td className="px-4 py-1.5">{row.impact_angle_deg.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <InfoDrawer
        title="Sensitivity Analysis Guide"
        items={[
          {
            heading: 'Why does drag shift optimal launch angle below 45°?',
            body: 'In vacuum, 45° maximizes range. With aerodynamic drag, lower launch angles reduce flight time so less kinetic energy is dissipated, shifting optimal range to roughly 38°–43°.',
          },
          {
            heading: 'Normalized elasticity',
            body: 'Finite-difference sensitivity measures how strongly each parameter pushes range near the baseline. Positive values (teal) increase range; negative values (crimson) reduce range.',
          },
          {
            heading: 'Comparing configurations',
            body: 'Toggle an overlay (e.g., ISA 1976 or Vacuum) to see how modeling assumptions shift the entire sensitivity curve.',
          },
        ]}
      />
    </div>
  );
}
