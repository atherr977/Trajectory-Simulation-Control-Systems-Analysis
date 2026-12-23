"""
FastAPI backend serving the Trajectory Simulation & Dispersion Analysis platform.
"""

from __future__ import annotations

import asyncio
import csv
import io
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Header, HTTPException, Request, status as http_status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from . import physics, supporters
from .engine_adapter import detect_engine

app = FastAPI(
    title="Trajectory Simulation & Dispersion Analysis API",
    version="1.0.0",
    description=(
        "Interactive scientific simulation API mirroring the MATLAB repository "
        "src/*.m modules using real SciPy numerical ODE integration."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session telemetry & simulation log
_ENGINE_INFO = detect_engine()
_SESSION_STATE: Dict[str, Any] = {
    "status": "Idle",
    "total_simulations": 0,
    "active_jobs": 0,
    "last_params": physics.default_params(),
    "last_metrics": None,
    "history": [],  # newest first, capped at 25
}


def _record_run(module: str, summary: str, params: Dict[str, Any], metrics: Optional[Dict[str, Any]] = None) -> None:
    _SESSION_STATE["total_simulations"] += 1
    _SESSION_STATE["last_params"] = params
    if metrics is not None:
        _SESSION_STATE["last_metrics"] = metrics
    entry = {
        "id": _SESSION_STATE["total_simulations"],
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "module": module,
        "summary": summary,
        "params": params,
        "metrics": metrics,
        "status": "Completed",
    }
    _SESSION_STATE["history"].insert(0, entry)
    _SESSION_STATE["history"] = _SESSION_STATE["history"][:25]


async def _run_job(fn, *args, **kwargs):
    _SESSION_STATE["active_jobs"] += 1
    _SESSION_STATE["status"] = "Running"
    try:
        result = await asyncio.to_thread(fn, *args, **kwargs)
        _SESSION_STATE["active_jobs"] = max(0, _SESSION_STATE["active_jobs"] - 1)
        _SESSION_STATE["status"] = "Running" if _SESSION_STATE["active_jobs"] > 0 else "Completed"
        return result
    except ValueError as exc:
        _SESSION_STATE["active_jobs"] = max(0, _SESSION_STATE["active_jobs"] - 1)
        _SESSION_STATE["status"] = "Failed"
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        _SESSION_STATE["active_jobs"] = max(0, _SESSION_STATE["active_jobs"] - 1)
        _SESSION_STATE["status"] = "Failed"
        raise HTTPException(status_code=500, detail=f"Simulation failed: {exc}") from exc


# --- Request models ---

class TrajectoryParams(BaseModel):
    g: float = 9.80665
    rho: float = 1.225
    Cd: float = 0.35
    area: float = 0.012
    mass0: float = 2.0
    v0: float = 120.0
    launchAngleDeg: float = 42.0
    windX: float = 0.0
    windZ: float = 0.0
    thrust: float = 0.0
    thrustAngleOffsetDeg: float = 0.0
    tMax: float = 60.0
    maxStep: float = 0.02
    atmosphereModel: str = "constant"
    solver: str = "RK45"
    relTol: float = 1e-7
    absTol: float = 1e-9


class SweepRequest(BaseModel):
    base_params: TrajectoryParams = Field(default_factory=TrajectoryParams)
    param_name: str = "launchAngleDeg"
    start: float = 20.0
    end: float = 70.0
    num_cases: int = 26
    compare_params: Optional[TrajectoryParams] = None


class MonteCarloRequest(BaseModel):
    n_runs: int = 500
    base_params: TrajectoryParams = Field(default_factory=TrajectoryParams)
    std_wind_x: float = 2.0
    std_launch_angle_deg: float = 0.5
    rel_std_v0: float = 0.01
    rel_std_cd: float = 0.05
    seed: int = 7


class ControlRequest(BaseModel):
    wn: float = 4.0
    zeta: float = 0.7
    w_min: float = 0.1
    w_max: float = 100.0
    n_freq: int = 400


class PNRequest(BaseModel):
    N: float = 3.0
    mode: str = "corrected"
    vm: float = 180.0
    vt: float = 35.0
    target_heading_deg: float = 170.0
    missile_heading_deg: float = 15.0
    target_x0: float = 2200.0
    target_y0: float = 900.0


class PNCompareRequest(BaseModel):
    ns: List[float] = Field(default_factory=lambda: [2.0, 3.0, 4.0, 5.0])
    vm: float = 180.0
    vt: float = 35.0
    target_heading_deg: float = 170.0
    missile_heading_deg: float = 15.0
    target_x0: float = 2200.0
    target_y0: float = 900.0


class CompareRequest(BaseModel):
    params_a: TrajectoryParams
    params_b: TrajectoryParams
    label_a: str = "Configuration A"
    label_b: str = "Configuration B"


# --- Endpoints ---

@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {"ok": True, "engine": _ENGINE_INFO}


@app.get("/api/status")
def status() -> Dict[str, Any]:
    return {
        "engine": _ENGINE_INFO,
        "status": _SESSION_STATE["status"],
        "total_simulations": _SESSION_STATE["total_simulations"],
        "last_params": _SESSION_STATE["last_params"],
        "last_metrics": _SESSION_STATE["last_metrics"],
        "history": _SESSION_STATE["history"],
    }


@app.get("/api/defaults")
def defaults() -> Dict[str, Any]:
    return {"params": physics.default_params(), "engine": _ENGINE_INFO}


@app.post("/api/simulate")
async def simulate(req: TrajectoryParams) -> Dict[str, Any]:
    params = req.model_dump()
    result = await _run_job(physics.simulate_point_mass, params, 800)
    m = result["metrics"]
    _record_run(
        "Trajectory Simulator",
        f"v0={params['v0']:.1f} m/s, θ={params['launchAngleDeg']:.1f}°, atm={params['atmosphereModel']} → R={m['range_m']:.1f} m",
        params,
        m,
    )
    return {"engine": _ENGINE_INFO, **result}


@app.post("/api/simulate/csv", response_class=PlainTextResponse)
async def simulate_csv(req: TrajectoryParams) -> PlainTextResponse:
    result = await _run_job(physics.simulate_point_mass, req.model_dump(), 1000)
    s = result["series"]
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["t_s", "x_m", "z_m", "vx_mps", "vz_mps", "speed_mps", "ax_mps2", "az_mps2", "accel_mps2", "rho_kg_m3", "mach"])
    for i in range(len(s["t"])):
        writer.writerow([
            f"{s['t'][i]:.6f}", f"{s['x'][i]:.6f}", f"{s['z'][i]:.6f}",
            f"{s['vx'][i]:.6f}", f"{s['vz'][i]:.6f}", f"{s['speed'][i]:.6f}",
            f"{s['ax'][i]:.6f}", f"{s['az'][i]:.6f}", f"{s['accel'][i]:.6f}",
            f"{s['rho'][i]:.6f}", f"{s['mach'][i]:.6f}",
        ])
    return PlainTextResponse(
        content=buf.getvalue(),
        headers={"Content-Disposition": "attachment; filename=trajectory_simulation.csv"},
    )


@app.post("/api/sweep")
async def sweep(req: SweepRequest) -> Dict[str, Any]:
    base = req.base_params.model_dump()
    comp = req.compare_params.model_dump() if req.compare_params else None
    result = await _run_job(
        physics.run_sensitivity_sweep,
        base,
        req.param_name,
        req.start,
        req.end,
        req.num_cases,
        comp,
    )
    max_r = result["summary"]["max_range_row"]["range_m"]
    _record_run(
        "Parameter Analysis",
        f"Sweep {req.param_name} [{req.start:g}..{req.end:g}] ({req.num_cases} cases) → max R={max_r:.1f} m",
        base,
        None,
    )
    return {"engine": _ENGINE_INFO, **result}


@app.post("/api/monte-carlo")
async def monte_carlo(req: MonteCarloRequest) -> Dict[str, Any]:
    base = req.base_params.model_dump()
    result = await _run_job(
        physics.run_monte_carlo,
        req.n_runs,
        base,
        req.std_wind_x,
        req.std_launch_angle_deg,
        req.rel_std_v0,
        req.rel_std_cd,
        req.seed,
    )
    st = result["stats"]
    _record_run(
        "Monte Carlo Analysis",
        f"n={req.n_runs}, seed={req.seed} → mean={st['rangeMean']:.1f} m, SD={st['rangeStd']:.1f} m, MAD={st['rangeMAD_m']:.1f} m",
        base,
        None,
    )
    return {"engine": _ENGINE_INFO, **result}


@app.post("/api/control")
async def control(req: ControlRequest) -> Dict[str, Any]:
    result = await _run_job(
        physics.run_control_analysis,
        req.wn,
        req.zeta,
        req.w_min,
        req.w_max,
        req.n_freq,
    )
    _record_run(
        "Control Systems",
        f"2nd-order ωn={req.wn:.2f} rad/s, ζ={req.zeta:.2f} ({result['regime']})",
        req.model_dump(),
        None,
    )
    return {"engine": _ENGINE_INFO, **result}


@app.post("/api/pn")
async def pn_single(req: PNRequest) -> Dict[str, Any]:
    result = await _run_job(
        physics.pn_guidance_demo,
        req.N,
        req.mode,
        req.vm,
        req.vt,
        req.target_heading_deg,
        req.missile_heading_deg,
        req.target_x0,
        req.target_y0,
    )
    _record_run(
        "PN Demonstration",
        f"N={req.N:g} ({req.mode}) → sep={result['miss_distance_m']:.2f} m",
        req.model_dump(),
        None,
    )
    return {"engine": _ENGINE_INFO, **result}


@app.post("/api/pn/compare")
async def pn_compare(req: PNCompareRequest) -> Dict[str, Any]:
    def _run_all():
        corrected = []
        legacy = []
        for n_val in req.ns:
            corrected.append(
                physics.pn_guidance_demo(
                    n_val, "corrected", req.vm, req.vt,
                    req.target_heading_deg, req.missile_heading_deg,
                    req.target_x0, req.target_y0,
                )
            )
            legacy.append(
                physics.pn_guidance_demo(
                    n_val, "legacy", req.vm, req.vt,
                    req.target_heading_deg, req.missile_heading_deg,
                    req.target_x0, req.target_y0,
                )
            )
        return {"ns": req.ns, "corrected": corrected, "legacy": legacy}

    result = await _run_job(_run_all)
    return {"engine": _ENGINE_INFO, **result}


@app.post("/api/compare")
async def compare_models(req: CompareRequest) -> Dict[str, Any]:
    result = await _run_job(
        physics.compare_models,
        req.params_a.model_dump(),
        req.params_b.model_dump(),
        req.label_a,
        req.label_b,
    )
    dr = result["deltas"]["range_m"]["diff"]
    _record_run(
        "Model Comparison",
        f"{req.label_a} vs {req.label_b} → ΔR={dr:+.1f} m",
        req.params_a.model_dump(),
        None,
    )
    return {"engine": _ENGINE_INFO, **result}


@app.post("/api/solvers/compare")
async def compare_solvers(req: TrajectoryParams) -> Dict[str, Any]:
    params = req.model_dump()
    result = await _run_job(physics.compare_solvers, params)
    _record_run(
        "Model Comparison",
        f"Solver benchmark ({len(result['rows'])} configs) vs DOP853 ref",
        params,
        None,
    )
    return {"engine": _ENGINE_INFO, **result}


@app.get("/api/atmosphere")
def atmosphere(max_altitude_m: float = 20000.0) -> Dict[str, Any]:
    if max_altitude_m <= 0 or max_altitude_m > 84000:
        raise HTTPException(status_code=400, detail="max_altitude_m must be in (0, 84000].")
    return physics.atmosphere_profile(max_altitude_m)


# --- Private UPI Supporters endpoints (no public listing endpoint) ---

class SupporterCreateRequest(BaseModel):
    name: str
    amount: float
    utr: Optional[str] = None
    note: Optional[str] = None


def _require_admin(x_admin_key: Optional[str]) -> None:
    ok, code, detail = supporters.verify_admin_key(x_admin_key)
    if not ok:
        raise HTTPException(status_code=code, detail=detail)


@app.post("/api/supporters", status_code=http_status.HTTP_201_CREATED)
def submit_supporter(req: SupporterCreateRequest, request: Request) -> Dict[str, Any]:
    client_ip = request.client.host if request.client else "unknown"
    if not supporters.check_rate_limit(client_ip):
        raise HTTPException(
            status_code=429,
            detail="Too many submissions from this connection. Please wait a few minutes and try again.",
        )
    try:
        record = supporters.create_supporter(
            name=req.name,
            amount=req.amount,
            utr=req.utr,
            note=req.note,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        "message": "Thank you! Your submission has been saved as pending and will be verified manually against UPI records.",
        "id": record["id"],
        "status": record["status"],
        "createdAt": record["createdAt"],
    }


@app.get("/api/admin/supporters")
def admin_list_supporters(x_admin_key: Optional[str] = Header(default=None, alias="X-Admin-Key")) -> Dict[str, Any]:
    _require_admin(x_admin_key)
    records = supporters.list_supporters()
    return {
        "supporters": records,
        "summary": supporters.summarize_supporters(records),
    }


@app.post("/api/admin/supporters/{supporter_id}/verify")
def admin_verify_supporter(
    supporter_id: str,
    x_admin_key: Optional[str] = Header(default=None, alias="X-Admin-Key"),
) -> Dict[str, Any]:
    _require_admin(x_admin_key)
    updated = supporters.update_status(supporter_id, "verified")
    if updated is None:
        raise HTTPException(status_code=404, detail="Supporter submission not found.")
    return {"supporter": updated}


@app.post("/api/admin/supporters/{supporter_id}/reject")
def admin_reject_supporter(
    supporter_id: str,
    x_admin_key: Optional[str] = Header(default=None, alias="X-Admin-Key"),
) -> Dict[str, Any]:
    _require_admin(x_admin_key)
    updated = supporters.update_status(supporter_id, "rejected")
    if updated is None:
        raise HTTPException(status_code=404, detail="Supporter submission not found.")
    return {"supporter": updated}


@app.delete("/api/admin/supporters/{supporter_id}")
def admin_delete_supporter(
    supporter_id: str,
    x_admin_key: Optional[str] = Header(default=None, alias="X-Admin-Key"),
) -> Dict[str, Any]:
    _require_admin(x_admin_key)
    deleted = supporters.delete_supporter(supporter_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Supporter submission not found.")
    return {"deleted": True, "id": supporter_id}
