import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { api } from '../api';
import { InfoDrawer } from '../components/InfoDrawer';
import { MathTex } from '../components/MathTex';
import { MetricCard } from '../components/MetricCard';
import { PlotCard } from '../components/PlotCard';
import { chartPalette, useTheme } from '../theme';
import type { ControlResult } from '../types';

export function ControlView() {
  const { theme } = useTheme();
  const pal = chartPalette(theme);
  const [wn, setWn] = useState(4.0);
  const [zeta, setZeta] = useState(0.7);
  const [result, setResult] = useState<ControlResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setError(null);
        const res = await api.runControl({ wn, zeta });
        if (active) setResult(res);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Control computation failed');
      }
    }, 80);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [wn, zeta]);

  const poleRe = result ? result.poles.map((p) => p.re) : [];
  const poleIm = result ? result.poles.map((p) => p.im) : [];

  return (
    <div className="space-y-4">
      <div className="callout-info flex items-start gap-3 px-4 py-3 text-xs">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <strong>Illustrative Classical Control System:</strong>{' '}
          Analyzes the canonical second-order transfer function matching{' '}
          <span className="font-mono">src/run_control_analysis.m</span> — an educational tool for
          damping ratio, natural frequency, poles, and frequency response, <strong>not</strong> a
          validated flight-control autopilot.
        </div>
      </div>

      <div className="panel grid gap-6 p-5 lg:grid-cols-3 lg:items-center">
        <div
          className="flex flex-col items-center justify-center rounded-lg border p-4"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-inset)' }}
        >
          <div
            className="mb-1 text-[10px] font-medium uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Transfer Function
          </div>
          <MathTex
            display
            tex={`H(s) = \\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2} = \\frac{${(wn * wn).toFixed(2)}}{s^2 + ${(2 * zeta * wn).toFixed(2)}s + ${(wn * wn).toFixed(2)}}`}
          />
          {result && (
            <div
              className="mt-2 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
              style={{
                borderColor: 'var(--accent-border)',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              {result.regime}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                Natural Frequency (ωₙ)
              </span>
              <span className="font-mono font-semibold" style={{ color: 'var(--accent)' }}>
                {wn.toFixed(2)} rad/s
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={20}
              step={0.1}
              value={wn}
              onChange={(e) => setWn(parseFloat(e.target.value))}
              className="range-slider w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                Damping Ratio (ζ)
              </span>
              <span className="font-mono font-semibold" style={{ color: 'var(--amber)' }}>
                {zeta.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.02}
              value={zeta}
              onChange={(e) => setZeta(parseFloat(e.target.value))}
              className="range-slider w-full"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                { label: 'Undamped (0)', z: 0 },
                { label: 'Light (0.2)', z: 0.2 },
                { label: 'Butterworth (0.7)', z: 0.7 },
                { label: 'Critical (1.0)', z: 1.0 },
                { label: 'Overdamped (1.6)', z: 1.6 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setZeta(preset.z)}
                  className="btn-secondary !px-2.5 !py-1 !text-[10px]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {error && <div className="callout-rose px-4 py-2.5 text-xs">{error}</div>}

      {result && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <MetricCard label="% Overshoot" value={result.metrics.overshoot_pct.toFixed(2)} unit="%" accent="amber" />
            <MetricCard
              label="Rise Time (10–90%)"
              value={result.metrics.rise_time_s !== null ? result.metrics.rise_time_s.toFixed(3) : '—'}
              unit="s"
              accent="cyan"
            />
            <MetricCard
              label="Settling Time (2%)"
              value={result.metrics.settling_time_s !== null ? result.metrics.settling_time_s.toFixed(3) : '∞'}
              unit="s"
              accent="emerald"
            />
            <MetricCard
              label="Peak Time"
              value={result.metrics.peak_time_s !== null ? result.metrics.peak_time_s.toFixed(3) : '—'}
              unit="s"
            />
            <MetricCard
              label="-3 dB Bandwidth"
              value={result.metrics.bandwidth_rad_s.toFixed(2)}
              unit="rad/s"
              accent="indigo"
            />
            <MetricCard
              label="Resonant Peak"
              value={result.metrics.resonant_peak_db !== null ? result.metrics.resonant_peak_db.toFixed(2) : 'None'}
              unit={result.metrics.resonant_peak_db !== null ? 'dB' : undefined}
              accent="rose"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <PlotCard
              title="Bode Magnitude Plot"
              subtitle="20 log₁₀ |H(jω)| vs Frequency"
              filename="bode_magnitude"
              data={[
                {
                  x: result.bode.frequency_rad_s,
                  y: result.bode.magnitude_db,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Magnitude (dB)',
                  line: { color: pal.primary, width: 2.2 },
                },
              ]}
              layout={{
                xaxis: { type: 'log', title: { text: 'Frequency ω (rad/s)' } },
                yaxis: { title: { text: 'Magnitude (dB)' } },
                shapes: [
                  {
                    type: 'line',
                    x0: result.bode.frequency_rad_s[0],
                    x1: result.bode.frequency_rad_s[result.bode.frequency_rad_s.length - 1],
                    y0: -3,
                    y1: -3,
                    line: { color: pal.muted, width: 1, dash: 'dash' },
                  },
                ],
              }}
            />

            <PlotCard
              title="Bode Phase Plot"
              subtitle="Unwrapped phase ∠H(jω) in degrees"
              filename="bode_phase"
              data={[
                {
                  x: result.bode.frequency_rad_s,
                  y: result.bode.phase_deg,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Phase (deg)',
                  line: { color: pal.secondary, width: 2.2 },
                },
              ]}
              layout={{
                xaxis: { type: 'log', title: { text: 'Frequency ω (rad/s)' } },
                yaxis: { title: { text: 'Phase (deg)' } },
              }}
            />

            <PlotCard
              title="Unit Step Response"
              subtitle="With ±2% settling band"
              filename="step_response"
              data={[
                {
                  x: result.time.t_s,
                  y: result.time.step,
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Step Response y(t)',
                  line: { color: pal.teal, width: 2.2 },
                },
              ]}
              layout={{
                xaxis: { title: { text: 'Time (s)' } },
                yaxis: { title: { text: 'Amplitude' } },
                shapes: [
                  {
                    type: 'rect',
                    x0: 0,
                    x1: result.time.t_s[result.time.t_s.length - 1],
                    y0: 0.98,
                    y1: 1.02,
                    fillcolor: pal.bandFill,
                    line: { width: 0 },
                  },
                  {
                    type: 'line',
                    x0: 0,
                    x1: result.time.t_s[result.time.t_s.length - 1],
                    y0: 1.0,
                    y1: 1.0,
                    line: { color: pal.muted, width: 1, dash: 'dash' },
                  },
                ],
              }}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <PlotCard
                title="Impulse Response"
                filename="impulse_response"
                data={[
                  {
                    x: result.time.t_s,
                    y: result.time.impulse,
                    type: 'scatter',
                    mode: 'lines',
                    name: 'h(t)',
                    line: { color: pal.indigo, width: 2 },
                  },
                ]}
                layout={{
                  xaxis: { title: { text: 'Time (s)' } },
                  yaxis: { title: { text: 'Amplitude' } },
                }}
              />

              <PlotCard
                title="Pole-Zero Map (s-plane)"
                subtitle={result.poles.map((p) => `${p.re.toFixed(2)}${p.im >= 0 ? '+' : ''}${p.im.toFixed(2)}j`).join(', ')}
                filename="pole_zero_map"
                data={[
                  {
                    x: poleRe,
                    y: poleIm,
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Poles',
                    marker: { color: pal.rose, size: 11, symbol: 'x', line: { width: 2 } },
                  },
                ]}
                layout={{
                  xaxis: {
                    title: { text: 'Real Axis σ' },
                    range: [Math.min(-1, ...poleRe) * 1.35, Math.max(0.5, Math.max(...poleRe) + 1)],
                    zerolinecolor: pal.muted,
                    zerolinewidth: 1.4,
                  },
                  yaxis: {
                    title: { text: 'Imag Axis jω' },
                    range: [Math.min(-2, ...poleIm) * 1.35, Math.max(2, ...poleIm) * 1.35],
                    zerolinecolor: pal.muted,
                    zerolinewidth: 1.4,
                  },
                }}
              />
            </div>
          </div>
        </>
      )}

      <InfoDrawer
        title="Second-Order System Guide"
        items={[
          {
            heading: 'Effect of Natural Frequency (ωₙ)',
            body: 'Increasing ωₙ pushes poles further from the origin, speeding up the time response (smaller rise/settling times) and extending bandwidth.',
          },
          {
            heading: 'Effect of Damping Ratio (ζ)',
            body: 'ζ < 1 produces oscillatory overshoot; ζ = 0.707 minimizes overshoot (~4.3%) while keeping bandwidth flat; ζ = 1 is critically damped; ζ > 1 is sluggish/overdamped.',
          },
          {
            heading: 'Stability from the s-plane',
            body: 'All poles strictly in the left-half plane (Re(s) < 0) ensure bounded, decaying transients. At ζ = 0, poles lie on the imaginary axis causing sustained oscillation.',
          },
        ]}
      />
    </div>
  );
}
