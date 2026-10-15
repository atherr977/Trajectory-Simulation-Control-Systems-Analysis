function dydt = point_mass_rhs(~, y, p)
%POINT_MASS_RHS 2D point-mass equations with quadratic drag.
% y = [x; z; vx; vz; mass], SI units.
x = y(1); %#ok<NASGU>
z = y(2); %#ok<NASGU>
vx = y(3); vz = y(4); mass = max(y(5), 1e-6); %#ok<NASGU>
vAir = [vx - p.windX; vz - p.windZ];
speedAir = norm(vAir);
drag = 0.5 * p.rho * p.Cd * p.area * speedAir * vAir;
angle = deg2rad(p.launchAngleDeg + p.thrustAngleOffsetDeg);
thrust = p.thrust * [cos(angle); sin(angle)];
accel = thrust / mass - drag / mass - [0; p.g];
dydt = [vx; vz; accel(1); accel(2); 0];
end
