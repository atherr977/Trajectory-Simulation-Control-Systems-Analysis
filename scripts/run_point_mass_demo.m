p = default_params();
sim = simulate_point_mass(p);
m = impact_metrics(sim);
fprintf('Range: %.2f m | terminal speed: %.2f m/s | impact angle: %.2f deg | flight time: %.2f s\n', ...
    m.range_m,m.terminal_speed_mps,m.impact_angle_deg,m.flight_time_s);
figure('Name','Point-mass trajectory');
plot(sim.x,sim.z,'LineWidth',1.6); grid on;
xlabel('Downrange x (m)'); ylabel('Altitude z (m)'); title('Educational point-mass trajectory');
