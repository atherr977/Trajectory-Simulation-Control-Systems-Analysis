base = default_params();
angles = 20:2:70;
rangeM = nan(size(angles)); terminalV = rangeM; impactAngle = rangeM;
for i=1:numel(angles)
    p=base; p.launchAngleDeg=angles(i);
    s=simulate_point_mass(p); m=impact_metrics(s);
    rangeM(i)=m.range_m; terminalV(i)=m.terminal_speed_mps; impactAngle(i)=m.impact_angle_deg;
end
T=table(angles(:),rangeM(:),terminalV(:),impactAngle(:), ...
    'VariableNames',{'LaunchAngle_deg','Range_m','TerminalSpeed_mps','ImpactAngle_deg'});
disp(T);
figure('Name','Launch angle sweep');
plot(angles,rangeM,'o-','LineWidth',1.4); grid on;
xlabel('Launch angle (deg)'); ylabel('Range (m)'); title('Range sensitivity to launch angle');
outDir=fullfile(fileparts(fileparts(mfilename('fullpath'))),'results');
if ~exist(outDir,'dir'), mkdir(outDir); end
writetable(T,fullfile(outDir,'parameter_sweep.csv'));
