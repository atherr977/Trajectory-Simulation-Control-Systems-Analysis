"""
Numerical simulation physics engine mirroring the MATLAB src/ modules.

This module uses SciPy/NumPy to execute real ODE integration, Monte Carlo
sampling, control-system frequency/time response calculations, and planar
proportional-navigation kinematics when MATLAB is not installed locally.
All equations match src/*.m in SI units.
"""

from __future__ import annotations

import math
import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from scipy.integrate import solve_ivp

# U.S. Standard Atmosphere 1976 constants
G0 = 9.80665
R_AIR = 287.05287
GAMMA_AIR = 1.4
R_EARTH = 6356766.0

_ISA_HB = np.array([0.0, 11000.0, 20000.0, 32000.0, 47000.0, 51000.0, 71000.0])
_ISA_TB = np.array([288.15, 216.65, 216.65, 228.65, 270.65, 270.65, 214.65])
_ISA_LB = np.array([-0.0065, 0.0, 0.0010, 0.0028, 0.0, -0.0028, -0.0020])
_ISA_PB = np.array([101325.0, 22632.06, 5474.889, 868.0187, 110.9063, 66.93887, 3.956420])

# Map user/MATLAB solver identifiers to SciPy solve_ivp methods.
SOLVER_MAP = {
    "ode45": ("RK45", "RK45 (MATLAB ode45 equiv.)"),
    "rk45": ("RK45", "RK45 (MATLAB ode45 equiv.)"),
    "ode23": ("RK23", "RK23 (MATLAB ode23 equiv.)"),
    "rk23": ("RK23", "RK23 (MATLAB ode23 equiv.)"),
    "dop853": ("DOP853", "DOP853 (8th-order Runge-Kutta)"),
    "radau": ("Radau", "Radau (Implicit Runge-Kutta)"),
}


def default_params() -> Dict[str, Any]:
    """Return default simulation parameters matching src/default_params.m (SI)."""
    return {
        "g": 9.80665,
        "rho": 1.225,
        "Cd": 0.35,
        "area": 0.012,
        "mass0": 2.0,
        "v0": 120.0,
        "launchAngleDeg": 42.0,
        "windX": 0.0,
        "windZ": 0.0,
        "thrust": 0.0,
        "thrustAngleOffsetDeg": 0.0,
        "tMax": 60.0,
        "maxStep": 0.02,
        "atmosphereModel": "constant",
        "solver": "RK45",
        "relTol": 1e-7,
        "absTol": 1e-9,
    }


