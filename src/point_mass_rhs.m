function dydt = point_mass_rhs(~, y, p)
%POINT_MASS_RHS 2D point-mass equations with quadratic drag.
% y = [x; z; vx; vz; mass], SI units.
% Supports both constant air density ('constant') and U.S. Standard
% Atmosphere 1976 ('isa') when p.atmosphereModel is provided.
% Note: When thrust > 0, thrust direction is fixed along the inertial
% launchAngleDeg + thrustAngleOffsetDeg angle (constant mass, dm/dt = 0).

z = y(2);
vx = y(3);
vz = y(4);
mass = max(y(5), 1e-6);

if isfield(p, 'atmosphereModel') && strcmpi(p.atmosphereModel, 'isa') && p.rho > 0
    atm = isa_atmosphere(z, p.rho);
    rhoLocal = atm.rho_kg_m3;
else
    rhoLocal = p.rho;
end

vAir = [vx - p.windX; vz - p.windZ];
speedAir = norm(vAir);
drag = 0.5 * rhoLocal * p.Cd * p.area * speedAir * vAir;
angle = deg2rad(p.launchAngleDeg + p.thrustAngleOffsetDeg);
thrust = p.thrust * [cos(angle); sin(angle)];
accel = thrust / mass - drag / mass - [0; p.g];
dydt = [vx; vz; accel(1); accel(2); 0];
end
