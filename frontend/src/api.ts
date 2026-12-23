import type {
  AtmosphereProfile,
  CompareModelsResult,
  ControlResult,
  MonteCarloResult,
  PNCompareResult,
  PNResult,
  SimulationResult,
  SolverCompareResult,
  StatusResponse,
  SweepResult,
  TrajectoryParams,
} from './types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const DEFAULT_PARAMS: TrajectoryParams = {
  g: 9.80665,
  rho: 1.225,
  Cd: 0.35,
  area: 0.012,
  mass0: 2.0,
  v0: 120.0,
  launchAngleDeg: 42.0,
  windX: 0.0,
  windZ: 0.0,
  thrust: 0.0,
  thrustAngleOffsetDeg: 0.0,
  tMax: 60.0,
  maxStep: 0.02,
  atmosphereModel: 'constant',
  solver: 'RK45',
  relTol: 1e-7,
  absTol: 1e-9,
};

export const api = {
  getStatus: () => request<StatusResponse>('/api/status'),
  simulate: (params: TrajectoryParams) =>
    request<SimulationResult>('/api/simulate', { method: 'POST', body: JSON.stringify(params) }),
  downloadTrajectoryCsv: async (params: TrajectoryParams) => {
    const res = await fetch(`${API_BASE}/api/simulate/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`CSV export failed (HTTP ${res.status})`);
    const text = await res.text();
    triggerCsvDownload(text, 'trajectory_simulation.csv');
  },
  runSweep: (payload: {
    base_params: TrajectoryParams;
    param_name: string;
    start: number;
    end: number;
    num_cases: number;
    compare_params?: TrajectoryParams | null;
  }) => request<SweepResult>('/api/sweep', { method: 'POST', body: JSON.stringify(payload) }),
  runMonteCarlo: (payload: {
    n_runs: number;
    base_params: TrajectoryParams;
    std_wind_x: number;
    std_launch_angle_deg: number;
    rel_std_v0: number;
    rel_std_cd: number;
    seed: number;
  }) => request<MonteCarloResult>('/api/monte-carlo', { method: 'POST', body: JSON.stringify(payload) }),
  runControl: (payload: { wn: number; zeta: number; w_min?: number; w_max?: number }) =>
    request<ControlResult>('/api/control', { method: 'POST', body: JSON.stringify(payload) }),
  runPN: (payload: { N: number; mode: 'corrected' | 'legacy'; vm?: number; vt?: number; target_heading_deg?: number }) =>
    request<PNResult>('/api/pn', { method: 'POST', body: JSON.stringify(payload) }),
  comparePN: (payload: { ns?: number[]; vm?: number; vt?: number; target_heading_deg?: number }) =>
    request<PNCompareResult>('/api/pn/compare', { method: 'POST', body: JSON.stringify(payload) }),
  compareModels: (payload: {
    params_a: TrajectoryParams;
    params_b: TrajectoryParams;
    label_a: string;
    label_b: string;
  }) => request<CompareModelsResult>('/api/compare', { method: 'POST', body: JSON.stringify(payload) }),
  compareSolvers: (params: TrajectoryParams) =>
    request<SolverCompareResult>('/api/solvers/compare', { method: 'POST', body: JSON.stringify(params) }),
  getAtmosphereProfile: (maxAltitude = 20000) =>
    request<AtmosphereProfile>(`/api/atmosphere?max_altitude_m=${maxAltitude}`),
};

export function triggerCsvDownload(csvText: string, filename: string): void {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
