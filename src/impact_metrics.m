function m = impact_metrics(sim)
%IMPACT_METRICS Compute basic range, terminal speed, and impact angle.
m.range_m = sim.x(end);
m.terminal_speed_mps = sim.speed(end);
m.impact_angle_deg = atan2d(sim.vz(end), sim.vx(end));
m.flight_time_s = sim.t(end);
end
