import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { Download } from 'lucide-react';

export const DARK_LAYOUT_BASE: Partial<Plotly.Layout> = {
  paper_bgcolor: 'rgba(0,0,0,0)',
  plot_bgcolor: 'rgba(7,11,20,0.65)',
  font: {
    family: 'Inter, system-ui, -apple-system, sans-serif',
    color: '#cbd5e1',
    size: 11,
  },
  margin: { l: 56, r: 22, t: 28, b: 44 },
  xaxis: {
    gridcolor: '#1b2842',
    zerolinecolor: '#2c4166',
    linecolor: '#263759',
    tickfont: { color: '#94a3b8', size: 10 },
    title: { font: { color: '#cbd5e1', size: 11 } },
  },
  yaxis: {
    gridcolor: '#1b2842',
    zerolinecolor: '#2c4166',
    linecolor: '#263759',
    tickfont: { color: '#94a3b8', size: 10 },
    title: { font: { color: '#cbd5e1', size: 11 } },
  },
  legend: {
    bgcolor: 'rgba(14,22,38,0.82)',
    bordercolor: '#1e2d4a',
    borderwidth: 1,
    font: { color: '#e2e8f0', size: 10 },
  },
  hoverlabel: {
    bgcolor: '#0f172a',
    bordercolor: '#334155',
    font: { color: '#f1f5f9', size: 11 },
  },
};

interface PlotCardProps {
  title: string;
  subtitle?: string;
  data: Plotly.Data[];
  layout?: Partial<Plotly.Layout>;
  height?: number;
  filename?: string;
  rightSlot?: React.ReactNode;
}

export function PlotCard({
  title,
  subtitle,
  data,
  layout = {},
  height = 290,
  filename = 'plot',
  rightSlot,
}: PlotCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const mergedLayout: Partial<Plotly.Layout> = {
      ...DARK_LAYOUT_BASE,
      ...layout,
      xaxis: { ...DARK_LAYOUT_BASE.xaxis, ...(layout.xaxis || {}) },
      yaxis: { ...DARK_LAYOUT_BASE.yaxis, ...(layout.yaxis || {}) },
      legend: { ...DARK_LAYOUT_BASE.legend, ...(layout.legend || {}) },
      margin: { ...DARK_LAYOUT_BASE.margin, ...(layout.margin || {}) },
      height,
      autosize: true,
    };

    Plotly.react(el, data, mergedLayout, {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    });
  }, [data, layout, height]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      Plotly.Plots.resize(el);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      Plotly.purge(el);
    };
  }, []);

  const handleExportPng = () => {
    const el = containerRef.current;
    if (!el) return;
    Plotly.downloadImage(el, {
      format: 'png',
      width: 1200,
      height: Math.max(600, Math.round(height * 2)),
      filename,
    });
  };

  return (
    <div className="panel flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2.5">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {rightSlot}
          <button
            type="button"
            onClick={handleExportPng}
            title="Export chart as PNG"
            className="inline-flex items-center gap-1 rounded border border-slate-700/80 bg-slate-900/70 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:border-cyan-500/60 hover:text-cyan-300"
          >
            <Download className="h-3 w-3" />
            PNG
          </button>
        </div>
      </div>
      <div className="w-full px-1 pt-1" style={{ minHeight: height }}>
        <div ref={containerRef} className="w-full" />
      </div>
    </div>
  );
}
