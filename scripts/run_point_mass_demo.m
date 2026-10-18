%RUN_POINT_MASS_DEMO Run and plot the baseline educational trajectory.
projectRoot = fileparts(fileparts(mfilename('fullpath')));
addpath(fullfile(projectRoot, 'src'));

p = default_params();
sim = simulate_point_mass(p);
m = impact_metrics(sim);
fprintf('Range: %.2f m | terminal speed: %.2f m/s | impact angle: %.2f deg | flight time: %.2f s\n', ...
    m.range_m, m.terminal_speed_mps, m.impact_angle_deg, m.flight_time_s);

fig = figure('Name', 'Point-mass trajectory');
plot(sim.x, sim.z, 'LineWidth', 1.6);
grid on;
xlabel('Downrange x (m)');
ylabel('Altitude z (m)');
title('Educational point-mass trajectory');

outDir = fullfile(projectRoot, 'results');
if ~exist(outDir, 'dir'), mkdir(outDir); end
saveas(fig, fullfile(outDir, 'point_mass_trajectory.png'));
