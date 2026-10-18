function result = run_monte_carlo(nRuns, base, makePlot)
%RUN_MONTE_CARLO Study one-dimensional range variation in an educational model.
if nargin < 1 || isempty(nRuns), nRuns = 500; end
if nargin < 2 || isempty(base), base = default_params(); end
if nargin < 3, makePlot = true; end
validateattributes(nRuns, {'numeric'}, {'scalar', 'integer', 'positive', 'finite'});

rng(7); % Fixed seed makes this demonstration reproducible.
ranges = nan(nRuns, 1);
speeds = nan(nRuns, 1);
for k = 1:nRuns
    p = base;
    p.windX = base.windX + 2.0 * randn();
    p.launchAngleDeg = base.launchAngleDeg + 0.5 * randn();
    p.v0 = max(1, base.v0 * (1 + 0.01 * randn()));
    p.Cd = max(0.01, base.Cd * (1 + 0.05 * randn()));

    % The default thrust is zero, so varying thrust direction would have no effect.
    s = simulate_point_mass(p);
    ranges(k) = s.x(end);
    speeds(k) = s.speed(end);
end

medianRange = median(ranges, 'omitnan');
result.nRuns = nRuns;
result.ranges = ranges;
result.rangeMean = mean(ranges, 'omitnan');
result.rangeStd = std(ranges, 'omitnan');
result.terminalSpeedMean = mean(speeds, 'omitnan');
% This is a one-dimensional robust spread statistic, not a 2D circular error probable.
result.rangeMAD_m = median(abs(ranges - medianRange), 'omitnan');

if makePlot
    fig = figure('Name', 'Monte Carlo range distribution');
    histogram(ranges, 25);
    grid on;
    xlabel('Downrange impact range (m)');
    ylabel('Count');
    title(sprintf('Range distribution: mean = %.1f m, SD = %.1f m', ...
        result.rangeMean, result.rangeStd));
    hold on;
    xline(result.rangeMean, '--', 'Mean');
end
end
