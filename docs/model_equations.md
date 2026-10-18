# Model equations and assumptions

## Point-mass state
`y = [x, z, vx, vz, m]^T`. Position and velocity are in the inertial plane; mass is constant in this starter model.

## Translational equations
Let `v_rel = [vx - wind_x, vz - wind_z]^T`. Quadratic drag is
`D = (1/2) rho Cd A ||v_rel|| v_rel`.
Then
`x_dot = vx`, `z_dot = vz`,
`[vx_dot, vz_dot]^T = T/m [cos(alpha), sin(alpha)]^T - D/m - [0,g]^T`.

For the default baseline, thrust is zero. `thrustAngleOffsetDeg` changes the thrust direction only when thrust is nonzero. These values are generic teaching parameters, not real vehicle data.

## Vacuum range sanity check
With no drag or wind and equal launch/landing altitude, the ideal range is `R = v0^2 sin(2 gamma0)/g`. This is used to check the integrator, not to predict a real trajectory.

## Simplifications
- Constant air density and drag coefficient.
- Constant mass; no burn-time or propellant depletion model.
- No lift, Earth rotation, terrain, or sensor models.
- No crossrange dynamics in the point-mass model; Monte Carlo dispersion is therefore one-dimensional.
- The Monte Carlo `rangeMAD_m` output is the median absolute deviation of downrange range from its median. It is not a two-dimensional circular error probable (CEP).
- The `three_state_rhs` function is only a toy example and is not used by the main trajectory simulation.
- PN is a separate planar kinematics example, not a physical flight-control implementation. Its current line-of-sight-rate calculation omits part of the relative-motion contribution, so its final-separation comparisons are not valid guidance-performance evidence.
