function tests = test_core
%TEST_CORE Basic verification tests for the educational point-mass examples.
tests = functiontests(localfunctions);
end

function testVacuumRangeSanity(testCase)
p = default_params();
p.Cd = 0;
p.rho = 0;
p.windX = 0;
p.windZ = 0;
p.thrust = 0;
p.launchAngleDeg = 45;
p.v0 = 80;
p.tMax = 30;
s = simulate_point_mass(p);
m = impact_metrics(s);
expected = p.v0^2 / p.g;
verifyLessThan(testCase, abs(m.range_m - expected) / expected, 0.01);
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

function testMonteCarloUsesOneDimensionalSpreadMetric(testCase)
p = default_params();
r = run_monte_carlo(20, p, false);
verifyEqual(testCase, r.nRuns, 20);
verifySize(testCase, r.ranges, [20 1]);
verifyGreaterThanOrEqual(testCase, r.rangeMAD_m, 0);
verifyFalse(testCase, isfield(r, 'cepApprox'));
end
