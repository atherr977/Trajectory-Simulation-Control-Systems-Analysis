function results = compare_solvers(base)
%COMPARE_SOLVERS Compare ode45, ode23, and ode113 against a tight reference.
if nargin < 1 || isempty(base), base = default_params(); end

refParams = base;
refParams.solver = 'ode45';
refParams.relTol = 1e-11;
refParams.absTol = 1e-13;
refParams.maxStep = min(base.maxStep, 0.01);
refSim = simulate_point_mass(refParams);
refMetrics = impact_metrics(refSim);

configs = {
    'ode45',  1e-7, 1e-9;
    'ode45',  1e-4, 1e-6;
    'ode23',  1e-5, 1e-7;
    'ode23',  1e-3, 1e-5;
    'ode113', 1e-7, 1e-9;
};

n = size(configs, 1);
solver = strings(n, 1);
relTol = zeros(n, 1);
absTol = zeros(n, 1);
range_m = zeros(n, 1);
rangeErr_m = zeros(n, 1);
flightTime_s = zeros(n, 1);
timeErr_s = zeros(n, 1);
elapsed_ms = zeros(n, 1);
numSteps = zeros(n, 1);
nfev = zeros(n, 1);

for i = 1:n
    p = base;
    p.solver = configs{i, 1};
    p.relTol = configs{i, 2};
    p.absTol = configs{i, 3};
    s = simulate_point_mass(p);
    m = impact_metrics(s);
    solver(i) = string(p.solver);
    relTol(i) = p.relTol;
    absTol(i) = p.absTol;
    range_m(i) = m.range_m;
    rangeErr_m(i) = abs(m.range_m - refMetrics.range_m);
    flightTime_s(i) = m.flight_time_s;
    timeErr_s(i) = abs(m.flight_time_s - refMetrics.flight_time_s);
    elapsed_ms(i) = s.elapsed_s * 1000.0;
    numSteps(i) = s.numSteps;
    nfev(i) = s.nfev;
end

results.reference = refMetrics;
results.table = table(solver, relTol, absTol, range_m, rangeErr_m, ...
    flightTime_s, timeErr_s, elapsed_ms, numSteps, nfev);
end
