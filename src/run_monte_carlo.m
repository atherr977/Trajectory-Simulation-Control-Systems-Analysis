function result = run_monte_carlo(nRuns, base, makePlot)
%RUN_MONTE_CARLO Randomized uncertainty study for the educational point-mass model.
if nargin < 1, nRuns = 500; end
if nargin < 2 || isempty(base), base = default_params(); end
if nargin < 3, makePlot = true; end
rng(7); % reproducible demonstration
impact = nan(nRuns,2); ranges = nan(nRuns,1); speeds = nan(nRuns,1);
for k=1:nRuns
    p=base;
    p.windX = base.windX + 2.0*randn();
    p.launchAngleDeg = base.launchAngleDeg + 0.5*randn();
    p.v0 = max(1,base.v0*(1+0.01*randn()));
    p.Cd = max(0.01,base.Cd*(1+0.05*randn()));
    p.thrustAngleOffsetDeg = 0.25*randn();
    s=simulate_point_mass(p);
    impact(k,:)=[s.x(end),0];
    ranges(k)=s.x(end);
    speeds(k)=s.speed(end);
end
center=mean(impact,1,'omitnan');
radial=hypot(impact(:,1)-center(1),impact(:,2)-center(2));
result.nRuns=nRuns;
result.impact=impact;
result.rangeMean=mean(ranges,'omitnan');
result.rangeStd=std(ranges,'omitnan');
result.terminalSpeedMean=mean(speeds,'omitnan');
result.cepApprox=median(radial,'omitnan');
result.ranges=ranges;
if makePlot
    figure('Name','Monte Carlo impact dispersion');
    scatter(impact(:,1),impact(:,2),18,'filled'); grid on;
    xlabel('Downrange impact (m)'); ylabel('Crossrange (m)');
    title(sprintf('%d-run educational dispersion study (crossrange simplified)',nRuns));
    hold on; xline(center(1),'--');
    figure('Name','Monte Carlo range distribution');
    histogram(ranges,25); grid on;
    xlabel('Range (m)'); ylabel('Count');
    title(sprintf('Mean = %.1f m, standard deviation = %.1f m',result.rangeMean,result.rangeStd));
end
end
