function tests = test_core
tests = functiontests(localfunctions);
end
function testVacuumRangeSanity(testCase)
p=default_params(); p.Cd=0; p.rho=0; p.windX=0; p.windZ=0; p.thrust=0;
p.launchAngleDeg=45; p.v0=80; p.tMax=30;
s=simulate_point_mass(p); m=impact_metrics(s);
expected=p.v0^2/p.g;
verifyLessThan(testCase,abs(m.range_m-expected)/expected,0.01);
end
function testImpactMetricsAreFinite(testCase)
p=default_params(); s=simulate_point_mass(p); m=impact_metrics(s);
verifyTrue(testCase,isfinite(m.range_m));
verifyTrue(testCase,isfinite(m.terminal_speed_mps));
end
