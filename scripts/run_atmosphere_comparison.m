%RUN_ATMOSPHERE_COMPARISON Compare constant density vs ISA 1976 atmosphere.
projectRoot = fileparts(fileparts(mfilename('fullpath')));
addpath(fullfile(projectRoot, 'src'));

pConst = default_params();
pConst.v0 = 250.0;
pConst.tMax = 90.0;
pConst.atmosphereModel = 'constant';

pISA = pConst;
pISA.atmosphereModel = 'isa';

sConst = simulate_point_mass(pConst);
sISA = simulate_point_mass(pISA);
mConst = impact_metrics(sConst);
mISA = impact_metrics(sISA);

fprintf('Constant rho: range = %.2f m | apogee = %.2f m | time = %.2f s\n', ...
    mConst.range_m, mConst.max_altitude_m, mConst.flight_time_s);
fprintf('ISA 1976 rho: range = %.2f m | apogee = %.2f m | time = %.2f s\n', ...
    mISA.range_m, mISA.max_altitude_m, mISA.flight_time_s);

fig = figure('Name', 'Atmosphere model comparison');
plot(sConst.x, sConst.z, 'LineWidth', 1.6); hold on;
plot(sISA.x, sISA.z, '--', 'LineWidth', 1.6);
grid on;
xlabel('Downrange x (m)');
ylabel('Altitude z (m)');
legend('Constant density', 'ISA 1976 altitude-dependent', 'Location', 'best');
title('Effect of altitude-dependent air density (v0 = 250 m/s)');

outDir = fullfile(projectRoot, 'results');
if ~exist(outDir, 'dir'), mkdir(outDir); end
saveas(fig, fullfile(outDir, 'atmosphere_comparison.png'));
