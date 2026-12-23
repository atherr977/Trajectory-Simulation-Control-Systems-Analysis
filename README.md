# Trajectory Simulation & Dispersion Analysis

An enhanced 4th-year engineering project (Electronics & Telecommunication Engineering, Jadavpur University) combining a modular **MATLAB** point-mass simulation codebase with an interactive **React + TypeScript + Plotly** engineering dashboard backed by a real-time **FastAPI + SciPy** numerical simulation server.

---

## Features

### Simulation & Analysis Modules
- **Point-Mass Trajectory Simulator:** 2D inertial point-mass model with gravity, quadratic aerodynamic drag, background wind, optional fixed-angle constant thrust, and exact ground-impact event detection. Animated HTML5 Canvas playback with play/pause/restart/scrub/speed controls plus live `(x, z, Vx, Vz, |V|, Mach, ρ)` telemetry.
- **Altitude-Dependent Atmosphere (ISA 1976):** Toggle between constant sea-level air density and the U.S. Standard Atmosphere 1976 model (`src/isa_atmosphere.m` and `backend/physics.py`) with geopotential altitude correction.
- **Parameter Sensitivity Analysis:** Sweep launch angle, initial velocity, drag coefficient, air density, wind velocity, reference area, or mass. Displays range, terminal speed, impact angle, min/max highlighted tables, overlay comparisons, and finite-difference local elasticity indices.
- **Monte Carlo Dispersion Analysis:** Reproducible 1D downrange uncertainty study with configurable seed and parameter standard deviations (`windX`, `launchAngleDeg`, `v0`, `Cd`). Reports mean, SD, median, min/max, P5–P95, **1D MAD** (explicitly **not** 2D CEP), terminal-speed distribution, driver scatter plots, and Pearson correlations.
- **Control Systems Analysis:** Illustrative canonical second-order system `H(s) = wn^2 / (s^2 + 2*zeta*wn*s + wn^2)` with interactive `wn` and `zeta` sliders, Bode magnitude/phase plots, step & impulse responses, s-plane pole-zero map, % overshoot, rise time, 2% settling time, peak time, resonant peak, and -3 dB bandwidth. *Not a validated autopilot.*
- **Proportional Navigation Demonstration:** Compares the **corrected planar LOS-rate kinematics** (including interceptor velocity) side-by-side with the **legacy diagnostic equation** (which omitted interceptor velocity in the original `pn_guidance_demo.m`). Includes `N = 2..5` comparison, trajectories, separation, and LOS rate plots.
- **Model & Solver Comparison:** Side-by-side overlays (Constant vs ISA 1976, Vacuum vs Drag, 35° vs 45°, Headwind vs Tailwind) with metric delta tables, ISA density profile, and ODE solver accuracy-vs-cost benchmark (`RK45`, `RK23`, `DOP853`, `Radau` in Python; `ode45`, `ode23`, `ode113` in MATLAB).
- **Exports:** CSV export of trajectory time histories, parameter sweeps, and individual Monte Carlo runs, plus PNG export on every Plotly chart.
- **Built-in Academic Documentation:** KaTeX-rendered governing equations, parameter/SI units reference, PN derivation, assumptions, limitations, and execution instructions inside the dashboard.

---

## Architecture & Engine Transparency

```text
├── src/                          # Pure MATLAB R2020b+ simulation library (no toolboxes required)
│   ├── default_params.m          # Default SI parameters (+ optional atm/solver config)
│   ├── isa_atmosphere.m          # U.S. Standard Atmosphere 1976 (0–84.85 km)
│   ├── point_mass_rhs.m          # 2D point-mass ODEs with constant or ISA density
│   ├── simulate_point_mass.m     # ode45 / ode23 / ode113 integration + ground event
│   ├── impact_metrics.m          # Range, speed, angle, apogee, energy-loss metrics
│   ├── compare_solvers.m         # ode45 / ode23 / ode113 benchmark vs tight reference
│   ├── run_sensitivity_analysis.m# Reusable multi-parameter sweep helper
│   ├── run_monte_carlo.m         # Reproducible 1D downrange Monte Carlo study
│   ├── run_control_analysis.m    # Illustrative 2nd-order Bode/step/impulse/poles
│   ├── pn_guidance_demo.m        # Planar PN ('corrected' & 'legacy' modes)
│   └── three_state_rhs.m         # Illustrative 3-state toy model (unused by core)
├── scripts/                      # Standalone MATLAB demo scripts
│   ├── run_point_mass_demo.m
│   ├── run_parameter_sweep.m
│   ├── run_monte_carlo_demo.m
│   ├── run_pn_demo.m
│   ├── run_control_analysis_demo.m
│   ├── run_solver_comparison.m
│   └── run_atmosphere_comparison.m
├── tests/
│   └── test_core.m               # 10 MATLAB unit tests (analytics, ISA, MC, control, PN)
├── backend/                      # FastAPI + SciPy/NumPy numerical simulation bridge
│   ├── physics.py                # Faithful Python/SciPy mirror of src/*.m
│   ├── engine_adapter.py         # Transparently detects MATLAB / matlab.engine
│   ├── main.py                   # Async REST API, history tracking, CSV export
│   ├── test_backend.py           # 9 mathematical & API verification tests
│   └── requirements.txt
├── frontend/                     # React 19 + TypeScript + Vite + Tailwind + Plotly + KaTeX
│   └── src/
│       ├── api.ts, types.ts, App.tsx
│       ├── components/           # TrajectoryCanvas, PlotCard, MathTex, MetricCard, etc.
│       └── views/                # 8 interactive dashboard modules
├── docs/                         # Mathematical reference & learning/interview guide
├── simulink/                     # Optional Simulink exercise instructions
├── run_demo.m                    # Runs all original MATLAB demo scripts
└── start_dashboard.ps1           # PowerShell launcher for backend + frontend
```

