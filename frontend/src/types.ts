export interface EngineInfo {
  engine_type: string;
  engine_label: string;
  matlab_binary: string | null;
  matlab_engine_installed: boolean;
  executing_in_matlab: boolean;
  note: string;
}

export interface TrajectoryParams {
  g: number;
  rho: number;
  Cd: number;
  area: number;
  mass0: number;
  v0: number;
  launchAngleDeg: number;
  windX: number;
  windZ: number;
  thrust: number;
  thrustAngleOffsetDeg: number;
  tMax: number;
  maxStep: number;
  atmosphereModel: 'constant' | 'isa';
  solver: 'RK45' | 'RK23' | 'DOP853' | 'Radau' | 'ode45' | 'ode23';
  relTol: number;
  absTol: number;
}

export interface TrajectoryMetrics {
  range_m: number;
  terminal_speed_mps: number;
  impact_angle_deg: number;
  flight_time_s: number;
  max_altitude_m: number;
  apogee_x_m: number;
  apogee_time_s: number;
  max_speed_mps: number;
  max_accel_mps2: number;
  launch_speed_mps: number;
  kinetic_energy_initial_J: number;
  kinetic_energy_impact_J: number;
  energy_loss_pct: number;
  impacted: boolean;
  num_steps: number;
  nfev: number;
  elapsed_ms: number;
  solver: string;
  solver_label: string;
}

export interface TrajectorySeries {
  t: number[];
  x: number[];
  z: number[];
  vx: number[];
  vz: number[];
  speed: number[];
  ax: number[];
  az: number[];
  accel: number[];
  rho: number[];
  temp_K: number[];
  mach: number[];
  mass: number[];
}

export interface SimulationResult {
  engine: EngineInfo;
  params: TrajectoryParams;
  metrics: TrajectoryMetrics;
  series: TrajectorySeries;
}

export interface HistoryEntry {
  id: number;
  timestamp: string;
  module: string;
  summary: string;
  params: Record<string, unknown>;
  metrics: TrajectoryMetrics | null;
  status: string;
}

export interface StatusResponse {
  engine: EngineInfo;
  status: 'Idle' | 'Running' | 'Completed' | 'Failed';
  total_simulations: number;
  last_params: TrajectoryParams;
  last_metrics: TrajectoryMetrics | null;
  history: HistoryEntry[];
}

export interface SweepRow {
  param_value: number;
  range_m: number;
  terminal_speed_mps: number;
  impact_angle_deg: number;
  max_altitude_m: number;
  flight_time_s: number;
}

export interface LocalSensitivity {
  param: string;
  label: string;
  normalized_sensitivity: number;
  delta_range_m: number;
  note: string;
}

export interface SweepResult {
  engine: EngineInfo;
  param_name: string;
  param_label: string;
  param_unit: string;
  base_params: TrajectoryParams;
  rows: SweepRow[];
  compare_rows: SweepRow[] | null;
  summary: {
    max_range_row: SweepRow;
    min_range_row: SweepRow;
    max_range_idx: number;
    min_range_idx: number;
  };
  local_sensitivities: LocalSensitivity[];
}

export interface MonteCarloResult {
  engine: EngineInfo;
  nRuns: number;
  seed: number;
  base_params: TrajectoryParams;
  perturbations: {
    stdWindX: number;
    stdLaunchAngleDeg: number;
    relStdV0: number;
    relStdCd: number;
  };
  stats: {
    rangeMean: number;
    rangeStd: number;
    rangeMedian: number;
    rangeMAD_m: number;
    rangeMin: number;
    rangeMax: number;
    rangeP05: number;
    rangeP95: number;
    terminalSpeedMean: number;
    terminalSpeedStd: number;
    maxAltitudeMean: number;
    flightTimeMean: number;
    elapsed_ms: number;
    dimensionNote: string;
  };
  correlations: {
    windX: number;
    launchAngleDeg: number;
    v0: number;
    Cd: number;
  };
  ranges: number[];
  terminalSpeeds: number[];
  samples: {
    range: number[];
    windX: number[];
    launchAngleDeg: number[];
    v0: number[];
    Cd: number[];
    flightTime: number[];
    maxAltitude: number[];
    impactAngle: number[];
  };
}

export interface ControlResult {
  engine: EngineInfo;
  wn: number;
  zeta: number;
  regime: string;
  poles: { re: number; im: number }[];
  zeros: { re: number; im: number }[];
  metrics: {
    overshoot_pct: number;
    rise_time_s: number | null;
    settling_time_s: number | null;
    peak_time_s: number | null;
    bandwidth_rad_s: number;
    resonant_peak_db: number | null;
    resonant_freq_rad_s: number | null;
    dc_gain: number;
  };
  bode: {
    frequency_rad_s: number[];
    magnitude_db: number[];
    phase_deg: number[];
  };
  time: {
    t_s: number[];
    step: number[];
    impulse: number[];
  };
  disclaimer: string;
}

export interface PNResult {
  engine?: EngineInfo;
  N: number;
  mode: 'corrected' | 'legacy';
  miss_distance_m: number;
  intercepted: boolean;
  flight_time_s: number;
  max_accel_g: number;
  series: {
    t: number[];
    mx: number[];
    my: number[];
    tx: number[];
    ty: number[];
    separation_m: number[];
    los_rate_rad_s: number[];
    closing_velocity_mps: number[];
    a_cmd_g: number[];
  };
}

export interface PNCompareResult {
  engine: EngineInfo;
  ns: number[];
  corrected: PNResult[];
  legacy: PNResult[];
}

export interface CompareModelsResult {
  engine: EngineInfo;
  label_a: string;
  label_b: string;
  sim_a: SimulationResult;
  sim_b: SimulationResult;
  deltas: Record<string, { a: number; b: number; diff: number; pct: number }>;
}

export interface SolverCompareRow {
  solver: string;
  label: string;
  relTol: number;
  absTol: number;
  range_m: number;
  range_err_m: number;
  flight_time_s: number;
  time_err_s: number;
  max_altitude_m: number;
  elapsed_ms: number;
  num_steps: number;
  nfev: number;
}

export interface SolverCompareResult {
  engine: EngineInfo;
  base_params: TrajectoryParams;
  reference: {
    solver: string;
    relTol: number;
    absTol: number;
    range_m: number;
    flight_time_s: number;
    max_altitude_m: number;
    terminal_speed_mps: number;
  };
  rows: SolverCompareRow[];
  note: string;
}

export interface AtmosphereProfile {
  altitude_m: number[];
  rho_kg_m3: number[];
  temp_K: number[];
  pressure_kPa: number[];
  a_mps: number[];
  constant_rho_kg_m3: number;
}

export type NavSection =
  | 'overview'
  | 'simulator'
  | 'sensitivity'
  | 'monte-carlo'
  | 'control'
  | 'pn'
  | 'comparison'
  | 'docs';
