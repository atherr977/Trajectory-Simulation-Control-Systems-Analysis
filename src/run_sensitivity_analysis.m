function T = run_sensitivity_analysis(base, paramName, values)
%RUN_SENSITIVITY_ANALYSIS Sweep a single trajectory parameter and tabulate outputs.
%   Supported paramName: 'launchAngleDeg', 'v0', 'Cd', 'rho', 'windX', 'area', 'mass0'.
if nargin < 1 || isempty(base), base = default_params(); end
if nargin < 2 || isempty(paramName), paramName = 'launchAngleDeg'; end
if nargin < 3 || isempty(values), values = 20:2:70; end

validParams = {'launchAngleDeg', 'v0', 'Cd', 'rho', 'windX', 'windZ', 'area', 'mass0', 'g'};
if ~ismember(paramName, validParams)
    error('Unsupported sweep parameter: %s', paramName);
end

n = numel(values);
rangeM = nan(n, 1);
terminalV = nan(n, 1);
impactAngle = nan(n, 1);
maxAlt = nan(n, 1);
flightTime = nan(n, 1);

for i = 1:n
    p = base;
    p.(paramName) = values(i);
    s = simulate_point_mass(p);
    m = impact_metrics(s);
    rangeM(i) = m.range_m;
    terminalV(i) = m.terminal_speed_mps;
    impactAngle(i) = m.impact_angle_deg;
    maxAlt(i) = m.max_altitude_m;
    flightTime(i) = m.flight_time_s;
end

T = table(values(:), rangeM, terminalV, impactAngle, maxAlt, flightTime, ...
    'VariableNames', {paramName, 'Range_m', 'TerminalSpeed_mps', ...
    'ImpactAngle_deg', 'MaxAltitude_m', 'FlightTime_s'});
end
