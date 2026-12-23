function atm = isa_atmosphere(altitude_m, seaLevelRho)
%ISA_ATMOSPHERE Standard atmosphere properties (0 to 84.852 km, geometric approx.).
%   Uses the U.S. Standard Atmosphere 1976 layers (troposphere, tropopause,
%   lower/upper stratosphere, stratopause, mesosphere) with geopotential
%   altitude correction.
%
%   Inputs:
%     altitude_m  - Altitude above sea level in meters (clamped >= 0).
%     seaLevelRho - Optional override for sea-level density (kg/m^3).
%                   Defaults to 1.225 kg/m^3.
%
%   Output struct fields:
%     rho_kg_m3   - Air density (kg/m^3)
%     temp_K      - Static temperature (K)
%     pressure_Pa - Static pressure (Pa)
%     a_mps       - Speed of sound (m/s)
%
%   Reference: U.S. Standard Atmosphere, 1976 (NASA-TM-X-74335).

if nargin < 2 || isempty(seaLevelRho)
    seaLevelRho = 1.225;
end

g0 = 9.80665;       % Standard gravity (m/s^2)
R = 287.05287;      % Specific gas constant for dry air (J/(kg*K))
gamma = 1.4;        % Ratio of specific heats for dry air
rEarth = 6356766.0; % Effective Earth radius for geopotential altitude (m)

% Layer base tables: [h_b (m), T_b (K), L_b (K/m), P_b (Pa)]
h_b = [0, 11000, 20000, 32000, 47000, 51000, 71000];
T_b = [288.15, 216.65, 216.65, 228.65, 270.65, 270.65, 214.65];
L_b = [-0.0065, 0.0, 0.0010, 0.0028, 0.0, -0.0028, -0.0020];
P_b = [101325.0, 22632.06, 5474.889, 868.0187, 110.9063, 66.93887, 3.956420];

z = max(0.0, double(altitude_m));
h = (rEarth .* z) ./ (rEarth + z); % Geopotential altitude (m)
h = min(h, 84852.0);

temp = zeros(size(h));
pres = zeros(size(h));

for i = 1:numel(h)
    idx = find(h(i) >= h_b, 1, 'last');
    dh = h(i) - h_b(idx);
    if abs(L_b(idx)) < 1e-12
        temp(i) = T_b(idx);
        pres(i) = P_b(idx) * exp(-g0 * dh / (R * T_b(idx)));
    else
        temp(i) = T_b(idx) + L_b(idx) * dh;
        pres(i) = P_b(idx) * (temp(i) / T_b(idx))^(-g0 / (R * L_b(idx)));
    end
end

rhoScale = seaLevelRho / 1.225;
atm.temp_K = temp;
atm.pressure_Pa = pres;
atm.rho_kg_m3 = (pres ./ (R .* temp)) .* rhoScale;
atm.a_mps = sqrt(gamma .* R .* temp);
end
