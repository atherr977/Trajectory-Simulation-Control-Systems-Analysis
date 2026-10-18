% RUN_DEMO Run the main educational examples.
clear; clc; close all;
projectRoot = fileparts(mfilename('fullpath'));
addpath(fullfile(projectRoot,'src'));
addpath(fullfile(projectRoot,'scripts'));

fprintf('\n=== Point-mass trajectory ===\n');
run(fullfile(projectRoot,'scripts','run_point_mass_demo.m'));
fprintf('\n=== Launch-angle parameter sweep ===\n');
run(fullfile(projectRoot,'scripts','run_parameter_sweep.m'));
fprintf('\n=== Monte Carlo dispersion ===\n');
run(fullfile(projectRoot,'scripts','run_monte_carlo_demo.m'));
fprintf('\n=== Proportional Navigation toy example ===\n');
run(fullfile(projectRoot,'scripts','run_pn_demo.m'));
fprintf('\n=== Linear control analysis ===\n');
run(fullfile(projectRoot,'scripts','run_control_analysis_demo.m'));
