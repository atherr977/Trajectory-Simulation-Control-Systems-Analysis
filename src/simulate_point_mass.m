function sim = simulate_point_mass(p)
%SIMULATE_POINT_MASS Integrate a simple 2D trajectory using ode45.
v0x = p.v0*cosd(p.launchAngleDeg);
v0z = p.v0*sind(p.launchAngleDeg);
y0 = [0; 0; v0x; v0z; p.mass0];
opts = odeset('RelTol',1e-7,'AbsTol',1e-9,'MaxStep',p.maxStep, ...
    'Events',@ground_event);
[t,y] = ode45(@(t,y) point_mass_rhs(t,y,p), [0 p.tMax], y0, opts);
sim.t = t;
sim.x = y(:,1); sim.z = y(:,2); sim.vx = y(:,3); sim.vz = y(:,4);
sim.mass = y(:,5);
sim.speed = hypot(sim.vx,sim.vz);
sim.p = p;
    function [value,isterminal,direction] = ground_event(~,state)
        value = state(2);
        isterminal = 1;
        direction = -1;
        if state(1)==0 && state(2)==0
            value = 1; % do not stop at initial condition
        end
    end
end
