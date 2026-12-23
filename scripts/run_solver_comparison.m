%RUN_SOLVER_COMPARISON Compare ode45, ode23, and ode113 against tight reference.
projectRoot = fileparts(fileparts(mfilename('fullpath')));
addpath(fullfile(projectRoot, 'src'));

base = default_params();
res = compare_solvers(base);
fprintf('Reference (ode45, RelTol=1e-11): range = %.6f m, flight time = %.6f s\n', ...
    res.reference.range_m, res.reference.flight_time_s);
disp(res.table);

outDir = fullfile(projectRoot, 'results');
if ~exist(outDir, 'dir'), mkdir(outDir); end
writetable(res.table, fullfile(outDir, 'solver_comparison.csv'));
