function result = run_monte_carlo(nRuns, base, makePlot, opts)
%RUN_MONTE_CARLO Study one-dimensional range variation in an educational model.
%   Preserves the original signature (nRuns, base, makePlot) and adds an
%   optional opts struct for custom perturbation levels and random seed.
%
%   Note: Crossrange is not modeled; rangeMAD_m is a 1D robust spread metric,
%   NOT a 2D circular error probable (CEP).

if nargin < 1 || isempty(nRuns), nRuns = 500; end
if nargin < 2 || isempty(base), base = default_params(); end
if nargin < 3, makePlot = true; end
if nargin < 4 || isempty(opts), opts = struct(); end
validateattributes(nRuns, {'numeric'}, {'scalar', 'integer', 'positive', 'finite'});

seed = getOpt(opts, 'seed', 7);
stdWindX = getOpt(opts, 'stdWindX', 2.0);
stdLaunchAngleDeg = getOpt(opts, 'stdLaunchAngleDeg', 0.5);
relStdV0 = getOpt(opts, 'relStdV0', 0.01);
relStdCd = getOpt(opts, 'relStdCd', 0.05);

rng(seed);
ranges = nan(nRuns, 1);
speeds = nan(nRuns, 1);
maxAlts = nan(nRuns, 1);
flightTimes = nan(nRuns, 1);
impactAngles = nan(nRuns, 1);

for k = 1:nRuns
    p = base;
    p.windX = base.windX + stdWindX * randn();
    p.launchAngleDeg = base.launchAngleDeg + stdLaunchAngleDeg * randn();
    p.v0 = max(1, base.v0 * (1 + relStdV0 * randn()));
    p.Cd = max(0.01, base.Cd * (1 + relStdCd * randn()));

    % Default thrust is zero, so varying thrust direction would have no effect.
    s = simulate_point_mass(p);
    m = impact_metrics(s);
    ranges(k) = m.range_m;
    speeds(k) = m.terminal_speed_mps;
    maxAlts(k) = m.max_altitude_m;
    flightTimes(k) = m.flight_time_s;
    impactAngles(k) = m.impact_angle_deg;
end

medianRange = median(ranges, 'omitnan');
result.nRuns = nRuns;
result.seed = seed;
result.ranges = ranges;
result.terminalSpeeds = speeds;
result.maxAltitudes = maxAlts;
result.flightTimes = flightTimes;
result.impactAngles = impactAngles;
result.rangeMean = mean(ranges, 'omitnan');
result.rangeStd = std(ranges, 'omitnan');
result.rangeMedian = medianRange;
result.rangeMin = min(ranges, [], 'omitnan');
result.rangeMax = max(ranges, [], 'omitnan');
result.terminalSpeedMean = mean(speeds, 'omitnan');
% One-dimensional robust spread statistic (NOT a 2D CEP).
result.rangeMAD_m = median(abs(ranges - medianRange), 'omitnan');

if makePlot
    figure('Name', 'Monte Carlo range distribution');
    histogram(ranges, 25);
    grid on;
    xlabel('Downrange impact range (m)');
    ylabel('Count');
    title(sprintf('1D Range distribution (n=%d): mean = %.1f m, SD = %.1f m, MAD = %.1f m', ...
        nRuns, result.rangeMean, result.rangeStd, result.rangeMAD_m));
    hold on;
    xline(result.rangeMean, '--', 'Mean');
    xline(result.rangeMedian, ':', 'Median');
end
end

function v = getOpt(s, field, defaultVal)
if isfield(s, field) && ~isempty(s.(field))
    v = s.(field);
else
    v = defaultVal;
end
end
