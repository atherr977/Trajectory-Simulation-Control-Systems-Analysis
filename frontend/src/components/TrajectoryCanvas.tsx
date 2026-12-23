import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useTheme } from '../theme';
import type { SimulationResult } from '../types';

interface TrajectoryCanvasProps {
  sim: SimulationResult;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4, 8];

function interpolateAtTime(arr: number[], tArr: number[], t: number): number {
  const n = tArr.length;
  if (n === 0) return 0;
  if (t <= tArr[0]) return arr[0];
  if (t >= tArr[n - 1]) return arr[n - 1];
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (tArr[mid] <= t) lo = mid;
    else hi = mid;
  }
  const dt = tArr[hi] - tArr[lo];
  const f = dt > 0 ? (t - tArr[lo]) / dt : 0;
  return arr[lo] + f * (arr[hi] - arr[lo]);
}

export function TrajectoryCanvas({ sim }: TrajectoryCanvasProps) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [simTime, setSimTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(2);
  const [size, setSize] = useState({ width: 760, height: 320 });

  const totalTime = sim.series.t[sim.series.t.length - 1] || 0;

  useEffect(() => {
    setSimTime(0);
    setPlaying(true);
  }, [sim]);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0) {
        setSize({ width: Math.floor(rect.width), height: 315 });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || totalTime <= 0) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtReal = (now - lastTs) / 1000;
      lastTs = now;
      setSimTime((prev) => {
        const next = prev + dtReal * speed;
        if (next >= totalTime) {
          setPlaying(false);
          return totalTime;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed, totalTime]);

  const current = useMemo(() => {
    const s = sim.series;
    return {
      t: simTime,
      x: interpolateAtTime(s.x, s.t, simTime),
      z: interpolateAtTime(s.z, s.t, simTime),
      vx: interpolateAtTime(s.vx, s.t, simTime),
      vz: interpolateAtTime(s.vz, s.t, simTime),
      speed: interpolateAtTime(s.speed, s.t, simTime),
      accel: interpolateAtTime(s.accel, s.t, simTime),
      rho: interpolateAtTime(s.rho, s.t, simTime),
      mach: interpolateAtTime(s.mach, s.t, simTime),
    };
  }, [sim, simTime]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = theme === 'dark';
    const colors = {
      bg: isDark ? '#151b23' : '#ffffff',
      plotBg: isDark ? '#10161e' : '#fafbfc',
      grid: isDark ? '#212b38' : '#e6ebf2',
      border: isDark ? '#303b4a' : '#d5dde7',
      ground: isDark ? '#4b596b' : '#94a3b8',
      tickText: isDark ? '#8b949e' : '#64748b',
      axisTitle: isDark ? '#a2aebc' : '#475569',
      ghostPath: isDark ? 'rgba(96,165,250,0.28)' : 'rgba(29,78,216,0.20)',
      activePath: isDark ? '#60a5fa' : '#1d4ed8',
      apogee: isDark ? '#fbbf24' : '#b45309',
      impact: isDark ? '#fb7185' : '#be123c',
      vector: isDark ? '#2dd4bf' : '#0f766e',
      dotFill: isDark ? '#e6edf3' : '#ffffff',
    };

    const dpr = window.devicePixelRatio || 1;
    const { width, height } = size;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = { left: 56, right: 26, top: 24, bottom: 38 };
    const plotW = Math.max(100, width - pad.left - pad.right);
    const plotH = Math.max(100, height - pad.top - pad.bottom);

    const { x, z, t } = sim.series;
    const xMin = Math.min(0, ...x);
    const xMax = Math.max(10, ...x);
    const zMin = 0;
    const zMax = Math.max(5, ...z) * 1.18;

    const xSpan = Math.max(10, xMax - xMin);
    const padX = xSpan * 0.04;
    const worldXMin = xMin - padX;
    const worldXMax = xMax + padX;

    const toPxX = (wx: number) => pad.left + ((wx - worldXMin) / (worldXMax - worldXMin)) * plotW;
    const toPxY = (wz: number) => pad.top + plotH - ((wz - zMin) / (zMax - zMin)) * plotH;

    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = colors.plotBg;
    ctx.fillRect(pad.left, pad.top, plotW, plotH);

    // Gridlines
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = colors.tickText;

    const xTicks = 6;
    for (let i = 0; i <= xTicks; i++) {
      const wx = worldXMin + (i / xTicks) * (worldXMax - worldXMin);
      const px = toPxX(wx);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(`${wx.toFixed(0)}`, px, pad.top + plotH + 15);
    }

    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const wz = zMin + (i / yTicks) * (zMax - zMin);
      const py = toPxY(wz);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(`${wz.toFixed(0)}`, pad.left - 8, py + 3);
    }

    // Axes labels
    ctx.fillStyle = colors.axisTitle;
    ctx.font = '11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Downrange Distance x (m)', pad.left + plotW / 2, height - 6);
    ctx.save();
    ctx.translate(15, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Altitude z (m)', 0, 0);
    ctx.restore();

    // Ground line
    const yGround = toPxY(0);
    ctx.strokeStyle = colors.ground;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, yGround);
    ctx.lineTo(pad.left + plotW, yGround);
    ctx.stroke();

    // Ghost full path
    ctx.strokeStyle = colors.ghostPath;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < x.length; i++) {
      const px = toPxX(x[i]);
      const py = toPxY(z[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Active path
    ctx.strokeStyle = colors.activePath;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < x.length; i++) {
      if (t[i] > simTime) break;
      const px = toPxX(x[i]);
      const py = toPxY(z[i]);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    const curPx = toPxX(current.x);
    const curPy = toPxY(current.z);
    if (started) ctx.lineTo(curPx, curPy);
    ctx.stroke();

    // Apogee marker
    const apPx = toPxX(sim.metrics.apogee_x_m);
    const apPy = toPxY(sim.metrics.max_altitude_m);
    ctx.fillStyle = colors.apogee;
    ctx.beginPath();
    ctx.moveTo(apPx, apPy - 6);
    ctx.lineTo(apPx - 5, apPy + 3);
    ctx.lineTo(apPx + 5, apPy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Apogee ${sim.metrics.max_altitude_m.toFixed(1)} m`, apPx, apPy - 10);

    // Impact marker
    const impPx = toPxX(sim.metrics.range_m);
    const impPy = toPxY(z[z.length - 1]);
    ctx.strokeStyle = colors.impact;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(impPx - 4.5, impPy - 4.5);
    ctx.lineTo(impPx + 4.5, impPy + 4.5);
    ctx.moveTo(impPx + 4.5, impPy - 4.5);
    ctx.lineTo(impPx - 4.5, impPy + 4.5);
    ctx.stroke();
    ctx.fillStyle = colors.impact;
    ctx.textAlign = 'right';
    ctx.fillText(
      `Impact ${sim.metrics.range_m.toFixed(1)} m`,
      Math.min(impPx, pad.left + plotW - 4),
      impPy - 10
    );

    // Velocity vector
    const vNorm = Math.max(1e-3, Math.hypot(current.vx, current.vz));
    const arrowLen = Math.min(44, Math.max(18, (current.speed / Math.max(sim.metrics.max_speed_mps, 1)) * 40));
    const ux = current.vx / vNorm;
    const uy = -current.vz / vNorm;
    const tipX = curPx + ux * arrowLen;
    const tipY = curPy + uy * arrowLen;

    ctx.strokeStyle = colors.vector;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(curPx, curPy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    const headLen = 6;
    const ang = Math.atan2(uy, ux);
    ctx.fillStyle = colors.vector;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - headLen * Math.cos(ang - Math.PI / 6), tipY - headLen * Math.sin(ang - Math.PI / 6));
    ctx.lineTo(tipX - headLen * Math.cos(ang + Math.PI / 6), tipY - headLen * Math.sin(ang + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    // Moving point mass
    ctx.fillStyle = colors.dotFill;
    ctx.strokeStyle = colors.activePath;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(curPx, curPy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);
  }, [sim, simTime, size, current, theme]);

  const handleTogglePlay = () => {
    if (!playing && simTime >= totalTime) {
      setSimTime(0);
    }
    setPlaying((p) => !p);
  };

  const handleRestart = () => {
    setSimTime(0);
    setPlaying(true);
  };

  return (
    <div className="panel overflow-hidden">
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div>
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            Animated Trajectory Playback
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Interpolated from actual ODE solver states (teal arrow shows velocity vector)
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="btn-primary !px-2.5 !py-1 !text-[11px]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : simTime >= totalTime ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="btn-secondary !px-2 !py-1 !text-[11px]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="field-input !w-auto !py-1 !text-[11px]"
          >
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </div>
      </div>

      <div ref={wrapperRef} className="w-full" style={{ backgroundColor: 'var(--bg-surface)' }}>
        <canvas ref={canvasRef} style={{ width: size.width, height: size.height, display: 'block' }} />
      </div>

      <div
        className="flex items-center gap-3 border-t px-4 py-2"
        style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-inset)' }}
      >
        <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          t = {simTime.toFixed(2)} s
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(0.01, totalTime)}
          step={Math.max(0.005, totalTime / 400)}
          value={Math.min(simTime, totalTime)}
          onChange={(e) => {
            setPlaying(false);
            setSimTime(parseFloat(e.target.value));
          }}
          className="range-slider flex-1"
        />
        <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {totalTime.toFixed(2)} s
        </span>
      </div>

      <div
        className="grid grid-cols-3 gap-px border-t sm:grid-cols-6"
        style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--border-color)' }}
      >
        {[
          { k: 'X (m)', v: current.x.toFixed(2), c: 'var(--accent)' },
          { k: 'Z (m)', v: current.z.toFixed(2), c: 'var(--accent)' },
          { k: 'Vx (m/s)', v: current.vx.toFixed(2), c: 'var(--teal)' },
          { k: 'Vz (m/s)', v: current.vz.toFixed(2), c: 'var(--teal)' },
          { k: '|V| (m/s)', v: current.speed.toFixed(2), c: 'var(--text-primary)' },
          { k: 'Mach / ρ', v: `${current.mach.toFixed(2)} / ${current.rho.toFixed(3)}`, c: 'var(--amber)' },
        ].map((item) => (
          <div key={item.k} className="px-3 py-2" style={{ backgroundColor: 'var(--bg-surface)' }}>
            <div className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
              {item.k}
            </div>
            <div className="font-mono text-xs font-semibold tabular-nums" style={{ color: item.c }}>
              {item.v}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
