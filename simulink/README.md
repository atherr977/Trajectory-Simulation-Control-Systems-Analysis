# Optional Simulink exercise

No `.slx` file is included because a Simulink model should be created and verified in MATLAB/Simulink rather than fabricated as an untested binary.

If Simulink is installed:
1. Create a new model.
2. Use Integrator blocks for `x`, `z`, `vx`, and `vz`.
3. Implement the equations documented in `../docs/model_equations.md` using Sum, Gain, Product, and Math Function blocks.
4. Use a MATLAB Function block if preferred, calling an equation function with compatible inputs.
5. Compare its output against `simulate_point_mass` for the same initial conditions.
6. Document solver settings and maximum absolute trajectory difference.

Do not claim MATLAB/Simulink parity until you have run and compared both versions.
