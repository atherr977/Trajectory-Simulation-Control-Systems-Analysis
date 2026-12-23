%RUN_PN_DEMO Compare legacy (unvalidated) and corrected planar PN kinematics.
% Educational only; not integrated with the point-mass trajectory model.
projectRoot = fileparts(fileparts(mfilename('fullpath')));
addpath(fullfile(projectRoot, 'src'));

Ns = [2 3 4 5];
missCorrected = zeros(size(Ns));
missLegacy = zeros(size(Ns));
for i = 1:numel(Ns)
    outC = pn_guidance_demo(Ns(i), false, 'corrected');
    outL = pn_guidance_demo(Ns(i), false, 'legacy');
    missCorrected(i) = outC.missDistance;
    missLegacy(i) = outL.missDistance;
end
disp(table(Ns(:), missCorrected(:), missLegacy(:), ...
    'VariableNames', {'NavigationConstant_N', 'CorrectedSep_m', 'LegacySep_m'}));
fprintf(['Note: Legacy mode omits interceptor velocity from LOS rate (historical diagnostic).\n' ...
    'Corrected mode uses full planar relative velocity for LOS rate.\n']);

figure('Name', 'PN kinematic comparison');
plot(Ns, missCorrected, 'o-', 'LineWidth', 1.5); hold on;
plot(Ns, missLegacy, 's--', 'LineWidth', 1.4);
grid on;
xlabel('Navigation constant N');
ylabel('Final separation (m)');
legend('Corrected planar PN', 'Legacy diagnostic (missing v_m)', 'Location', 'best');
title('Planar PN kinematics: corrected vs legacy diagnostic');
pn_guidance_demo(3, true, 'corrected');
