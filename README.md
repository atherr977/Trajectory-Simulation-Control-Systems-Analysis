# Trajectory & Dispersion Simulator (Educational MATLAB Project)

A modular MATLAB starter project for learning point-mass trajectory simulation, parameter sweeps, environmental disturbances, Monte Carlo dispersion, basic proportional-navigation (PN) guidance, and a simple linear control analysis.

> **Scope and limitations:** This is an educational, simplified 2D/3-state model for learning simulation workflows. It is **not** a validated aerospace model, not suitable for real-world guidance or weapon design, and does not implement a true 3-DOF rigid-body model, 6-DOF dynamics, or a validated autopilot. Several features are deliberately simplified. Do not claim advanced capabilities until you implement, test, and understand them.

## Requirements

- MATLAB R2020b or newer recommended (uses `ode45`, tables, and plotting).
- No Aerospace Toolbox is required for the core project.
- Optional: Simulink for the block-diagram exercise in `simulink/README.md`.

## Quick start

1. Unzip the repository.
2. Open MATLAB and set the current folder to this repository.
3. Run:
   ```matlab
   run_demo
   ```
4. Or run individual scripts:
   ```matlab
   scripts/run_point_mass_demo
   scripts/run_parameter_sweep
   scripts/run_monte_carlo
   scripts/run_pn_demo
   scripts/run_control_analysis
   ```

Plots appear in MATLAB figure windows. Results are saved to `results/` by the scripts.

## Repository layout

- `run_demo.m` — runs the main demonstrations in sequence.
- `src/point_mass_rhs.m` — 2D point-mass equations with drag, thrust, and wind-relative velocity.
- `src/simulate_point_mass.m` — simulation wrapper around `ode45`.
- `src/default_params.m` — transparent, editable parameter set.
- `src/impact_metrics.m` — range, terminal-speed, and impact-angle metrics.
- `src/three_state_rhs.m` — illustrative 3-state extension with pitch-like state; **not a validated 3-DOF flight model**.
- `src/pn_guidance_demo.m` — standalone 2D PN kinematics demonstration against a moving target.
- `src/run_monte_carlo.m` — randomized parameter study and impact dispersion statistics.
- `src/run_control_analysis.m` — illustrative second-order transfer-function frequency-response analysis.
- `scripts/` — user-facing runnable examples.
- `tests/test_core.m` — lightweight numerical sanity checks.
- `docs/` — equations, assumptions, interpretation, and interview notes.

## Model overview

State vector for the point-mass model:
`y = [x; z; vx; vz; m]`

- `x`, `z`: position (m)
- `vx`, `vz`: inertial velocity components (m/s)
- `m`: mass (kg)

The model includes gravity, quadratic drag, a constant horizontal wind, and an optional constant thrust force. Drag uses air-relative velocity. The model stops when the body reaches ground after launch.

Equations:
- `v_air = [vx - wind_x; vz - wind_z]`
- `D = 0.5 * rho * Cd * A * |v_air| * v_air`
- `a = (T/m) * thrust_direction - D/m - [0; g]`

This is a deliberately simple point-mass model. It does not include a changing atmosphere, lift, rotating Earth, terrain, flexible dynamics, actuator limits, or validated propulsion.

## Important interpretation notes

- The vacuum analytic range comparison is included as a sanity check only; it assumes no drag, no wind, no thrust, and level launch/landing altitude.
- Monte Carlo outputs depend on the assumed distributions and parameters. CEP here is estimated as the median radial miss distance from the sample mean impact point, not a certified circular error probable metric.
- The PN example is a separate kinematic interception toy problem and is not integrated into the point-mass projectile model.
- The 3-state example is a pedagogical toy model with a pitch-like state and a restoring/damping term, not a physical rigid-body model.

## Suggested learning sequence

1. Run the baseline point-mass case and explain every state variable.
2. Disable drag and wind and compare range with `v0^2*sin(2*gamma0)/g`.
3. Sweep launch angle and explain why drag shifts the maximum-range angle.
4. Run Monte Carlo and inspect the effect of each uncertainty separately.
5. Run PN demo and explain line-of-sight rate and closing speed.
6. Run the control analysis and explain natural frequency, damping ratio, Bode magnitude, and phase.
7. Add a Simulink model manually if Simulink is installed; see `simulink/README.md`.

## Interview honesty checklist

Be ready to explain:
- What `ode45` does and why the model is an ODE.
- Why drag depends on air-relative velocity squared.
- Which parameters are randomized and what distribution is used.
- What the dispersion plot and reported statistics mean.
- Why the PN and point-mass demonstrations are separate.
- What assumptions make this model unrealistic.
