function result = run_control_analysis(makePlot, wn, zeta)
%RUN_CONTROL_ANALYSIS Illustrative second-order closed-loop response.
%   H(s) = wn^2 / (s^2 + 2*zeta*wn*s + wn^2)
%   This is an educational example, NOT a validated flight-control autopilot.
if nargin < 1 || isempty(makePlot), makePlot = true; end
if nargin < 2 || isempty(wn), wn = 4.0; end
if nargin < 3 || isempty(zeta), zeta = 0.7; end
validateattributes(wn, {'numeric'}, {'scalar', 'positive', 'finite'});
validateattributes(zeta, {'numeric'}, {'scalar', 'nonnegative', 'finite'});

w = logspace(-1, 2, 500);
s = 1i * w;
H = (wn^2) ./ (s.^2 + 2*zeta*wn*s + wn^2);
mag = abs(H);

% Time-domain analytical step and impulse responses
tEnd = max(4.0, 10.0 / max(zeta * wn, 0.25));
t = linspace(0, tEnd, 600);
if zeta < 1.0 - 1e-9
    wd = wn * sqrt(1 - zeta^2);
    phi = atan2(sqrt(1 - zeta^2), zeta);
    yStep = 1 - exp(-zeta*wn*t) ./ sqrt(1 - zeta^2) .* sin(wd*t + phi);
    yImp = (wn / sqrt(1 - zeta^2)) * exp(-zeta*wn*t) .* sin(wd*t);
    poles = [-zeta*wn + 1i*wd; -zeta*wn - 1i*wd];
    if zeta > 0
        overshootPct = 100 * exp(-pi*zeta / sqrt(1 - zeta^2));
        peakTime_s = pi / wd;
    else
        overshootPct = 100.0;
        peakTime_s = pi / wn;
    end
    regime = 'Underdamped';
    if zeta == 0, regime = 'Undamped'; end
elseif abs(zeta - 1.0) <= 1e-9
    yStep = 1 - (1 + wn*t) .* exp(-wn*t);
    yImp = (wn^2) * t .* exp(-wn*t);
    poles = [-wn; -wn];
    overshootPct = 0.0;
    peakTime_s = NaN;
    regime = 'Critically damped';
else
    r = sqrt(zeta^2 - 1);
    p1 = -wn * (zeta - r);
    p2 = -wn * (zeta + r);
    yStep = 1 + (p2*exp(p1*t) - p1*exp(p2*t)) / (p1 - p2);
    yImp = (wn^2 / (p1 - p2)) * (exp(p1*t) - exp(p2*t));
    poles = [p1; p2];
    overshootPct = 0.0;
    peakTime_s = NaN;
    regime = 'Overdamped';
end

% Rise time (10% to 90%) and 2% settling time from sampled step response
idx10 = find(yStep >= 0.1, 1, 'first');
idx90 = find(yStep >= 0.9, 1, 'first');
if ~isempty(idx10) && ~isempty(idx90)
    riseTime_s = t(idx90) - t(idx10);
else
    riseTime_s = NaN;
end
idxOut = find(abs(yStep - 1.0) > 0.02, 1, 'last');
if isempty(idxOut)
    settlingTime_s = 0.0;
elseif idxOut == numel(t)
    settlingTime_s = NaN;
else
    settlingTime_s = t(idxOut + 1);
end

result.wn = wn;
result.zeta = zeta;
result.frequency_rad_s = w;
result.magnitudeDb = 20 * log10(mag);
result.phaseDeg = unwrap(angle(H)) * 180 / pi;
result.t_s = t;
result.stepResponse = yStep;
result.impulseResponse = yImp;
result.poles = poles;
result.regime = regime;
result.overshootPct = overshootPct;
result.peakTime_s = peakTime_s;
result.riseTime_s = riseTime_s;
result.settlingTime_s = settlingTime_s;
result.bandwidth_rad_s = wn * sqrt(1 - 2*zeta^2 + sqrt(4*zeta^4 - 4*zeta^2 + 2));

if makePlot
    figure('Name', 'Illustrative Bode response');
    subplot(2, 1, 1);
    semilogx(w, result.magnitudeDb, 'LineWidth', 1.4);
    grid on;
    ylabel('Magnitude (dB)');
    title(sprintf('Second-order example (not an autopilot): \\omega_n=%.2f, \\zeta=%.2f', wn, zeta));
    subplot(2, 1, 2);
    semilogx(w, result.phaseDeg, 'LineWidth', 1.4);
    grid on;
    xlabel('Frequency (rad/s)');
    ylabel('Phase (deg)');
end
end
