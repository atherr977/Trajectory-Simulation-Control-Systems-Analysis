function p = default_params()
%DEFAULT_PARAMS Transparent educational parameters (SI units).
p.g = 9.80665;               % gravity (m/s^2)
p.rho = 1.225;               % sea-level / constant air density (kg/m^3)
p.Cd = 0.35;                 % illustrative drag coefficient
p.area = 0.012;              % reference area (m^2)
p.mass0 = 2.0;               % initial mass (kg)
p.v0 = 120.0;                % initial speed (m/s)
p.launchAngleDeg = 42.0;     % launch angle above horizontal (deg)
p.windX = 0.0;               % horizontal wind (m/s)
p.windZ = 0.0;               % vertical wind (m/s)
p.thrust = 0.0;              % constant thrust magnitude (N); default off
p.thrustAngleOffsetDeg = 0.0;% offset from launch angle when thrust > 0 (deg)
p.tMax = 60.0;               % integration limit (s)
p.maxStep = 0.02;            % maximum integration step (s)

% Optional model & solver configuration (backwards-compatible defaults)
p.atmosphereModel = 'constant'; % 'constant' or 'isa'
p.solver = 'ode45';             % 'ode45', 'ode23', or 'ode113'
p.relTol = 1e-7;                % ODE relative tolerance
p.absTol = 1e-9;                % ODE absolute tolerance
end
