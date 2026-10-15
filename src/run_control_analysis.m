function result = run_control_analysis(makePlot)
%RUN_CONTROL_ANALYSIS Illustrative second-order closed-loop frequency response.
if nargin < 1, makePlot = true; end
wn=4; zeta=0.7;
w=logspace(-1,2,500);
s=1i*w;
H=(wn^2)./(s.^2+2*zeta*wn*s+wn^2);
result.wn=wn; result.zeta=zeta; result.frequency_rad_s=w;
result.magnitudeDb=20*log10(abs(H)); result.phaseDeg=unwrap(angle(H))*180/pi;
if makePlot
    figure('Name','Illustrative Bode response');
    subplot(2,1,1); semilogx(w,result.magnitudeDb,'LineWidth',1.4); grid on;
    ylabel('Magnitude (dB)'); title('Second-order example (not an autopilot design)');
    subplot(2,1,2); semilogx(w,result.phaseDeg,'LineWidth',1.4); grid on;
    xlabel('Frequency (rad/s)'); ylabel('Phase (deg)');
end
end
