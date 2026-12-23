function tests = test_core
%TEST_CORE Verification tests for trajectory, atmosphere, MC, control, and PN.
tests = functiontests(localfunctions);
end

function testVacuumRangeApogeeAndTime(testCase)
p = default_params();
p.Cd = 0; p.rho = 0; p.windX = 0; p.windZ = 0; p.thrust = 0;
p.launchAngleDeg = 45; p.v0 = 80; p.tMax = 30;
s = simulate_point_mass(p);
m = impact_metrics(s);
expectedRange = p.v0^2 * sind(2 * p.launchAngleDeg) / p.g;
expectedAlt = (p.v0 * sind(p.launchAngleDeg))^2 / (2 * p.g);
expectedTime = 2 * p.v0 * sind(p.launchAngleDeg) / p.g;
verifyLessThan(testCase, abs(m.range_m - expectedRange) / expectedRange, 1e-4);
verifyLessThan(testCase, abs(m.max_altitude_m - expectedAlt) / expectedAlt, 1e-4);
verifyLessThan(testCase, abs(m.flight_time_s - expectedTime) / expectedTime, 1e-4);
verifyLessThan(testCase, abs(m.terminal_speed_mps - p.v0) / p.v0, 1e-4);
verifyLessThan(testCase, abs(m.impact_angle_deg + p.launchAngleDeg), 0.05);
end

function testVerticalLaunchTerminatesCleanly(testCase)
p = default_params();
p.Cd = 0; p.rho = 0; p.launchAngleDeg = 90; p.v0 = 50; p.tMax = 20;
s = simulate_point_mass(p);
m = impact_metrics(s);
expectedTime = 2 * p.v0 / p.g;
verifyTrue(testCase, s.impacted);
verifyLessThan(testCase, abs(m.range_m), 1e-6);
verifyLessThan(testCase, abs(m.flight_time_s - expectedTime), 1e-3);
end

function testDragReducesRangeAndEnergy(testCase)
pVac = default_params(); pVac.Cd = 0;
pDrag = default_params();
mVac = impact_metrics(simulate_point_mass(pVac));
mDrag = impact_metrics(simulate_point_mass(pDrag));
verifyLessThan(testCase, mDrag.range_m, mVac.range_m);
verifyLessThan(testCase, mDrag.max_altitude_m, mVac.max_altitude_m);
verifyGreaterThan(testCase, mDrag.energy_loss_pct, 10.0);
end

function testWindAffectsDownrange(testCase)
pHead = default_params(); pHead.windX = -10;
pTail = default_params(); pTail.windX = 10;
mHead = impact_metrics(simulate_point_mass(pHead));
mTail = impact_metrics(simulate_point_mass(pTail));
verifyGreaterThan(testCase, mTail.range_m, mHead.range_m);
end

function testISAAtmosphereSeaLevelAndAltitude(testCase)
a0 = isa_atmosphere(0);
% Tropopause base (h = 11000 m geopotential -> z = 11019.06 m geometric)
rEarth = 6356766.0;
zTrop = 11000.0 * rEarth / (rEarth - 11000.0);
a11 = isa_atmosphere(zTrop);
verifyLessThan(testCase, abs(a0.rho_kg_m3 - 1.225), 1e-3);
verifyLessThan(testCase, abs(a0.temp_K - 288.15), 1e-2);
verifyLessThan(testCase, abs(a11.temp_K - 216.65), 1e-2);
verifyLessThan(testCase, a11.rho_kg_m3, a0.rho_kg_m3);

pConst = default_params(); pConst.v0 = 250; pConst.tMax = 90; pConst.atmosphereModel = 'constant';
pISA = pConst; pISA.atmosphereModel = 'isa';
mConst = impact_metrics(simulate_point_mass(pConst));
mISA = impact_metrics(simulate_point_mass(pISA));
verifyGreaterThan(testCase, mISA.range_m, mConst.range_m);
end

function testSolverAgreement(testCase)
res = compare_solvers(default_params());
maxErr = max(res.table.rangeErr_m);
verifyLessThan(testCase, maxErr, 0.5);
end

function testImpactMetricsAreFinite(testCase)
p = default_params();
s = simulate_point_mass(p);
m = impact_metrics(s);
verifyTrue(testCase, isfinite(m.range_m));
verifyTrue(testCase, isfinite(m.terminal_speed_mps));
verifyTrue(testCase, isfinite(m.impact_angle_deg));
verifyGreaterThan(testCase, m.flight_time_s, 0);
end

function testMonteCarloReproducibleAndNoCEP(testCase)
p = default_params();
r1 = run_monte_carlo(25, p, false, struct('seed', 42));
r2 = run_monte_carlo(25, p, false, struct('seed', 42));
verifyEqual(testCase, r1.nRuns, 25);
verifySize(testCase, r1.ranges, [25 1]);
verifyEqual(testCase, r1.ranges, r2.ranges, 'AbsTol', 1e-12);
verifyGreaterThanOrEqual(testCase, r1.rangeMAD_m, 0);
verifyFalse(testCase, isfield(r1, 'cepApprox'));
end

function testControlAnalysisMetrics(testCase)
r = run_control_analysis(false, 4.0, 0.7);
expectedOS = 100 * exp(-pi * 0.7 / sqrt(1 - 0.7^2));
verifyLessThan(testCase, abs(r.overshootPct - expectedOS), 1e-6);
verifyEqual(testCase, r.regime, 'Underdamped');
verifyLessThan(testCase, abs(r.stepResponse(end) - 1.0), 0.02);
end

function testPNCorrectedInterceptsTarget(testCase)
outCorr = pn_guidance_demo(4, false, 'corrected');
outLeg = pn_guidance_demo(4, false, 'legacy');
verifyLessThan(testCase, outCorr.missDistance, 6.0);
verifyTrue(testCase, outCorr.intercepted);
verifyGreaterThan(testCase, outLeg.missDistance, outCorr.missDistance);
end