> **Engine Note:** MATLAB is not installed in the development environment where the dashboard was built. Therefore, `backend/engine_adapter.py` detects MATLAB availability and transparently runs all web-dashboard simulations through `backend/physics.py` (real `scipy.integrate.solve_ivp` ODE integration matching `src/*.m` equations). The UI status badge explicitly displays the active engine so Python execution is never misrepresented as MATLAB execution.

---

## Mathematical Model

### State Vector & Translational Equations
- State: `y = [x, z, vx, vz, m]^T` (SI units: m, m/s, kg).
- Relative air velocity: `v_rel = [vx - windX, vz - windZ]^T`.
- Quadratic aerodynamic drag: `D = 0.5 * rho(z) * Cd * A * ||v_rel|| * v_rel`.
- Accelerations:
  - `dvx/dt = (T/m) * cos(alpha) - Dx/m`
  - `dvz/dt = (T/m) * sin(alpha) - Dz/m - g`
  - `dm/dt = 0` (constant mass; `alpha = launchAngleDeg + thrustAngleOffsetDeg` is fixed inertial when thrust is enabled).

### Proportional Navigation Kinematic Fix
The original `src/pn_guidance_demo.m` computed line-of-sight rate without subtracting interceptor velocity:
- Legacy (unvalidated): `lambdaDot = (rx * vty - ry * vtx) / (rx^2 + ry^2)`
- Corrected planar model: `lambdaDot = (rx * (vty - vmy) - ry * (vtx - vmx)) / (rx^2 + ry^2)`

Both modes are retained (`'corrected'` default, `'legacy'` selectable) for transparent comparison and verification.

### Monte Carlo Dispersion Statistic
Crossrange dynamics are not modeled. Reported `rangeMAD_m = median(|R_i - median(R)|)` is a **one-dimensional robust spread metric**, **not** Circular Error Probable (CEP).

---

## How to Run

### Option 1: Interactive Web Dashboard (Backend + Frontend)

**Prerequisites:** Python 3.10+, Node.js 20+.

1. Install Python dependencies (one-time):
   ```powershell
   python -m pip install -r backend/requirements.txt
   ```
2. Install frontend dependencies (one-time):
   ```powershell
   cd frontend
   npm install
   cd ..
   ```
3. Launch both services (either via PowerShell script or two terminals):
   ```powershell
   # Quick launcher
   .\start_dashboard.ps1
   ```
   Or separately:
   ```powershell
   # Terminal 1 — Backend API (http://127.0.0.1:8000)
   python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

   # Terminal 2 — Frontend Dashboard (http://127.0.0.1:5173)
   cd frontend
   node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173
   ```
   *(Note: invoking Vite/tsc through `node` avoids Windows `cmd.exe` splitting on the `&` character in the repository folder name.)*

4. Open **http://127.0.0.1:5173** in your browser. Interactive API docs are available at **http://127.0.0.1:8000/docs**.

### Option 2: Native MATLAB (when MATLAB R2020b+ is installed)

```matlab
run_demo
```
Individual new demos:
```matlab
run('scripts/run_atmosphere_comparison.m');
run('scripts/run_solver_comparison.m');
```

---

## Verification & Testing

### Python Backend & Mathematical Tests
```powershell
python -m unittest backend.test_backend -v
```
Tests verify: vacuum analytical range/apogee/flight-time/symmetry, vertical 90° launch edge case, drag & wind physical consistency, ISA 1976 sea-level & tropopause values, ODE solver convergence vs tight `DOP853` reference, Monte Carlo reproducibility & absence of CEP field, second-order closed-form step metrics, corrected vs legacy PN interception, and FastAPI endpoints + input validation.

### MATLAB Unit Tests (run in MATLAB)
```matlab
addpath('src');
results = runtests('tests/test_core.m');
disp(results);
```

### Frontend Build Check
```powershell
cd frontend
npm run build
```

---

## Assumptions, Limitations & Future Work

- 2D planar point-mass model (no lift, crossrange state, yaw/pitch moments, Earth curvature, or Coriolis effect).
- Constant mass (no propellant burn-down or thrust-profile scheduling).
- Control-systems module is an illustrative second-order transfer function, not a validated flight-control autopilot.
- PN demonstration is an ideal planar kinematic model decoupled from the point-mass trajectory simulator.
- Future extensions: 3D trajectory with crossrange + validated 2D CEP, variable-mass rocket propulsion, 3-DOF/6-DOF rigid-body dynamics, and MATLAB/Simulink parity verification.

---

## Author

**Athar Ashraf War**  
Electronics and Telecommunication Engineering  
Jadavpur University  
[GitHub](https://github.com/atherr977)
