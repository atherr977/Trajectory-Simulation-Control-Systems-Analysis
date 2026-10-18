# Trajectory Simulation & Dispersion Analysis

An educational MATLAB project exploring point-mass trajectory modeling, numerical integration, parameter sensitivity, Monte Carlo dispersion analysis, proportional navigation, and control-system frequency response.

The project demonstrates how simulation can be used to study trajectory behavior, evaluate parameter variations, analyze uncertainty, and visualize dynamic-system performance.

## Features

- **Point-Mass Trajectory Simulation:** Simulates a two-dimensional trajectory using gravity, aerodynamic drag, and environmental wind.
- **Numerical Integration:** Uses MATLAB's `ode45` solver to integrate the equations of motion.
- **Parameter Sweep Analysis:** Evaluates how launch-angle variations affect range, terminal velocity, and impact angle.
- **Monte Carlo Simulation:** Randomizes selected model parameters to study variations in simulated impact range and terminal speed.
- **Proportional Navigation Toy Example:** Includes a separate, unvalidated planar kinematics example. Its numerical outputs are diagnostic only and must not be treated as evidence of guidance performance.
- **Control-System Frequency Response:** Analyzes an illustrative second-order system using magnitude and phase plots.
- **Result Export:** Saves selected CSV tables and PNG figures to `results/` for review and portfolio documentation.
- **Modular MATLAB Code:** Separates model equations, simulation functions, analysis scripts, and documentation.

## Technology Stack

- MATLAB
- MATLAB ODE Solver (`ode45`)
- MATLAB plotting and data analysis
- Numerical simulation
- Monte Carlo methods
- Classical control-system fundamentals

## Project Structure

```text
trajectory_dispersion_simulator/
├── run_demo.m
├── src/
│   ├── default_params.m
│   ├── point_mass_rhs.m
│   ├── simulate_point_mass.m
│   ├── impact_metrics.m
│   ├── three_state_rhs.m
│   ├── pn_guidance_demo.m
│   ├── run_monte_carlo.m
│   └── run_control_analysis.m
├── scripts/
│   ├── run_point_mass_demo.m
│   ├── run_parameter_sweep.m
│   ├── run_monte_carlo_demo.m
│   ├── run_pn_demo.m
│   └── run_control_analysis_demo.m
├── tests/
│   └── test_core.m
├── docs/
│   ├── model_equations.md
│   └── learning_and_interview_guide.md
├── simulink/
│   └── README.md
├── results/
│   └── .gitkeep
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- MATLAB R2020b or a compatible newer release is recommended.
- No Aerospace Toolbox is required for the core MATLAB examples.
- Simulink is optional and is needed only for the separate block-diagram exercise.

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/atherr977/Trajectory-Simulation-Control-Systems-Analysis.git
   ```

2. Open MATLAB.
3. Set the current folder to the cloned repository directory.
4. Run the main demonstration:

   ```matlab
   run_demo
   ```

### Run Individual Simulations

Run these scripts separately to explore specific project components:

| Script | Purpose |
|---|---|
| `scripts/run_point_mass_demo.m` | Simulates and plots the baseline trajectory |
| `scripts/run_parameter_sweep.m` | Studies the effect of launch angle on trajectory metrics |
| `scripts/run_monte_carlo_demo.m` | Runs randomized simulations and visualizes range variation |
| `scripts/run_pn_demo.m` | Compares simplified proportional-navigation cases |
| `scripts/run_control_analysis_demo.m` | Generates second-order frequency-response plots |

Each script bootstraps the `src/` path, so it can be run individually from the MATLAB editor. The baseline trajectory, parameter sweep, Monte Carlo histogram, and control-response figure are saved as PNG files in `results/`; the sweep and Monte Carlo data are also exported as CSV files. The separate PN toy example displays plots but is not included in the exported performance results.

## Model Overview

### 1. Point-Mass Trajectory Model

The primary model uses the state vector:

\[
\mathbf{y} = [x,\ z,\ v_x,\ v_z,\ m]^T
\]

where:

- \(x,z\) represent position.
- \(v_x,v_z\) represent velocity components.
- \(m\) represents mass.

The model considers gravity, quadratic aerodynamic drag, constant wind, and an optional constant thrust input.

The aerodynamic drag model is:

\[
\mathbf{D} =
\frac{1}{2}\rho C_D A
\|\mathbf{v}_{rel}\|\mathbf{v}_{rel}
\]

where \(\rho\) is air density, \(C_D\) is the drag coefficient, \(A\) is reference area, and \(\mathbf{v}_{rel}\) is velocity relative to the surrounding air.

