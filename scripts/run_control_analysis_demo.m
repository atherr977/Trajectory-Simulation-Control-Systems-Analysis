%RUN_CONTROL_ANALYSIS_DEMO Plot an illustrative second-order frequency response.
projectRoot = fileparts(fileparts(mfilename('fullpath')));
addpath(fullfile(projectRoot, 'src'));

r = run_control_analysis(true);
fprintf('Illustrative second-order response: wn = %.2f rad/s, damping ratio = %.2f\n', ...
    r.wn, r.zeta);
outDir = fullfile(projectRoot, 'results');
if ~exist(outDir, 'dir'), mkdir(outDir); end
fig = findobj(groot, 'Type', 'figure', 'Name', 'Illustrative Bode response');
if ~isempty(fig)
    saveas(fig(1), fullfile(outDir, 'control_frequency_response.png'));
end
