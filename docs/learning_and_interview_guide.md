# Learning and interview guide

## Explain the workflow
1. Define a state vector.
2. Express the physics as first-order differential equations.
3. Numerically integrate with `ode45`.
4. Calculate performance metrics from the final state.
5. Sweep parameters and compare outputs.
6. Randomize uncertain inputs for a Monte Carlo study.
7. Plot results and discuss assumptions.

## Interview questions
**Why use `ode45`?** It is an adaptive-step Runge–Kutta ODE solver useful for non-stiff initial-value problems.

**Why does drag depend on speed squared?** Aerodynamic drag is commonly approximated as proportional to dynamic pressure, `0.5*rho*v^2`, times reference area and drag coefficient. The vector implementation preserves the direction opposing relative airflow.

**What does a parameter sweep show?** It reveals how an output such as range changes when one input (here launch angle) is varied while other inputs are held constant.

**What is Monte Carlo analysis?** Repeated simulation with randomized uncertain inputs estimates a distribution of outcomes rather than a single nominal result.

**What is CEP in this repository?** It is a rough median radial distance from the sample mean impact point. The example has no crossrange uncertainty, so this number should not be described as realistic 2D dispersion.

**What is proportional navigation?** A family of guidance laws that command turning based on line-of-sight angular rate and closing speed. This repository's example is simplified and should be treated as a conceptual demonstration only.

**Does this implement a real 3-DOF model?** No. The core is a 2D point-mass model. The three-state file is an illustrative toy model. A real 3-DOF model needs a carefully defined coordinate system, attitude/flight-path states, aerodynamic moments/forces, and validation.

**Does this implement an autopilot or HIL/SIL?** No. It only includes a generic second-order frequency-response example. HIL/SIL and validated autopilot design are future extensions.

## What to improve next
- Add a genuine crossrange state and lateral wind.
- Replace constant density with an atmosphere model.
- Define a documented 3-DOF coordinate system and validated aerodynamic coefficients.
- Add model verification against reference cases.
- Build a Simulink block diagram that matches the MATLAB equations.
