base=default_params();
r=run_monte_carlo(500,base,true);
fprintf('Runs: %d | mean range: %.2f m | range std: %.2f m | mean terminal speed: %.2f m/s | approximate CEP: %.2f m\n', ...
    r.nRuns,r.rangeMean,r.rangeStd,r.terminalSpeedMean,r.cepApprox);
outDir=fullfile(fileparts(fileparts(mfilename('fullpath'))),'results');
if ~exist(outDir,'dir'), mkdir(outDir); end
T=table((1:r.nRuns)',r.ranges,'VariableNames',{'Run','Range_m'});
writetable(T,fullfile(outDir,'monte_carlo_ranges.csv'));
