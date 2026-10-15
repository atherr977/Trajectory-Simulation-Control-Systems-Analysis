function out = pn_guidance_demo(N, makePlot)
%PN_GUIDANCE_DEMO Simple planar proportional-navigation kinematic example.
% Educational only; not integrated with the point-mass trajectory model.
if nargin < 1, N = 3; end
if nargin < 2, makePlot = true; end
% State: [missile x; missile y; missile heading; target x; target y]
vm = 180; vt = 35; targetHeading = deg2rad(170);
y0 = [0; 0; deg2rad(15); 2200; 900];
tspan = [0 30];
opts = odeset('RelTol',1e-8,'AbsTol',1e-9,'Events',@close_event);
[t,y] = ode45(@rhs,tspan,y0,opts);
out.t = t; out.y = y; out.missDistance = hypot(y(end,4)-y(end,1),y(end,5)-y(end,2));
if makePlot
    figure('Name','PN kinematic demonstration');
    plot(y(:,1),y(:,2),'LineWidth',1.5); hold on;
    plot(y(:,4),y(:,5),'--','LineWidth',1.5); axis equal; grid on;
    xlabel('x (m)'); ylabel('y (m)');
    legend('Interceptor path','Target path','Location','best');
    title(sprintf('Simplified PN example, N = %.1f, final separation = %.1f m',N,out.missDistance));
end
    function dy = rhs(~,s)
        mx=s(1); my=s(2); psi=s(3); tx=s(4); ty=s(5);
        dx=tx-mx; dyv=ty-my; r2=max(dx^2+dyv^2,1e-9);
        lambda=atan2(dyv,dx);
        lambdaDot=(dx*(vt*sin(targetHeading)) - dyv*(vt*cos(targetHeading)))/r2;
        closing=-(dx*(vt*cos(targetHeading)-vm*cos(psi)) + dyv*(vt*sin(targetHeading)-vm*sin(psi)))/sqrt(r2);
        aCmd=N*max(closing,0)*lambdaDot;
        maxAccel=25*9.80665;
        aCmd=max(-maxAccel,min(maxAccel,aCmd));
        dpsi=aCmd/vm;
        dy=[vm*cos(psi); vm*sin(psi); dpsi; vt*cos(targetHeading); vt*sin(targetHeading)];
    end
    function [value,isterminal,direction] = close_event(~,s)
        value=hypot(s(4)-s(1),s(5)-s(2))-5;
        isterminal=1; direction=-1;
    end
end
