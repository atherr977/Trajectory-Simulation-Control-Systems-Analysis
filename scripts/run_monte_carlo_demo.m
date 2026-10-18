%RUN_MONTE_CARLO_DEMO Run the reproducible one-dimensional range study.
projectRoot = fileparts(fileparts(mfilename('fullpath')));
addpath(fullfile(projectRoot, 'src'));

base = default_params();
r = run_monte_carlo(500, base, true);
fprintf(['Runs: %d | mean range: %.2f m | range SD: %.2f m | ' ...
    'mean terminal speed: %.2f m/s | range MAD: %.2f m\n'], ...
    r.nRuns, r.rangeMean, r.rangeStd, r.terminalSpeedMean, r.rangeMAD_m);

outDir = fullfile(projectRoot, 'results');
if ~exist(outDir, 'dir'), mkdir(outDir); end
T = table((1:r.nRuns)', r.ranges, 'VariableNames', {'Run', 'Range_m'});
writetable(T, fullfile(outDir, 'monte_carlo_ranges.csv'));
fig = findobj(groot, 'Type', 'figure', 'Name', 'Monte Carlo range distribution');
if ~isempty(fig)
    saveas(fig(1), fullfile(outDir, 'monte_carlo_range_histogram.png'));
end
