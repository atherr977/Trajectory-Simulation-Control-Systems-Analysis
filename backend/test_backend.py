"""Verification tests for the Python/SciPy numerical backend and FastAPI endpoints."""

from __future__ import annotations

import math
import unittest

from fastapi.testclient import TestClient

from backend import physics
from backend.main import app


class PhysicsVerificationTests(unittest.TestCase):
    def test_vacuum_range_apogee_time_and_symmetry(self) -> None:
        p = physics.default_params()
        p.update({"Cd": 0.0, "rho": 0.0, "windX": 0.0, "windZ": 0.0, "thrust": 0.0, "launchAngleDeg": 45.0, "v0": 80.0, "tMax": 30.0})
        sim = physics.simulate_point_mass(p)
        m = sim["metrics"]
        expected_range = p["v0"] ** 2 * math.sin(math.radians(2 * p["launchAngleDeg"])) / p["g"]
        expected_alt = (p["v0"] * math.sin(math.radians(p["launchAngleDeg"]))) ** 2 / (2 * p["g"])
        expected_time = 2 * p["v0"] * math.sin(math.radians(p["launchAngleDeg"])) / p["g"]

        self.assertTrue(m["impacted"])
        self.assertAlmostEqual(m["range_m"], expected_range, delta=expected_range * 1e-4)
        self.assertAlmostEqual(m["max_altitude_m"], expected_alt, delta=expected_alt * 1e-4)
        self.assertAlmostEqual(m["flight_time_s"], expected_time, delta=expected_time * 1e-4)
        self.assertAlmostEqual(m["terminal_speed_mps"], p["v0"], delta=p["v0"] * 1e-4)
        self.assertAlmostEqual(m["impact_angle_deg"], -p["launchAngleDeg"], delta=0.05)

    def test_vertical_launch_edge_case(self) -> None:
        p = physics.default_params()
        p.update({"Cd": 0.0, "rho": 0.0, "launchAngleDeg": 90.0, "v0": 50.0, "tMax": 20.0})
        m = physics.simulate_point_mass(p)["metrics"]
        self.assertTrue(m["impacted"])
        self.assertAlmostEqual(m["range_m"], 0.0, delta=1e-5)
        self.assertAlmostEqual(m["flight_time_s"], 2 * 50.0 / p["g"], delta=1e-3)

    def test_drag_and_wind_physics(self) -> None:
        base = physics.default_params()
        vac = dict(base, Cd=0.0)
        m_vac = physics.simulate_point_mass(vac)["metrics"]
        m_drag = physics.simulate_point_mass(base)["metrics"]
        self.assertLess(m_drag["range_m"], m_vac["range_m"])
        self.assertLess(m_drag["max_altitude_m"], m_vac["max_altitude_m"])
        self.assertGreater(m_drag["energy_loss_pct"], 10.0)

        head = physics.simulate_point_mass(dict(base, windX=-10.0))["metrics"]
        tail = physics.simulate_point_mass(dict(base, windX=10.0))["metrics"]
        self.assertGreater(tail["range_m"], m_drag["range_m"])
        self.assertGreater(m_drag["range_m"], head["range_m"])

    def test_isa_atmosphere_standard_values(self) -> None:
        a0 = physics.isa_atmosphere(0.0)
        # Tropopause base is at geopotential h = 11000 m (geometric z = 11019.06 m)
        z_trop = 11000.0 * physics.R_EARTH / (physics.R_EARTH - 11000.0)
        a11 = physics.isa_atmosphere(z_trop)
        self.assertAlmostEqual(a0["rho_kg_m3"], 1.225, delta=1e-3)
        self.assertAlmostEqual(a0["temp_K"], 288.15, delta=0.05)
        self.assertAlmostEqual(a11["temp_K"], 216.65, delta=1e-2)
        self.assertLess(a11["rho_kg_m3"], a0["rho_kg_m3"])

        p_const = dict(physics.default_params(), v0=250.0, tMax=90.0, atmosphereModel="constant")
        p_isa = dict(p_const, atmosphereModel="isa")
        m_const = physics.simulate_point_mass(p_const)["metrics"]
        m_isa = physics.simulate_point_mass(p_isa)["metrics"]
        self.assertGreater(m_isa["range_m"], m_const["range_m"])

    def test_solver_convergence(self) -> None:
        res = physics.compare_solvers()
        self.assertGreaterEqual(len(res["rows"]), 5)
        tight_rk45 = [r for r in res["rows"] if r["solver"] == "RK45" and r["relTol"] == 1e-7][0]
        self.assertLess(tight_rk45["range_err_m"], 0.01)

    def test_monte_carlo_reproducible_and_no_cep(self) -> None:
        r1 = physics.run_monte_carlo(n_runs=30, seed=42)
        r2 = physics.run_monte_carlo(n_runs=30, seed=42)
        self.assertEqual(r1["ranges"], r2["ranges"])
        self.assertEqual(r1["nRuns"], 30)
        self.assertGreaterEqual(r1["stats"]["rangeMAD_m"], 0.0)
        self.assertNotIn("cepApprox", r1)
        self.assertNotIn("cepApprox", r1["stats"])

    def test_control_system_closed_form_metrics(self) -> None:
        res = physics.run_control_analysis(wn=4.0, zeta=0.7)
        expected_os = 100.0 * math.exp(-math.pi * 0.7 / math.sqrt(1.0 - 0.7 ** 2))
        self.assertAlmostEqual(res["metrics"]["overshoot_pct"], expected_os, places=5)
        self.assertEqual(res["regime"], "Underdamped")
        self.assertAlmostEqual(res["time"]["step"][-1], 1.0, delta=0.02)

        crit = physics.run_control_analysis(wn=5.0, zeta=1.0)
        self.assertEqual(crit["regime"], "Critically damped")
        self.assertEqual(crit["metrics"]["overshoot_pct"], 0.0)

    def test_pn_corrected_vs_legacy(self) -> None:
        corr = physics.pn_guidance_demo(N=4.0, mode="corrected")
        leg = physics.pn_guidance_demo(N=4.0, mode="legacy")
        self.assertTrue(corr["intercepted"])
        self.assertLess(corr["miss_distance_m"], 5.5)
        self.assertGreater(leg["miss_distance_m"], corr["miss_distance_m"])

    def test_api_endpoints_and_validation(self) -> None:
        client = TestClient(app)
        self.assertEqual(client.get("/api/health").status_code, 200)
        sim_resp = client.post("/api/simulate", json={"v0": 130.0, "launchAngleDeg": 40.0})
        self.assertEqual(sim_resp.status_code, 200)
        self.assertGreater(sim_resp.json()["metrics"]["range_m"], 0.0)

        bad_resp = client.post("/api/simulate", json={"mass0": -1.0})
        self.assertEqual(bad_resp.status_code, 400)

        csv_resp = client.post("/api/simulate/csv", json={"v0": 120.0})
        self.assertEqual(csv_resp.status_code, 200)
        self.assertIn("t_s,x_m,z_m", csv_resp.text)


if __name__ == "__main__":
    unittest.main()
