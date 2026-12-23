# Model equations and assumptions

## Point-mass state
`y = [x, z, vx, vz, m]^T`. Position and velocity are in the 2D inertial plane; mass is constant (`dm/dt = 0`).

## Translational equations
Let `v_rel = [vx - windX, vz - windZ]^T`. Quadratic aerodynamic drag is:

`D = 0.5 * rho(z) * Cd * A * ||v_rel|| * v_rel`

Then:
- `x_dot = vx`, `z_dot = vz`
- `[vx_dot, vz_dot]^T = (T/m) * [cos(alpha), sin(alpha)]^T - D/m - [0, g]^T`
- `m_dot = 0`

where `alpha = launchAngleDeg + thrustAngleOffsetDeg` is fixed in the inertial frame when thrust `T > 0`.

## Atmosphere models
- **`constant` (default):** Fixed air density `rho(z) = p.rho` (default `1.225 kg/m^3`).
- **`isa`:** U.S. Standard Atmosphere 1976 layer model (0–84.852 km) using geopotential altitude `h = rE*z/(rE+z)` for temperature `T(h)`, pressure `P(h)`, density `rho = P/(R*T)`, and speed of sound `a = sqrt(gamma*R*T)`.

## Vacuum analytical checks
With `Cd = 0` or `rho = 0` and zero wind/thrust:
- Range: `R = v0^2 * sin(2 * gamma0) / g`
- Maximum altitude: `z_max = (v0 * sin(gamma0))^2 / (2 * g)`
- Flight time: `t_f = 2 * v0 * sin(gamma0) / g`
- Impact angle: `-gamma0`, impact speed: `v0`

## Proportional navigation planar kinematics
With relative position `rx = xt - xm`, `ry = yt - ym` and relative velocity `vrx = vtx - vmx`, `vry = vty - vmy`:
- Corrected LOS rate: `lambdaDot = (rx * vry - ry * vrx) / (rx^2 + ry^2)`
- Closing velocity: `Vc = -(rx * vrx + ry * vry) / sqrt(rx^2 + ry^2)`
- Commanded lateral acceleration: `aCmd = N * max(Vc, 0) * lambdaDot`, saturated at `±25 g`.
- Legacy diagnostic mode omits `vmx, vmy` from `lambdaDot` and is retained strictly for comparison with the original unvalidated code.

## Simplifications & limitations
- No lift, Earth rotation, terrain, or sensor models.
- Constant mass; no burn-time or propellant depletion model.
- No crossrange dynamics in the point-mass model; Monte Carlo dispersion is strictly one-dimensional (`rangeMAD_m` is NOT 2D CEP).
- `three_state_rhs.m` is an illustrative three-state toy model unused by the main simulation.
- Second-order control analysis (`run_control_analysis.m`) is illustrative, not a validated autopilot.
- PN demonstration is decoupled from the main point-mass trajectory model.
