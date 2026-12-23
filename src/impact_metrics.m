function m = impact_metrics(sim)
%IMPACT_METRICS Compute range, terminal speed, impact angle, and energy metrics.
m.range_m = sim.x(end);
m.terminal_speed_mps = sim.speed(end);
m.impact_angle_deg = atan2d(sim.vz(end), sim.vx(end));
m.flight_time_s = sim.t(end);

% Extended engineering metrics (backwards-compatible additions)
[maxAlt, idxApogee] = max(sim.z);
m.max_altitude_m = maxAlt;
m.apogee_x_m = sim.x(idxApogee);
m.apogee_time_s = sim.t(idxApogee);
m.max_speed_mps = max(sim.speed);
if isfield(sim, 'accel')
    m.max_accel_mps2 = max(sim.accel);
else
    m.max_accel_mps2 = NaN;
end

m0 = sim.mass(1);
ke0 = 0.5 * m0 * sim.speed(1)^2;
keEnd = 0.5 * sim.mass(end) * sim.speed(end)^2;
m.kinetic_energy_initial_J = ke0;
m.kinetic_energy_impact_J = keEnd;
if ke0 > 0
    m.energy_loss_pct = 100.0 * (ke0 - keEnd) / ke0;
else
    m.energy_loss_pct = 0.0;
end
end
