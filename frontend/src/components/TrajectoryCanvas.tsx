import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [simTime, setSimTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(2);
  const [size, setSize] = useState({ width: 760, height: 320 });

  const totalTime = sim.series.t[sim.series.t.length - 1] || 0;

  // Reset playback whenever a new simulation finishes
  useEffect(() => {
    setSimTime(0);
    setPlaying(true);
  }, [sim]);

  // Observe container resize
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0) {
        setSize({ width: Math.floor(rect.width), height: 310 });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Animation loop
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

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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
    const zMax = Math.max(5, ...z) * 1.16;

    const xSpan = Math.max(10, xMax - xMin);
    const padX = xSpan * 0.04;
    const worldXMin = xMin - padX;
    const worldXMax = xMax + padX;

    const toPxX = (wx: number) => pad.left + ((wx - worldXMin) / (worldXMax - worldXMin)) * plotW;
    const toPxY = (wz: number) => pad.top + plotH - ((wz - zMin) / (zMax - zMin)) * plotH;

    // Background
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, width, height);

    // Subtle plot area
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(pad.left, pad.top, plotW, plotH);

    // Gridlines
    ctx.strokeStyle = '#162238';
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';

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
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Downrange Distance x (m)', pad.left + plotW / 2, height - 6);
    ctx.save();
    ctx.translate(14, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Altitude z (m)', 0, 0);
    ctx.restore();

    // Ground baseline
    const yGround = toPxY(0);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, yGround);
    ctx.lineTo(pad.left + plotW, yGround);
    ctx.stroke();

    // Ghost full path
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < x.length; i++) {
      const px = toPxX(x[i]);
      const py = toPxY(z[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Active flown path
    ctx.strokeStyle = '#22d3ee';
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
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(apPx, apPy - 6);
    ctx.lineTo(apPx - 5, apPy + 3);
    ctx.lineTo(apPx + 5, apPy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`Apogee ${sim.metrics.max_altitude_m.toFixed(1)} m`, apPx, apPy - 10);

    // Impact marker
    const impPx = toPxX(sim.metrics.range_m);
    const impPy = toPxY(z[z.length - 1]);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(impPx - 5, impPy - 5);
    ctx.lineTo(impPx + 5, impPy + 5);
    ctx.moveTo(impPx + 5, impPy - 5);
    ctx.lineTo(impPx - 5, impPy + 5);
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.textAlign = 'right';
    ctx.fillText(`Impact ${sim.metrics.range_m.toFixed(1)} m`, Math.min(impPx, pad.left + plotW - 4), impPy - 10);

    // Velocity vector arrow at particle
    const vNorm = Math.max(1e-3, Math.hypot(current.vx, current.vz));
    const arrowLen = Math.min(44, Math.max(18, (current.speed / Math.max(sim.metrics.max_speed_mps, 1)) * 42));
    const ux = current.vx / vNorm;
    const uy = -current.vz / vNorm;
    const tipX = curPx + ux * arrowLen;
    const tipY = curPy + uy * arrowLen;

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(curPx, curPy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Arrow head
    const headLen = 6;
    const ang = Math.atan2(uy, ux);
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - headLen * Math.cos(ang - Math.PI / 6), tipY - headLen * Math.sin(ang - Math.PI / 6));
    ctx.lineTo(tipX - headLen * Math.cos(ang + Math.PI / 6), tipY - headLen * Math.sin(ang + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    // Moving particle
    ctx.fillStyle = '#070b14';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(curPx, curPy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(curPx, curPy, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Frame border
    ctx.strokeStyle = '#1e2d4a';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);
  }, [sim, simTime, size, current]);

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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2.5">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Animated 2D Trajectory Playback
          </h3>
          <p className="text-[11px] text-slate-400">
            Real-time interpolation of actual ODE solver states (green arrow = velocity vector)
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300 transition hover:bg-cyan-500/20"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : simTime >= totalTime ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1 rounded border border-slate-700/80 bg-slate-900/70 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="rounded border border-slate-700/80 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-200 outline-none focus:border-cyan-500/70"
          >
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </div>
      </div>

      <div ref={wrapperRef} className="w-full bg-[#070b14]">
        <canvas ref={canvasRef} style={{ width: size.width, height: size.height, display: 'block' }} />
      </div>

      {/* Time scrubber */}
      <div className="flex items-center gap-3 border-t border-slate-800/80 bg-slate-950/60 px-4 py-2">
        <span className="font-mono text-[11px] text-slate-400">t = {simTime.toFixed(2)} s</span>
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
          className="h-1.5 flex-1 cursor-pointer appearance-none rounded bg-slate-800 accent-cyan-400"
        />
        <span className="font-mono text-[11px] text-slate-400">{totalTime.toFixed(2)} s</span>
      </div>

      {/* Live Telemetry Strip */}
      <div className="grid grid-cols-3 gap-px border-t border-slate-800/80 bg-slate-800/80 sm:grid-cols-6">
        {[
          { k: 'X (m)', v: current.x.toFixed(2), c: 'text-cyan-300' },
          { k: 'Z (m)', v: current.z.toFixed(2), c: 'text-cyan-300' },
          { k: 'Vx (m/s)', v: current.vx.toFixed(2), c: 'text-emerald-300' },
          { k: 'Vz (m/s)', v: current.vz.toFixed(2), c: 'text-emerald-300' },
          { k: '|V| (m/s)', v: current.speed.toFixed(2), c: 'text-slate-100' },
          { k: 'Mach / ρ', v: `${current.mach.toFixed(2)} / ${current.rho.toFixed(3)}`, c: 'text-amber-300' },
        ].map((item) => (
          <div key={item.k} className="bg-[#0a101d] px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">{item.k}</div>
            <div className={`font-mono text-xs font-medium tabular-nums ${item.c}`}>{item.v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
