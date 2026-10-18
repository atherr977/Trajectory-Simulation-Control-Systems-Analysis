%RUN_PN_DEMO Run the separate, unvalidated PN kinematics toy example.
% Do not interpret this parameter sweep as a validated guidance-performance comparison.
projectRoot = fileparts(fileparts(mfilename('fullpath')));
addpath(fullfile(projectRoot, 'src'));

Ns = [2 3 4 5];
miss = zeros(size(Ns));
for i = 1:numel(Ns)
    out = pn_guidance_demo(Ns(i), false);
    miss(i) = out.missDistance;
end
disp(table(Ns(:), miss(:), ...
    'VariableNames', {'NavigationConstant_N', 'FinalSeparation_m'}));
fprintf(['WARNING: this is an unvalidated toy model; final separation values are ' ...
    'diagnostic output only, not evidence of guidance performance.\n']);

figure('Name', 'PN toy-model parameter comparison');
plot(Ns, miss, 'o-', 'LineWidth', 1.4);
grid on;
xlabel('Navigation constant N');
ylabel('Final separation (m)');
title('Unvalidated PN toy model — not a performance assessment');
pn_guidance_demo(3, true);
