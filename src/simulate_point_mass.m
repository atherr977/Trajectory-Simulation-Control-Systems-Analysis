function sim = simulate_point_mass(p)
%SIMULATE_POINT_MASS Integrate a 2D point-mass trajectory using MATLAB ODE solvers.
%   Supports 'ode45' (default), 'ode23', and 'ode113', plus optional
%   altitude-dependent ISA atmosphere density via p.atmosphereModel = 'isa'.

validateattributes(p.mass0, {'numeric'}, {'scalar', 'positive', 'finite'});
validateattributes(p.v0, {'numeric'}, {'scalar', 'nonnegative', 'finite'});
validateattributes(p.g, {'numeric'}, {'scalar', 'positive', 'finite'});
validateattributes(p.Cd, {'numeric'}, {'scalar', 'nonnegative', 'finite'});
validateattributes(p.area, {'numeric'}, {'scalar', 'nonnegative', 'finite'});
validateattributes(p.rho, {'numeric'}, {'scalar', 'nonnegative', 'finite'});
validateattributes(p.tMax, {'numeric'}, {'scalar', 'positive', 'finite'});
validateattributes(p.maxStep, {'numeric'}, {'scalar', 'positive', 'finite'});

solverName = 'ode45';
if isfield(p, 'solver') && ~isempty(p.solver)
    solverName = lower(char(p.solver));
end
relTol = 1e-7;
if isfield(p, 'relTol') && ~isempty(p.relTol), relTol = p.relTol; end
absTol = 1e-9;
if isfield(p, 'absTol') && ~isempty(p.absTol), absTol = p.absTol; end

switch solverName
    case 'ode45'
        solverFn = @ode45;
    case 'ode23'
        solverFn = @ode23;
    case 'ode113'
        solverFn = @ode113;
    otherwise
        error('Unsupported solver: %s. Use ode45, ode23, or ode113.', solverName);
end

v0x = p.v0 * cosd(p.launchAngleDeg);
v0z = p.v0 * sind(p.launchAngleDeg);
y0 = [0; 0; v0x; v0z; p.mass0];
opts = odeset('RelTol', relTol, 'AbsTol', absTol, 'MaxStep', p.maxStep, ...
    'Events', @ground_event);

tStart = tic;
sol = solverFn(@(t, y) point_mass_rhs(t, y, p), [0 p.tMax], y0, opts);
elapsed_s = toc(tStart);

t = sol.x(:);
y = sol.y.';

n = numel(t);
ax = zeros(n, 1);
az = zeros(n, 1);
rhoHist = zeros(n, 1);
tempHist = zeros(n, 1);
speedSoundHist = zeros(n, 1);
useISA = isfield(p, 'atmosphereModel') && strcmpi(p.atmosphereModel, 'isa') && p.rho > 0;

for k = 1:n
    dy = point_mass_rhs(t(k), y(k, :).', p);
    ax(k) = dy(3);
    az(k) = dy(4);
    if useISA
        atm = isa_atmosphere(y(k, 2), p.rho);
        rhoHist(k) = atm.rho_kg_m3;
        tempHist(k) = atm.temp_K;
        speedSoundHist(k) = atm.a_mps;
    else
        rhoHist(k) = p.rho;
        tempHist(k) = 288.15;
        speedSoundHist(k) = 340.294;
    end
end

sim.t = t;
sim.x = y(:, 1);
sim.z = y(:, 2);
sim.vx = y(:, 3);
sim.vz = y(:, 4);
sim.mass = y(:, 5);
sim.speed = hypot(sim.vx, sim.vz);
sim.ax = ax;
sim.az = az;
sim.accel = hypot(ax, az);
sim.rho = rhoHist;
sim.temp_K = tempHist;
sim.mach = hypot(sim.vx - p.windX, sim.vz - p.windZ) ./ speedSoundHist;
sim.solver = solverName;
sim.elapsed_s = elapsed_s;
sim.numSteps = n;
if isfield(sol, 'stats') && isfield(sol.stats, 'nfevals')
    sim.nfev = sol.stats.nfevals;
else
    sim.nfev = NaN;
end
sim.impacted = ~isempty(sol.te);
sim.p = p;

[maxAlt, idxApogee] = max(sim.z);
sim.maxAltitude_m = maxAlt;
sim.apogeeX_m = sim.x(idxApogee);
sim.apogeeTime_s = sim.t(idxApogee);

    function [value, isterminal, direction] = ground_event(te, state)
        % Terminate on downward crossing of z = 0 after leaving launch time.
        % Using time guard instead of x==0 fixes vertical (90 deg) launches.
        if te < 1e-6 && state(2) <= 1e-9
            value = 1;
        else
            value = state(2);
        end
        isterminal = 1;
        direction = -1;
    end
end