The equations of motion are integrated numerically using `ode45`.

### 2. Parameter Sensitivity Analysis

The parameter-sweep script varies the launch angle and records:

- Simulated range
- Terminal speed
- Impact angle

The results are presented in a table and a range-versus-launch-angle plot. This provides a basic introduction to sensitivity analysis and parameter selection.

### 3. Monte Carlo Dispersion Analysis

The Monte Carlo module runs repeated simulations with randomized values for selected parameters, including horizontal wind, initial speed, launch angle, and drag coefficient. The default thrust is zero, so thrust-direction offset is not varied.

The analysis calculates:

- Mean simulated downrange range
- Standard deviation of range
- Mean terminal speed
- Median absolute deviation (MAD) of range, measured from the median

The output includes a range-distribution histogram and a CSV file with one impact range per run. Crossrange is not modeled, so the code does not generate a two-dimensional impact distribution. The reported MAD is a one-dimensional spread statistic, **not** circular error probable (CEP).

### 4. Proportional Navigation Demonstration

A separate planar kinematics example contains an interceptor and a moving target and compares a few navigation-constant settings. It is not integrated with the main point-mass model. **Important:** the current line-of-sight-rate calculation does not account for the complete relative motion, so the final-separation comparison is not a reliable guidance-performance result. The script labels its output as diagnostic only; do not use it to make claims about interception or guidance effectiveness.

### 5. Control-System Frequency Response

The control-analysis module evaluates an illustrative second-order transfer function and plots its magnitude and phase responses over a range of frequencies.

This provides practice interpreting frequency response, damping ratio, natural frequency, and Bode plots.

The example is not a designed or validated flight-control autopilot.

## Generated results

When the demos are run in MATLAB, the following artifacts are written under `results/`:

- `point_mass_trajectory.png` — baseline altitude versus downrange.
- `parameter_sweep.png` and `parameter_sweep.csv` — range sensitivity and tabulated sweep results.
- `monte_carlo_range_histogram.png` and `monte_carlo_ranges.csv` — one-dimensional range distribution and individual run values.
- `control_frequency_response.png` — illustrative second-order frequency response.

Generated PNG and CSV artifacts are not included in the source ZIP by default; run the scripts to reproduce them.

## Testing

A basic MATLAB unit-test file is provided at:

```text
tests/test_core.m
```

To run the tests, execute the following commands from the repository root:

```matlab
addpath('src');
results = runtests('tests/test_core.m');
disp(results);
```

The tests check the ideal vacuum-range sanity case, finite trajectory metrics, and the one-dimensional Monte Carlo spread metric (including that it is no longer exposed as a CEP field).

## Limitations and Assumptions

This repository is an educational simulation project rather than a validated aerospace engineering tool.

- The primary trajectory model is a simplified two-dimensional point-mass model.
- Air density and drag coefficient are treated as constant during each simulation.
- Mass is constant; propulsion depletion is not modeled.
- Lift, terrain, Earth rotation, and detailed aerodynamic effects are omitted.
- `three_state_rhs.m` is an illustrative three-state toy model, not a validated three-degree-of-freedom flight-dynamics model.
- The proportional-navigation example is separate from the main trajectory simulation and has a known kinematic inconsistency; its separation results are not validated.
- The control-system example does not implement a validated autopilot.
- A completed Simulink model, six-degree-of-freedom model, and hardware/software-in-the-loop simulation are not included.

## Future Improvements

Potential extensions include:

- Developing and validating a physically defined three-degree-of-freedom model.
- Extending the environmental model to include altitude-dependent atmospheric properties.
- Adding a properly defined crossrange state and documenting multidimensional uncertainty statistics only after implementing and verifying that state.
- Building a corresponding Simulink block diagram and comparing its outputs with MATLAB.
- Exploring linearization, stability analysis, and classical controller design.
- Adding documented verification cases and model-comparison tests.

## Learning Outcomes

This project provides practical exposure to:

- Formulating and numerically solving differential equations.
- Structuring MATLAB projects using reusable function files.
- Visualizing dynamic-system behavior.
- Conducting parameter sweeps and uncertainty studies.
- Interpreting simulation statistics and frequency-response plots.
- Documenting model assumptions, limitations, and test procedures.

## Disclaimer

This project is intended for educational purposes, numerical-methods practice, and introductory control-systems learning. Its simplified models have not been validated for real-world aerospace applications.

## Author

**Athar Ashraf War**

Electronics and Telecommunication Engineering  
Jadavpur University

[GitHub](https://github.com/atherr977)
