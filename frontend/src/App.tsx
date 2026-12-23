import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  GitCompare,
  LayoutDashboard,
  Menu,
  Play,
  Radar,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import { api, DEFAULT_PARAMS } from './api';
import type { NavSection, SimulationResult, StatusResponse, TrajectoryParams } from './types';
import { OverviewView } from './views/OverviewView';
import { SimulatorView } from './views/SimulatorView';
import { SensitivityView } from './views/SensitivityView';
import { MonteCarloView } from './views/MonteCarloView';
import { ControlView } from './views/ControlView';
import { PNView } from './views/PNView';
import { ComparisonView } from './views/ComparisonView';
import { DocsView } from './views/DocsView';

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

export default function App() {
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

  // Initial load: fetch status and run baseline simulation so dashboard is alive with real data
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

  return (
    <div className="flex min-h-screen">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-800/90 bg-[#080d18] transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-800/90 px-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
              <Compass className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-xs font-semibold tracking-wide text-slate-100">TRAJ-SIM</div>
              <div className="text-[10px] text-slate-400">Dispersion Lab</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="text-slate-400 hover:text-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`flex w-full items-center gap-2.5 rounded px-3 py-2 text-left text-xs font-medium transition ${
                  active
                    ? 'border border-cyan-500/40 bg-cyan-500/12 text-cyan-200'
                    : 'border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/90 p-3 text-[10px] leading-relaxed text-slate-500">
          <div className="font-semibold text-slate-300">Athar Ashraf War</div>
          <div>B.E. ETCE · Jadavpur University</div>
          <div className="mt-1.5 font-mono text-[9px] text-amber-300/90">
            {status?.engine.executing_in_matlab
              ? 'ENGINE: MATLAB'
              : 'ENGINE: Python / SciPy Mirror'}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-800/90 bg-[#080d18]/90 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded border border-slate-700 p-1.5 text-slate-300 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-sm font-semibold tracking-wide text-slate-100">{activeTitle}</h1>
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            <span className="hidden items-center gap-1.5 rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-slate-300 sm:inline-flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  loading || status?.status === 'Running'
                    ? 'bg-amber-400'
                    : error || status?.status === 'Failed'
                    ? 'bg-rose-400'
                    : status?.status === 'Completed'
                    ? 'bg-emerald-400'
                    : 'bg-slate-400'
                }`}
              />
              {loading ? 'Running' : error ? 'Failed' : status?.status ?? 'Idle'}
            </span>
            <span className="hidden font-mono text-slate-400 md:inline">
              Runs: <strong className="text-slate-200">{status?.total_simulations ?? 0}</strong>
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              <strong className="font-semibold">Backend Error:</strong> {error}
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
