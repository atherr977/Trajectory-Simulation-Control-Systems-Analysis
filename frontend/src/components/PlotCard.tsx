import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { Download } from 'lucide-react';
import { chartPalette, useTheme } from '../theme';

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
  const { theme } = useTheme();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const p = chartPalette(theme);

    const baseLayout: Partial<Plotly.Layout> = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: p.plotBg,
      font: {
        family: 'Plus Jakarta Sans, system-ui, -apple-system, sans-serif',
        color: p.text,
        size: 11,
      },
      margin: { l: 56, r: 22, t: 24, b: 44 },
      xaxis: {
        gridcolor: p.grid,
        zerolinecolor: p.zeroLine,
        linecolor: p.axisLine,
        tickfont: { color: p.tickText, size: 10, family: 'IBM Plex Mono, monospace' },
        title: { font: { color: p.text, size: 11 } },
      },
      yaxis: {
        gridcolor: p.grid,
        zerolinecolor: p.zeroLine,
        linecolor: p.axisLine,
        tickfont: { color: p.tickText, size: 10, family: 'IBM Plex Mono, monospace' },
        title: { font: { color: p.text, size: 11 } },
      },
      legend: {
        bgcolor: p.legendBg,
        bordercolor: p.legendBorder,
        borderwidth: 1,
        font: { color: p.text, size: 10 },
      },
      hoverlabel: {
        bgcolor: p.hoverBg,
        bordercolor: p.hoverBorder,
        font: { color: p.hoverText, size: 11, family: 'IBM Plex Mono, monospace' },
      },
    };

    const mergedLayout: Partial<Plotly.Layout> = {
      ...baseLayout,
      ...layout,
      xaxis: { ...baseLayout.xaxis, ...(layout.xaxis || {}) },
      yaxis: { ...baseLayout.yaxis, ...(layout.yaxis || {}) },
      legend: { ...baseLayout.legend, ...(layout.legend || {}) },
      margin: { ...baseLayout.margin, ...(layout.margin || {}) },
      height,
      autosize: true,
    };

    Plotly.react(el, data, mergedLayout, {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    });
  }, [data, layout, height, theme]);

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
      <div
        className="flex items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div>
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {rightSlot}
          <button
            type="button"
            onClick={handleExportPng}
            title="Export chart as PNG"
            className="btn-secondary !px-2 !py-1 !text-[10px]"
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