def _merge_params(overrides: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    p = default_params()
    if overrides:
        p.update({k: v for k, v in overrides.items() if v is not None})
    return p


def _validate_params(p: Dict[str, Any]) -> None:
    if p["mass0"] <= 0 or not math.isfinite(p["mass0"]):
        raise ValueError("mass0 must be finite and > 0 kg.")
    if p["v0"] < 0 or not math.isfinite(p["v0"]):
        raise ValueError("v0 must be finite and >= 0 m/s.")
    if p["g"] <= 0 or not math.isfinite(p["g"]):
        raise ValueError("g must be finite and > 0 m/s^2.")
    if p["Cd"] < 0 or not math.isfinite(p["Cd"]):
        raise ValueError("Cd must be finite and >= 0.")
    if p["area"] < 0 or not math.isfinite(p["area"]):
        raise ValueError("area must be finite and >= 0 m^2.")
    if p["rho"] < 0 or not math.isfinite(p["rho"]):
        raise ValueError("rho must be finite and >= 0 kg/m^3.")
    if p["tMax"] <= 0 or p["tMax"] > 600:
        raise ValueError("tMax must be in (0, 600] seconds.")
    if p["maxStep"] <= 0 or p["maxStep"] > 5.0:
        raise ValueError("maxStep must be in (0, 5.0] seconds.")
    if p["launchAngleDeg"] < -89 or p["launchAngleDeg"] > 90:
        raise ValueError("launchAngleDeg must be in [-89, 90] degrees.")
    if p["relTol"] < 1e-12 or p["relTol"] > 1e-1:
        raise ValueError("relTol must be in [1e-12, 1e-1].")
    if p["absTol"] < 1e-14 or p["absTol"] > 1e-1:
        raise ValueError("absTol must be in [1e-14, 1e-1].")
    atm_mode = str(p.get("atmosphereModel", "constant")).lower()
    if atm_mode not in ("constant", "isa"):
        raise ValueError("atmosphereModel must be 'constant' or 'isa'.")
    solver_key = str(p.get("solver", "RK45")).lower()
    if solver_key not in SOLVER_MAP:
        raise ValueError(f"Unsupported solver '{p.get('solver')}'. Choose from RK45, RK23, DOP853, Radau, ode45, ode23.")


def isa_atmosphere(altitude_m: float, sea_level_rho: float = 1.225) -> Dict[str, float]:
    """U.S. Standard Atmosphere 1976 properties matching src/isa_atmosphere.m."""
    z = max(0.0, float(altitude_m))
    h = min((R_EARTH * z) / (R_EARTH + z), 84852.0)

    idx = int(np.searchsorted(_ISA_HB, h, side="right") - 1)
    idx = max(0, min(idx, len(_ISA_HB) - 1))
    dh = h - _ISA_HB[idx]
    lapse = _ISA_LB[idx]

    if abs(lapse) < 1e-12:
        temp = float(_ISA_TB[idx])
        pres = float(_ISA_PB[idx] * math.exp(-G0 * dh / (R_AIR * temp)))
    else:
        temp = float(_ISA_TB[idx] + lapse * dh)
        pres = float(_ISA_PB[idx] * (temp / _ISA_TB[idx]) ** (-G0 / (R_AIR * lapse)))

    rho_scale = sea_level_rho / 1.225
    rho = (pres / (R_AIR * temp)) * rho_scale
    a = math.sqrt(GAMMA_AIR * R_AIR * temp)
    return {
        "rho_kg_m3": float(rho),
        "temp_K": float(temp),
        "pressure_Pa": float(pres),
        "a_mps": float(a),
    }


def point_mass_rhs(_t: float, y: np.ndarray, p: Dict[str, Any]) -> np.ndarray:
    """2D point-mass ODE right-hand side matching src/point_mass_rhs.m."""
    z = float(y[1])
    vx = float(y[2])
    vz = float(y[3])
    mass = max(float(y[4]), 1e-6)

    use_isa = str(p.get("atmosphereModel", "constant")).lower() == "isa" and p["rho"] > 0.0
    if use_isa:
        rho_local = isa_atmosphere(z, p["rho"])["rho_kg_m3"]
    else:
        rho_local = float(p["rho"])

    v_air_x = vx - float(p["windX"])
    v_air_z = vz - float(p["windZ"])
    speed_air = math.hypot(v_air_x, v_air_z)
    drag_coeff = 0.5 * rho_local * float(p["Cd"]) * float(p["area"]) * speed_air
    drag_x = drag_coeff * v_air_x
    drag_z = drag_coeff * v_air_z

    thrust_angle = math.radians(float(p["launchAngleDeg"]) + float(p["thrustAngleOffsetDeg"]))
    thrust_x = float(p["thrust"]) * math.cos(thrust_angle)
    thrust_z = float(p["thrust"]) * math.sin(thrust_angle)

    ax = (thrust_x - drag_x) / mass
    az = (thrust_z - drag_z) / mass - float(p["g"])
    return np.array([vx, vz, ax, az, 0.0], dtype=float)


def _downsample_indices(n: int, max_points: int) -> np.ndarray:
    if n <= max_points or max_points <= 2:
        return np.arange(n, dtype=int)
    idx = np.linspace(0, n - 1, max_points, dtype=int)
    idx[0] = 0
    idx[-1] = n - 1
    return np.unique(idx)


def simulate_point_mass(
    params: Optional[Dict[str, Any]] = None,
    max_points: int = 800,
) -> Dict[str, Any]:
    """Integrate the 2D point-mass trajectory and compute full telemetry + metrics."""
    p = _merge_params(params)
    _validate_params(p)

    solver_key = str(p.get("solver", "RK45")).lower()
    scipy_method, solver_label = SOLVER_MAP[solver_key]

    angle_rad = math.radians(float(p["launchAngleDeg"]))
    v0x = float(p["v0"]) * math.cos(angle_rad)
    v0z = float(p["v0"]) * math.sin(angle_rad)
    y0 = np.array([0.0, 0.0, v0x, v0z, float(p["mass0"])], dtype=float)

    def ground_event(t_val: float, state: np.ndarray) -> float:
        if t_val < 1e-6 and state[1] <= 1e-9:
            return 1.0
        return float(state[1])

    ground_event.terminal = True  # type: ignore[attr-defined]
    ground_event.direction = -1  # type: ignore[attr-defined]

    # Guard immediately downward launches from ground level
    if v0z <= 0.0 and float(p["thrust"]) * math.sin(
        math.radians(float(p["launchAngleDeg"]) + float(p["thrustAngleOffsetDeg"]))
    ) <= float(p["mass0"]) * float(p["g"]):
        t_arr = np.array([0.0])
        y_arr = y0[:, None]
        elapsed_s = 0.0
        nfev = 0
        impacted = True
    else:
        t0 = time.perf_counter()
        sol = solve_ivp(
            fun=lambda t_val, y_val: point_mass_rhs(t_val, y_val, p),
            t_span=(0.0, float(p["tMax"])),
            y0=y0,
            method=scipy_method,
            rtol=float(p["relTol"]),
            atol=float(p["absTol"]),
            max_step=float(p["maxStep"]),
            events=ground_event,
        )
        elapsed_s = time.perf_counter() - t0
        if not sol.success:
            raise RuntimeError(f"ODE solver failed: {sol.message}")
        t_arr = sol.t
        y_arr = sol.y
        nfev = int(sol.nfev)
        impacted = bool(len(sol.t_events[0]) > 0)

    x_full = y_arr[0]
    z_full = y_arr[1]
    vx_full = y_arr[2]
    vz_full = y_arr[3]
    mass_full = y_arr[4]
    speed_full = np.hypot(vx_full, vz_full)

    # Full-resolution apogee & metrics
    idx_apogee = int(np.argmax(z_full))
    max_alt = float(z_full[idx_apogee])
    apogee_x = float(x_full[idx_apogee])
    apogee_t = float(t_arr[idx_apogee])

    # Compute acceleration, density, temperature, Mach at output points
    use_isa = str(p.get("atmosphereModel", "constant")).lower() == "isa" and p["rho"] > 0.0
    idx = _downsample_indices(len(t_arr), max_points)

    t_out = t_arr[idx]
    x_out = x_full[idx]
    z_out = z_full[idx]
    vx_out = vx_full[idx]
    vz_out = vz_full[idx]
    mass_out = mass_full[idx]
    speed_out = speed_full[idx]

    ax_out = np.empty_like(t_out)
    az_out = np.empty_like(t_out)
    rho_out = np.empty_like(t_out)
    temp_out = np.empty_like(t_out)
    mach_out = np.empty_like(t_out)

    for i in range(len(t_out)):
        state_i = np.array([x_out[i], z_out[i], vx_out[i], vz_out[i], mass_out[i]])
        dy = point_mass_rhs(float(t_out[i]), state_i, p)
        ax_out[i] = dy[2]
        az_out[i] = dy[3]
        if use_isa:
            atm = isa_atmosphere(float(z_out[i]), float(p["rho"]))
            rho_out[i] = atm["rho_kg_m3"]
            temp_out[i] = atm["temp_K"]
            a_sound = atm["a_mps"]
        else:
            rho_out[i] = float(p["rho"])
            temp_out[i] = 288.15
            a_sound = 340.294
        mach_out[i] = math.hypot(vx_out[i] - float(p["windX"]), vz_out[i] - float(p["windZ"])) / a_sound

    accel_out = np.hypot(ax_out, az_out)

    ke0 = 0.5 * float(mass_full[0]) * float(speed_full[0]) ** 2
    ke_end = 0.5 * float(mass_full[-1]) * float(speed_full[-1]) ** 2
    energy_loss_pct = (100.0 * (ke0 - ke_end) / ke0) if ke0 > 0 else 0.0

    metrics = {
        "range_m": float(x_full[-1]),
        "terminal_speed_mps": float(speed_full[-1]),
        "impact_angle_deg": float(math.degrees(math.atan2(vz_full[-1], vx_full[-1]))),
        "flight_time_s": float(t_arr[-1]),
        "max_altitude_m": max_alt,
        "apogee_x_m": apogee_x,
        "apogee_time_s": apogee_t,
        "max_speed_mps": float(np.max(speed_full)),
        "max_accel_mps2": float(np.max(accel_out)) if len(accel_out) else 0.0,
        "launch_speed_mps": float(speed_full[0]),
        "kinetic_energy_initial_J": float(ke0),
        "kinetic_energy_impact_J": float(ke_end),
        "energy_loss_pct": float(energy_loss_pct),
        "impacted": impacted,
        "num_steps": int(len(t_arr)),
        "nfev": nfev,
        "elapsed_ms": float(elapsed_s * 1000.0),
        "solver": scipy_method,
        "solver_label": solver_label,
    }

    return {
        "params": p,
        "metrics": metrics,
        "series": {
            "t": t_out.tolist(),
            "x": x_out.tolist(),
            "z": z_out.tolist(),
            "vx": vx_out.tolist(),
            "vz": vz_out.tolist(),
            "speed": speed_out.tolist(),
            "ax": ax_out.tolist(),
            "az": az_out.tolist(),
            "accel": accel_out.tolist(),
            "rho": rho_out.tolist(),
            "temp_K": temp_out.tolist(),
            "mach": mach_out.tolist(),
            "mass": mass_out.tolist(),
        },
    }


def _simulate_metrics_only(p: Dict[str, Any]) -> Dict[str, float]:
    """Fast trajectory run returning only scalar impact metrics (for sweeps/MC)."""
    angle_rad = math.radians(float(p["launchAngleDeg"]))
    v0x = float(p["v0"]) * math.cos(angle_rad)
    v0z = float(p["v0"]) * math.sin(angle_rad)
    y0 = np.array([0.0, 0.0, v0x, v0z, float(p["mass0"])], dtype=float)

    def ground_event(t_val: float, state: np.ndarray) -> float:
        if t_val < 1e-6 and state[1] <= 1e-9:
            return 1.0
        return float(state[1])

    ground_event.terminal = True  # type: ignore[attr-defined]
    ground_event.direction = -1  # type: ignore[attr-defined]

    sol = solve_ivp(
        fun=lambda t_val, y_val: point_mass_rhs(t_val, y_val, p),
        t_span=(0.0, float(p["tMax"])),
        y0=y0,
        method="RK45",
        rtol=1e-6,
        atol=1e-8,
        max_step=max(float(p["maxStep"]), 0.05),
        events=ground_event,
    )
    if not sol.success or len(sol.t) == 0:
        raise RuntimeError(f"ODE solver failed during batch run: {sol.message}")

    x_end = float(sol.y[0, -1])
    vx_end = float(sol.y[2, -1])
    vz_end = float(sol.y[3, -1])
    speed_end = math.hypot(vx_end, vz_end)
    max_alt = float(np.max(sol.y[1]))
    flight_time = float(sol.t[-1])
    impact_angle = math.degrees(math.atan2(vz_end, vx_end))
    return {
        "range_m": x_end,
        "terminal_speed_mps": speed_end,
        "impact_angle_deg": impact_angle,
        "max_altitude_m": max_alt,
        "flight_time_s": flight_time,
        "impacted": bool(len(sol.t_events[0]) > 0),
    }


def run_sensitivity_sweep(
    base_params: Optional[Dict[str, Any]] = None,
    param_name: str = "launchAngleDeg",
    start: float = 20.0,
    end: float = 70.0,
    num_cases: int = 26,
    compare_params: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Sweep a single parameter and optionally compare against a second configuration."""
    valid_params = {
        "launchAngleDeg": ("Launch Angle", "deg"),
        "v0": ("Initial Velocity", "m/s"),
        "Cd": ("Drag Coefficient", "-"),
        "rho": ("Air Density", "kg/m³"),
        "windX": ("Horizontal Wind", "m/s"),
        "area": ("Reference Area", "m²"),
        "mass0": ("Initial Mass", "kg"),
    }
    if param_name not in valid_params:
        raise ValueError(f"Unsupported sweep parameter '{param_name}'.")
    if num_cases < 2 or num_cases > 100:
        raise ValueError("num_cases must be between 2 and 100.")
    if start == end:
        raise ValueError("Sweep start and end must differ.")

    base = _merge_params(base_params)
    _validate_params(base)
    values = np.linspace(float(start), float(end), int(num_cases))

    def _run_set(cfg: Dict[str, Any]) -> List[Dict[str, Any]]:
        rows: List[Dict[str, Any]] = []
        for val in values:
            p = dict(cfg)
            p[param_name] = float(val)
            _validate_params(p)
            m = _simulate_metrics_only(p)
            rows.append({
                "param_value": float(val),
                "range_m": m["range_m"],
                "terminal_speed_mps": m["terminal_speed_mps"],
                "impact_angle_deg": m["impact_angle_deg"],
                "max_altitude_m": m["max_altitude_m"],
                "flight_time_s": m["flight_time_s"],
            })
        return rows

    primary_rows = _run_set(base)
    compare_rows = None
    if compare_params is not None:
        cfg2 = _merge_params(compare_params)
        _validate_params(cfg2)
        compare_rows = _run_set(cfg2)

    ranges = [r["range_m"] for r in primary_rows]
    idx_max_r = int(np.argmax(ranges))
    idx_min_r = int(np.argmin(ranges))

    # Local normalized sensitivity (elasticity) around baseline
    sensitivities = _compute_local_sensitivities(base)

    label, unit = valid_params[param_name]
    return {
        "param_name": param_name,
        "param_label": label,
        "param_unit": unit,
        "base_params": base,
        "rows": primary_rows,
        "compare_rows": compare_rows,
        "summary": {
            "max_range_row": primary_rows[idx_max_r],
            "min_range_row": primary_rows[idx_min_r],
            "max_range_idx": idx_max_r,
            "min_range_idx": idx_min_r,
        },
        "local_sensitivities": sensitivities,
    }


def _compute_local_sensitivities(base: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Compute central finite-difference elasticity (% change in range per 1% change in param)."""
    base_m = _simulate_metrics_only(base)
    base_r = max(abs(base_m["range_m"]), 1e-9)

    specs = [
        ("v0", "Initial Velocity", 0.01, "rel"),
        ("launchAngleDeg", "Launch Angle", 0.5, "abs"),
        ("Cd", "Drag Coefficient", 0.02, "rel"),
        ("rho", "Air Density", 0.02, "rel"),
        ("area", "Reference Area", 0.02, "rel"),
        ("mass0", "Initial Mass", 0.02, "rel"),
        ("windX", "Horizontal Wind (+1 m/s)", 1.0, "abs"),
    ]
    out: List[Dict[str, Any]] = []
    for key, label, step, kind in specs:
        val = float(base[key])
        if kind == "rel":
            if abs(val) < 1e-9:
                out.append({
                    "param": key,
                    "label": label,
                    "normalized_sensitivity": 0.0,
                    "delta_range_m": 0.0,
                    "note": "Baseline is zero",
                })
                continue
            dp = val * step
            p_hi = dict(base, **{key: val + dp})
            p_lo = dict(base, **{key: max(0.0 if key != "mass0" else 1e-3, val - dp)})
            r_hi = _simulate_metrics_only(p_hi)["range_m"]
            r_lo = _simulate_metrics_only(p_lo)["range_m"]
            actual_span = float(p_hi[key]) - float(p_lo[key])
            dR_dp = (r_hi - r_lo) / actual_span
            elasticity = dR_dp * (val / base_r)
            out.append({
                "param": key,
                "label": label,
                "normalized_sensitivity": float(elasticity),
                "delta_range_m": float(dR_dp * val * 0.05),
                "note": "Range % change per +1% param (delta shown for +5%)",
            })
        else:
            p_hi = dict(base, **{key: val + step})
            p_lo = dict(base, **{key: val - step})
            if key == "launchAngleDeg":
                p_hi[key] = min(90.0, p_hi[key])
                p_lo[key] = max(-89.0, p_lo[key])
            r_hi = _simulate_metrics_only(p_hi)["range_m"]
            r_lo = _simulate_metrics_only(p_lo)["range_m"]
            actual_span = float(p_hi[key]) - float(p_lo[key])
            dR_dp = (r_hi - r_lo) / actual_span if actual_span > 0 else 0.0
            elasticity = (dR_dp / base_r) * 100.0
            out.append({
                "param": key,
                "label": label,
                "normalized_sensitivity": float(elasticity),
                "delta_range_m": float(dR_dp),
                "note": "Range % change per +1 unit (delta m per +1 unit)",
            })
    out.sort(key=lambda item: abs(item["normalized_sensitivity"]), reverse=True)
    return out


def run_monte_carlo(
    n_runs: int = 500,
    base_params: Optional[Dict[str, Any]] = None,
    std_wind_x: float = 2.0,
    std_launch_angle_deg: float = 0.5,
    rel_std_v0: float = 0.01,
    rel_std_cd: float = 0.05,
    seed: int = 7,
) -> Dict[str, Any]:
    """Run reproducible 1D downrange Monte Carlo dispersion study."""
    if n_runs < 10 or n_runs > 3000:
        raise ValueError("n_runs must be between 10 and 3000.")
    if std_wind_x < 0 or std_launch_angle_deg < 0 or rel_std_v0 < 0 or rel_std_cd < 0:
        raise ValueError("Uncertainty standard deviations must be >= 0.")

    base = _merge_params(base_params)
    _validate_params(base)

    t0 = time.perf_counter()
    rng = np.random.default_rng(int(seed))

    wind_samples = base["windX"] + float(std_wind_x) * rng.standard_normal(n_runs)
    angle_samples = np.clip(
        base["launchAngleDeg"] + float(std_launch_angle_deg) * rng.standard_normal(n_runs),
        -89.0,
        90.0,
    )
    v0_samples = np.maximum(1.0, base["v0"] * (1.0 + float(rel_std_v0) * rng.standard_normal(n_runs)))
    cd_samples = np.maximum(0.01, base["Cd"] * (1.0 + float(rel_std_cd) * rng.standard_normal(n_runs)))

    ranges = np.empty(n_runs, dtype=float)
    speeds = np.empty(n_runs, dtype=float)
    max_alts = np.empty(n_runs, dtype=float)
    flight_times = np.empty(n_runs, dtype=float)
    impact_angles = np.empty(n_runs, dtype=float)

    for k in range(n_runs):
        p = dict(base)
        p["windX"] = float(wind_samples[k])
        p["launchAngleDeg"] = float(angle_samples[k])
        p["v0"] = float(v0_samples[k])
        p["Cd"] = float(cd_samples[k])
        m = _simulate_metrics_only(p)
        ranges[k] = m["range_m"]
        speeds[k] = m["terminal_speed_mps"]
        max_alts[k] = m["max_altitude_m"]
        flight_times[k] = m["flight_time_s"]
        impact_angles[k] = m["impact_angle_deg"]

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    median_range = float(np.median(ranges))
    mad_range = float(np.median(np.abs(ranges - median_range)))

    # Correlations (Pearson r) to identify dominant 1D dispersion drivers
    def _corr(a: np.ndarray, b: np.ndarray) -> float:
        if np.std(a) < 1e-12 or np.std(b) < 1e-12:
            return 0.0
        return float(np.corrcoef(a, b)[0, 1])

    # Cap scatter arrays at 1000 points for crisp rendering
    scatter_idx = _downsample_indices(n_runs, 1000)

    return {
        "nRuns": int(n_runs),
        "seed": int(seed),
        "base_params": base,
        "perturbations": {
            "stdWindX": float(std_wind_x),
            "stdLaunchAngleDeg": float(std_launch_angle_deg),
            "relStdV0": float(rel_std_v0),
            "relStdCd": float(rel_std_cd),
        },
        "stats": {
            "rangeMean": float(np.mean(ranges)),
            "rangeStd": float(np.std(ranges, ddof=1)),
            "rangeMedian": median_range,
            # Explicitly a 1D robust spread metric — NOT a 2D Circular Error Probable (CEP).
            "rangeMAD_m": mad_range,
            "rangeMin": float(np.min(ranges)),
            "rangeMax": float(np.max(ranges)),
            "rangeP05": float(np.percentile(ranges, 5)),
            "rangeP95": float(np.percentile(ranges, 95)),
            "terminalSpeedMean": float(np.mean(speeds)),
            "terminalSpeedStd": float(np.std(speeds, ddof=1)),
            "maxAltitudeMean": float(np.mean(max_alts)),
            "flightTimeMean": float(np.mean(flight_times)),
            "elapsed_ms": float(elapsed_ms),
            "dimensionNote": (
                "1D downrange dispersion only (crossrange is not modeled). "
                "rangeMAD_m is Median Absolute Deviation, NOT Circular Error Probable (CEP)."
            ),
        },
        "correlations": {
            "windX": _corr(wind_samples, ranges),
            "launchAngleDeg": _corr(angle_samples, ranges),
            "v0": _corr(v0_samples, ranges),
            "Cd": _corr(cd_samples, ranges),
        },
        "ranges": ranges.tolist(),
        "terminalSpeeds": speeds.tolist(),
        "samples": {
            "range": ranges[scatter_idx].tolist(),
            "windX": wind_samples[scatter_idx].tolist(),
            "launchAngleDeg": angle_samples[scatter_idx].tolist(),
            "v0": v0_samples[scatter_idx].tolist(),
            "Cd": cd_samples[scatter_idx].tolist(),
            "flightTime": flight_times[scatter_idx].tolist(),
            "maxAltitude": max_alts[scatter_idx].tolist(),
            "impactAngle": impact_angles[scatter_idx].tolist(),
        },
    }


def run_control_analysis(
    wn: float = 4.0,
    zeta: float = 0.7,
    w_min: float = 0.1,
    w_max: float = 100.0,
    n_freq: int = 400,
) -> Dict[str, Any]:
    """Illustrative second-order system response matching src/run_control_analysis.m."""
    if wn <= 0 or wn > 1000 or not math.isfinite(wn):
        raise ValueError("Natural frequency wn must be in (0, 1000] rad/s.")
    if zeta < 0 or zeta > 10 or not math.isfinite(zeta):
        raise ValueError("Damping ratio zeta must be in [0, 10].")
    if w_min <= 0 or w_max <= w_min:
        raise ValueError("Invalid frequency bounds: require 0 < w_min < w_max.")

    w = np.logspace(math.log10(w_min), math.log10(w_max), int(n_freq))
    s = 1j * w
    H = (wn ** 2) / (s ** 2 + 2.0 * zeta * wn * s + wn ** 2)
    mag_db = 20.0 * np.log10(np.maximum(np.abs(H), 1e-12))
    phase_deg = np.unwrap(np.angle(H)) * (180.0 / math.pi)

    # Time-domain responses
    t_end = max(3.5, min(40.0, 10.0 / max(zeta * wn, 0.25)))
    t = np.linspace(0.0, t_end, 600)

    if zeta < 1.0 - 1e-9:
        sqrt_term = math.sqrt(1.0 - zeta ** 2)
        wd = wn * sqrt_term
        phi = math.atan2(sqrt_term, zeta)
        y_step = 1.0 - (np.exp(-zeta * wn * t) / sqrt_term) * np.sin(wd * t + phi)
        y_imp = (wn / sqrt_term) * np.exp(-zeta * wn * t) * np.sin(wd * t)
        poles = [
            {"re": float(-zeta * wn), "im": float(wd)},
            {"re": float(-zeta * wn), "im": float(-wd)},
        ]
        if zeta > 0:
            overshoot_pct = float(100.0 * math.exp(-math.pi * zeta / sqrt_term))
            peak_time_s: Optional[float] = float(math.pi / wd)
            regime = "Underdamped"
        else:
            overshoot_pct = 100.0
            peak_time_s = float(math.pi / wn)
            regime = "Undamped"
    elif abs(zeta - 1.0) <= 1e-9:
        y_step = 1.0 - (1.0 + wn * t) * np.exp(-wn * t)
        y_imp = (wn ** 2) * t * np.exp(-wn * t)
        poles = [
            {"re": float(-wn), "im": 0.0},
            {"re": float(-wn), "im": 0.0},
        ]
        overshoot_pct = 0.0
        peak_time_s = None
        regime = "Critically damped"
    else:
        r = math.sqrt(zeta ** 2 - 1.0)
        p1 = -wn * (zeta - r)
        p2 = -wn * (zeta + r)
        y_step = 1.0 + (p2 * np.exp(p1 * t) - p1 * np.exp(p2 * t)) / (p1 - p2)
        y_imp = ((wn ** 2) / (p1 - p2)) * (np.exp(p1 * t) - np.exp(p2 * t))
        poles = [
            {"re": float(p1), "im": 0.0},
            {"re": float(p2), "im": 0.0},
        ]
        overshoot_pct = 0.0
        peak_time_s = None
        regime = "Overdamped"

    idx10 = np.where(y_step >= 0.1)[0]
    idx90 = np.where(y_step >= 0.9)[0]
    rise_time_s: Optional[float] = (
        float(t[idx90[0]] - t[idx10[0]]) if len(idx10) and len(idx90) else None
    )

    idx_out = np.where(np.abs(y_step - 1.0) > 0.02)[0]
    if len(idx_out) == 0:
        settling_time_s: Optional[float] = 0.0
    elif idx_out[-1] >= len(t) - 1:
        settling_time_s = None
    else:
        settling_time_s = float(t[idx_out[-1] + 1])

    bandwidth = float(wn * math.sqrt(1.0 - 2.0 * zeta ** 2 + math.sqrt(4.0 * zeta ** 4 - 4.0 * zeta ** 2 + 2.0)))
    resonant_peak_db: Optional[float] = None
    resonant_freq: Optional[float] = None
    if zeta < 1.0 / math.sqrt(2.0):
        resonant_freq = float(wn * math.sqrt(1.0 - 2.0 * zeta ** 2))
        mr = 1.0 / (2.0 * zeta * math.sqrt(1.0 - zeta ** 2)) if zeta > 0 else float("inf")
        resonant_peak_db = float(20.0 * math.log10(mr)) if math.isfinite(mr) else None

    return {
        "wn": float(wn),
        "zeta": float(zeta),
        "regime": regime,
        "poles": poles,
        "zeros": [],
        "metrics": {
            "overshoot_pct": overshoot_pct,
            "rise_time_s": rise_time_s,
            "settling_time_s": settling_time_s,
            "peak_time_s": peak_time_s,
            "bandwidth_rad_s": bandwidth,
            "resonant_peak_db": resonant_peak_db,
            "resonant_freq_rad_s": resonant_freq,
            "dc_gain": 1.0,
        },
        "bode": {
            "frequency_rad_s": w.tolist(),
            "magnitude_db": mag_db.tolist(),
            "phase_deg": phase_deg.tolist(),
        },
        "time": {
            "t_s": t.tolist(),
            "step": y_step.tolist(),
            "impulse": y_imp.tolist(),
        },
        "disclaimer": (
            "Illustrative unity-DC-gain second-order system H(s) = wn^2 / (s^2 + 2*zeta*wn*s + wn^2). "
            "Not a validated flight-control autopilot."
        ),
    }


def pn_guidance_demo(
    N: float = 3.0,
    mode: str = "corrected",
    vm: float = 180.0,
    vt: float = 35.0,
    target_heading_deg: float = 170.0,
    missile_heading_deg: float = 15.0,
    target_x0: float = 2200.0,
    target_y0: float = 900.0,
) -> Dict[str, Any]:
    """Planar proportional navigation example matching src/pn_guidance_demo.m."""
    mode_norm = str(mode).lower()
    if mode_norm not in ("corrected", "legacy"):
        raise ValueError("PN mode must be 'corrected' or 'legacy'.")
    if N <= 0 or N > 10:
        raise ValueError("Navigation constant N must be in (0, 10].")
    if vm <= 0 or vt < 0:
        raise ValueError("Speeds must satisfy vm > 0 and vt >= 0.")

    target_heading = math.radians(target_heading_deg)
    vtx = vt * math.cos(target_heading)
    vty = vt * math.sin(target_heading)
    y0 = np.array([0.0, 0.0, math.radians(missile_heading_deg), target_x0, target_y0], dtype=float)
    max_accel = 25.0 * G0

    def rhs(_t: float, s: np.ndarray) -> np.ndarray:
        mx, my, psi, tx, ty = s
        rx = tx - mx
        ry = ty - my
        r2 = max(rx * rx + ry * ry, 1e-9)
        vx_m = vm * math.cos(psi)
        vy_m = vm * math.sin(psi)
        if mode_norm == "legacy":
            lam_dot = (rx * vty - ry * vtx) / r2
        else:
            lam_dot = (rx * (vty - vy_m) - ry * (vtx - vx_m)) / r2
        vc = -(rx * (vtx - vx_m) + ry * (vty - vy_m)) / math.sqrt(r2)
        a_cmd = max(-max_accel, min(max_accel, N * max(vc, 0.0) * lam_dot))
        dpsi = a_cmd / vm
        return np.array([vx_m, vy_m, dpsi, vtx, vty], dtype=float)

    def close_event(_t: float, s: np.ndarray) -> float:
        return math.hypot(s[3] - s[0], s[4] - s[1]) - 5.0

    close_event.terminal = True  # type: ignore[attr-defined]
    close_event.direction = -1  # type: ignore[attr-defined]

    sol = solve_ivp(
        fun=rhs,
        t_span=(0.0, 30.0),
        y0=y0,
        method="RK45",
        rtol=1e-8,
        atol=1e-9,
        max_step=0.05,
        events=close_event,
    )
    if not sol.success:
        raise RuntimeError(f"PN solver failed: {sol.message}")

    t_full = sol.t
    idx = _downsample_indices(len(t_full), 500)
    t_out = t_full[idx]
    y_out = sol.y[:, idx]

    mx = y_out[0]
    my = y_out[1]
    psi = y_out[2]
    tx = y_out[3]
    ty = y_out[4]

    rx = tx - mx
    ry = ty - my
    r = np.hypot(rx, ry)
    r2 = np.maximum(rx * rx + ry * ry, 1e-9)
    vx_m = vm * np.cos(psi)
    vy_m = vm * np.sin(psi)

    if mode_norm == "legacy":
        lam_dot = (rx * vty - ry * vtx) / r2
    else:
        lam_dot = (rx * (vty - vy_m) - ry * (vtx - vx_m)) / r2

    vc = -(rx * (vtx - vx_m) + ry * (vty - vy_m)) / np.maximum(r, 1e-6)
    a_cmd = np.clip(N * np.maximum(vc, 0.0) * lam_dot, -max_accel, max_accel)

    miss_distance = float(math.hypot(sol.y[3, -1] - sol.y[0, -1], sol.y[4, -1] - sol.y[1, -1]))

    return {
        "N": float(N),
        "mode": mode_norm,
        "miss_distance_m": miss_distance,
        "intercepted": bool(miss_distance <= 5.5),
        "flight_time_s": float(t_full[-1]),
        "max_accel_g": float(np.max(np.abs(a_cmd)) / G0),
        "series": {
            "t": t_out.tolist(),
            "mx": mx.tolist(),
            "my": my.tolist(),
            "tx": tx.tolist(),
            "ty": ty.tolist(),
            "separation_m": r.tolist(),
            "los_rate_rad_s": lam_dot.tolist(),
            "closing_velocity_mps": vc.tolist(),
            "a_cmd_g": (a_cmd / G0).tolist(),
        },
    }


def compare_solvers(base_params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Compare numerical ODE solvers and tolerances against a tight DOP853 reference."""
    base = _merge_params(base_params)
    _validate_params(base)

    ref_params = dict(base, solver="DOP853", relTol=1e-11, absTol=1e-13, maxStep=min(base["maxStep"], 0.01))
    ref_sim = simulate_point_mass(ref_params, max_points=400)
    ref_m = ref_sim["metrics"]

    configs: List[Tuple[str, float, float, str]] = [
        ("RK45", 1e-7, 1e-9, "RK45 (ode45 equiv., tight)"),
        ("RK45", 1e-4, 1e-6, "RK45 (ode45 equiv., loose)"),
        ("RK23", 1e-5, 1e-7, "RK23 (ode23 equiv., medium)"),
        ("RK23", 1e-3, 1e-5, "RK23 (ode23 equiv., loose)"),
        ("DOP853", 1e-7, 1e-9, "DOP853 (8th-order RK)"),
        ("Radau", 1e-7, 1e-9, "Radau (Implicit RK)"),
    ]

    rows = []
    for solver, rtol, atol, label in configs:
        p = dict(base, solver=solver, relTol=rtol, absTol=atol)
        s = simulate_point_mass(p, max_points=200)
        m = s["metrics"]
        rows.append({
            "solver": solver,
            "label": label,
            "relTol": rtol,
            "absTol": atol,
            "range_m": m["range_m"],
            "range_err_m": abs(m["range_m"] - ref_m["range_m"]),
            "flight_time_s": m["flight_time_s"],
            "time_err_s": abs(m["flight_time_s"] - ref_m["flight_time_s"]),
            "max_altitude_m": m["max_altitude_m"],
            "elapsed_ms": m["elapsed_ms"],
            "num_steps": m["num_steps"],
            "nfev": m["nfev"],
        })

    return {
        "base_params": base,
        "reference": {
            "solver": "DOP853",
            "relTol": 1e-11,
            "absTol": 1e-13,
            "range_m": ref_m["range_m"],
            "flight_time_s": ref_m["flight_time_s"],
            "max_altitude_m": ref_m["max_altitude_m"],
            "terminal_speed_mps": ref_m["terminal_speed_mps"],
        },
        "rows": rows,
        "note": (
            "Computed using SciPy solve_ivp because MATLAB is not installed in this environment. "
            "MATLAB src/compare_solvers.m implements the corresponding ode45/ode23/ode113 comparison."
        ),
    }


def compare_models(
    params_a: Dict[str, Any],
    params_b: Dict[str, Any],
    label_a: str = "Configuration A",
    label_b: str = "Configuration B",
) -> Dict[str, Any]:
    """Run two simulation configurations side by side and return deltas."""
    sim_a = simulate_point_mass(params_a, max_points=500)
    sim_b = simulate_point_mass(params_b, max_points=500)
    ma = sim_a["metrics"]
    mb = sim_b["metrics"]

    def _delta(key: str) -> Dict[str, float]:
        va = float(ma[key])
        vb = float(mb[key])
        diff = vb - va
        pct = (100.0 * diff / abs(va)) if abs(va) > 1e-9 else 0.0
        return {"a": va, "b": vb, "diff": diff, "pct": pct}

    return {
        "label_a": label_a,
        "label_b": label_b,
        "sim_a": sim_a,
        "sim_b": sim_b,
        "deltas": {
            "range_m": _delta("range_m"),
            "max_altitude_m": _delta("max_altitude_m"),
            "flight_time_s": _delta("flight_time_s"),
            "terminal_speed_mps": _delta("terminal_speed_mps"),
            "impact_angle_deg": _delta("impact_angle_deg"),
            "energy_loss_pct": _delta("energy_loss_pct"),
            "elapsed_ms": _delta("elapsed_ms"),
        },
    }


def atmosphere_profile(max_altitude_m: float = 20000.0, n_points: int = 100) -> Dict[str, Any]:
    """Return ISA 1976 atmospheric profile vs sea-level constant reference."""
    alts = np.linspace(0.0, float(max_altitude_m), int(n_points))
    rho = []
    temp_k = []
    pressure_kpa = []
    a_mps = []
    for z in alts:
        atm = isa_atmosphere(float(z))
        rho.append(atm["rho_kg_m3"])
        temp_k.append(atm["temp_K"])
        pressure_kpa.append(atm["pressure_Pa"] / 1000.0)
        a_mps.append(atm["a_mps"])
    return {
        "altitude_m": alts.tolist(),
        "rho_kg_m3": rho,
        "temp_K": temp_k,
        "pressure_kPa": pressure_kpa,
        "a_mps": a_mps,
        "constant_rho_kg_m3": 1.225,
    }
