import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  GitCompare,
  LayoutDashboard,
  Menu,
  Moon,
  Play,
  Radar,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import { api, DEFAULT_PARAMS } from './api';
import { ChaiButton } from './components/ChaiButton';
import { ThemeProvider, useTheme } from './theme';
import type { NavSection, SimulationResult, StatusResponse, TrajectoryParams } from './types';
import { OverviewView } from './views/OverviewView';
import { SimulatorView } from './views/SimulatorView';
import { SensitivityView } from './views/SensitivityView';
import { MonteCarloView } from './views/MonteCarloView';
import { ControlView } from './views/ControlView';
import { PNView } from './views/PNView';
import { ComparisonView } from './views/ComparisonView';
import { DocsView } from './views/DocsView';
import { AdminSupportersView } from './views/AdminSupportersView';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'simulator', label: 'Trajectory Simulator', icon: Play },
  { id: 'sensitivity', label: 'Parameter Analysis', icon: TrendingUp },
  { id: 'monte-carlo', label: 'Monte Carlo Analysis', icon: Activity },
  { id: 'control', label: 'Control Systems', icon: SlidersHorizontal },
  { id: 'pn', label: 'PN Demonstration', icon: Radar },
  { id: 'comparison', label: 'Model Comparison', icon: GitCompare },
  { id: 'docs', label: 'Documentation', icon: BookOpen },
];

function AppShell() {
  const { theme, toggleTheme } = useTheme();
  const [section, setSection] = useState<NavSection>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [params, setParams] = useState<TrajectoryParams>({ ...DEFAULT_PARAMS });
  const [sim, setSim] = useState<SimulationResult | null>(null);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const s = await api.getStatus();
      setStatus(s);
    } catch {
      // ignore if backend briefly unreachable
    }
  }, []);

  const runSimulation = useCallback(
    async (p: TrajectoryParams) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.simulate(p);
        setSim(res);
        await refreshStatus();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Simulation failed. Is the backend running?');
      } finally {
        setLoading(false);
      }
    },
    [refreshStatus]
  );

  useEffect(() => {
    refreshStatus();
    runSimulation(DEFAULT_PARAMS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectNav = (id: NavSection) => {
    setSection(id);
    setMobileOpen(false);
    refreshStatus();
  };

  const activeTitle = NAV_ITEMS.find((n) => n.id === section)?.label ?? 'Overview';

  const statusColor =
    loading || status?.status === 'Running'
      ? '#d97706'
      : error || status?.status === 'Failed'
      ? '#e11d48'
      : status?.status === 'Completed'
      ? '#0d9488'
      : '#94a3b8';

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col border-r transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="flex h-14 items-center justify-between border-b px-4"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent)',
              }}
            >
              <Compass className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-[13px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                TrajSim
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Dispersion Lab
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 lg:hidden"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  fontWeight: active ? 600 : 500,
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div
          className="border-t p-4 text-[11px] leading-relaxed"
          style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
        >
          <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            Athar Ashraf War
          </div>
          <div>B.E. ETCE · Jadavpur University</div>
          <div className="mt-1.5 font-mono text-[10px]" style={{ color: 'var(--amber)' }}>
            {status?.engine.executing_in_matlab
              ? 'Engine: MATLAB'
              : 'Engine: Python / SciPy'}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b px-4 backdrop-blur-md lg:px-6"
          style={{
            backgroundColor: 'var(--bg-header)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn-secondary !p-1.5 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1
              className="truncate text-sm font-semibold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {activeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className="hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] sm:inline-flex"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColor }} />
              {loading ? 'Running' : error ? 'Failed' : status?.status ?? 'Idle'}
            </span>

            <span
              className="hidden font-mono text-[11px] md:inline"
              style={{ color: 'var(--text-muted)' }}
            >
              Runs: <strong style={{ color: 'var(--text-primary)' }}>{status?.total_simulations ?? 0}</strong>
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="btn-secondary !p-1.5"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <ChaiButton />
          </div>
        </header>

        <main key={section} className="view-enter mx-auto w-full max-w-[1380px] flex-1 p-4 lg:p-6">
          {error && (
            <div className="callout-rose mb-4 px-4 py-3 text-xs">
              <strong>Backend Error:</strong> {error}
            </div>
          )}

          {section === 'overview' && (
            <OverviewView
              status={status}
              lastSim={sim}
              onNavigate={handleSelectNav}
              onRunBaseline={() => runSimulation(DEFAULT_PARAMS)}
              loading={loading}
            />
          )}
          {section === 'simulator' && (
            <SimulatorView
              params={params}
              onParamsChange={setParams}
              sim={sim}
              onRun={runSimulation}
              loading={loading}
            />
          )}
          {section === 'sensitivity' && <SensitivityView baseParams={params} />}
          {section === 'monte-carlo' && <MonteCarloView baseParams={params} />}
          {section === 'control' && <ControlView />}
          {section === 'pn' && <PNView />}
          {section === 'comparison' && <ComparisonView baseParams={params} />}
          {section === 'docs' && <DocsView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const isAdminSupporters =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/admin/supporters';

  return (
    <ThemeProvider>
      {isAdminSupporters ? <AdminSupportersView /> : <AppShell />}
    </ThemeProvider>
  );
}
