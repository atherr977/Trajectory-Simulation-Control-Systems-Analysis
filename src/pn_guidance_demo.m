function out = pn_guidance_demo(N, makePlot, mode)
%PN_GUIDANCE_DEMO Planar proportional-navigation kinematic example.
%   Educational only; not integrated with the point-mass trajectory model.
%
%   mode:
%     'corrected' (default) - Full planar LOS-rate kinematics including
%                             interceptor velocity:
%                             lambdaDot = (rx*vry - ry*vrx) / r^2
%     'legacy'              - Original unvalidated equation omitting
%                             interceptor velocity (kept for diagnostic
%                             comparison against the historical code).

if nargin < 1 || isempty(N), N = 3; end
if nargin < 2 || isempty(makePlot), makePlot = true; end
if nargin < 3 || isempty(mode), mode = 'corrected'; end
mode = lower(char(mode));

% State: [missile x; missile y; missile heading; target x; target y]
vm = 180;
vt = 35;
targetHeading = deg2rad(170);
vtx = vt * cos(targetHeading);
vty = vt * sin(targetHeading);
y0 = [0; 0; deg2rad(15); 2200; 900];
tspan = [0 30];
maxAccel = 25 * 9.80665;

opts = odeset('RelTol', 1e-8, 'AbsTol', 1e-9, 'Events', @close_event);
[t, y] = ode45(@rhs, tspan, y0, opts);

% Recompute diagnostic time histories
dx = y(:, 4) - y(:, 1);
dyv = y(:, 5) - y(:, 2);
r = hypot(dx, dyv);
r2 = max(dx.^2 + dyv.^2, 1e-9);
vmx = vm * cos(y(:, 3));
vmy = vm * sin(y(:, 3));
if strcmp(mode, 'legacy')
    lambdaDot = (dx .* vty - dyv .* vtx) ./ r2;
else
    lambdaDot = (dx .* (vty - vmy) - dyv .* (vtx - vmx)) ./ r2;
end
closing = -(dx .* (vtx - vmx) + dyv .* (vty - vmy)) ./ max(r, 1e-6);
aCmd = max(-maxAccel, min(maxAccel, N .* max(closing, 0) .* lambdaDot));

out.t = t;
out.y = y;
out.mode = mode;
out.N = N;
out.separation = r;
out.losRate_rad_s = lambdaDot;
out.closingVelocity_mps = closing;
out.aCmd_mps2 = aCmd;
out.missDistance = r(end);
out.intercepted = r(end) <= 5.5;

if makePlot
    figure('Name', sprintf('PN kinematic demonstration (%s)', mode));
    plot(y(:, 1), y(:, 2), 'LineWidth', 1.5); hold on;
    plot(y(:, 4), y(:, 5), '--', 'LineWidth', 1.5);
    axis equal; grid on;
    xlabel('x (m)'); ylabel('y (m)');
    legend('Interceptor path', 'Target path', 'Location', 'best');
    title(sprintf('PN (%s mode), N = %.1f, final separation = %.2f m', ...
        mode, N, out.missDistance));
end

    function dy = rhs(~, s)
        mx = s(1); my = s(2); psi = s(3); tx = s(4); ty = s(5);
        rx = tx - mx;
        ry = ty - my;
        r2k = max(rx^2 + ry^2, 1e-9);
        vxM = vm * cos(psi);
        vyM = vm * sin(psi);
        if strcmp(mode, 'legacy')
            lamDot = (rx * vty - ry * vtx) / r2k;
        else
            lamDot = (rx * (vty - vyM) - ry * (vtx - vxM)) / r2k;
        end
        vc = -(rx * (vtx - vxM) + ry * (vty - vyM)) / sqrt(r2k);
        ac = max(-maxAccel, min(maxAccel, N * max(vc, 0) * lamDot));
        dpsi = ac / vm;
        dy = [vxM; vyM; dpsi; vtx; vty];
    end

    function [value, isterminal, direction] = close_event(~, s)
        value = hypot(s(4) - s(1), s(5) - s(2)) - 5;
        isterminal = 1;
        direction = -1;
    end
end
