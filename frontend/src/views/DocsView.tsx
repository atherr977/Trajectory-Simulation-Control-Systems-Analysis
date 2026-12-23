import { MathTex } from '../components/MathTex';

export function DocsView() {
  return (
    <div className="space-y-6">
      <div className="panel p-6">
        <h2 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Technical Documentation &amp; Mathematical Reference
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Engineering reference for the Trajectory Simulation &amp; Dispersion Analysis platform —
          developed as a 4th-year B.E. project in Electronics and Telecommunication Engineering,
          Jadavpur University.
        </p>
      </div>

      {/* System Architecture */}
      <div className="panel space-y-4 p-5">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          1. System Architecture
        </h3>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              tag: 'Frontend Layer',
              color: 'var(--accent)',
              title: 'React 19 + TypeScript + Plotly',
              desc: 'Interactive parameter controls, animated HTML5 Canvas trajectory playback, Plotly scientific plots, KaTeX equations, and CSV/PNG exports.',
            },
            {
              tag: 'API / Solver Bridge',
              color: 'var(--teal)',
              title: 'FastAPI + SciPy / NumPy Mirror',
              desc: 'Non-blocking async endpoints executing real numerical ODE integration (RK45, RK23, DOP853, Radau) with strict input validation and transparent engine reporting.',
            },
            {
              tag: 'Reference MATLAB Codebase',
              color: 'var(--amber)',
              title: 'src/*.m + scripts/*.m + tests/',
              desc: 'Pure MATLAB R2020b+ implementation requiring no toolboxes. Implements identical physics, ISA 1976 atmosphere, solver comparisons, Monte Carlo, control, and PN demos.',
            },
          ].map((item) => (
            <div
              key={item.tag}
              className="rounded-lg border p-4"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-inset)' }}
            >
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: item.color }}>
                {item.tag}
              </div>
              <div className="mt-1 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {item.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Governing Equations */}
      <div className="panel space-y-4 p-5">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          2. Governing Equations
        </h3>
        <div className="grid gap-4 lg:grid-cols-2">
          <div
            className="space-y-2 rounded-lg border p-4"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-inset)' }}
          >
            <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Point-Mass Translational Dynamics
            </h4>
            <MathTex
              display
              tex="\mathbf{y} = [x,\ z,\ v_x,\ v_z,\ m]^T, \qquad \mathbf{v}_{\text{rel}} = [v_x - w_x,\ v_z - w_z]^T"
            />
            <MathTex
              display
              tex="\mathbf{D} = \frac{1}{2}\,\rho(z)\,C_D\,A\,\|\mathbf{v}_{\text{rel}}\|\,\mathbf{v}_{\text{rel}}"
            />
            <MathTex
              display
              tex="\begin{bmatrix}\dot{v}_x \\ \dot{v}_z\end{bmatrix} = \frac{T}{m}\begin{bmatrix}\cos\alpha \\ \sin\alpha\end{bmatrix} - \frac{\mathbf{D}}{m} - \begin{bmatrix}0 \\ g\end{bmatrix}, \qquad \dot{m} = 0"
            />
          </div>

          <div
            className="space-y-2 rounded-lg border p-4"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-inset)' }}
          >
            <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Vacuum Analytical Reference
            </h4>
            <MathTex
              display
              tex="R = \frac{v_0^2 \sin(2\gamma_0)}{g}, \qquad z_{\max} = \frac{(v_0\sin\gamma_0)^2}{2g}, \qquad t_f = \frac{2 v_0 \sin\gamma_0}{g}"
            />
            <h4 className="pt-2 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Second-Order Control Example
            </h4>
            <MathTex
              display
              tex="H(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}, \qquad M_p = 100\,e^{-\pi\zeta/\sqrt{1-\zeta^2}}"
            />
          </div>

          <div
            className="space-y-2 rounded-lg border p-4 lg:col-span-2"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-inset)' }}
          >
            <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Proportional Navigation Kinematic Correction
            </h4>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              In planar coordinates with relative position <MathTex tex="r_x = x_t - x_m,\ r_y = y_t - y_m" />,
              the line-of-sight angle is <MathTex tex="\lambda = \operatorname{atan2}(r_y, r_x)" />.
              Differentiating with respect to time yields the exact LOS rate:
            </p>
            <MathTex
              display
              tex="\dot{\lambda} = \frac{r_x (v_{ty} - v_{my}) - r_y (v_{tx} - v_{mx})}{r_x^2 + r_y^2}, \qquad V_c = -\frac{r_x (v_{tx}-v_{mx}) + r_y (v_{ty}-v_{my})}{\sqrt{r_x^2 + r_y^2}}, \qquad a_{\text{cmd}} = N\,V_c\,\dot{\lambda}"
            />
            <p className="text-xs" style={{ color: 'var(--amber)' }}>
              The legacy repository equation omitted <MathTex tex="v_{mx}, v_{my}" /> from the numerator of{' '}
              <MathTex tex="\dot{\lambda}" />, breaking collision-triangle convergence. Both modes are
              available in the PN module for transparent comparison.
            </p>
          </div>
        </div>
      </div>

      {/* Parameters Table */}
      <div className="panel overflow-hidden">
        <div className="border-b px-4 py-3" style={{ borderColor: 'var(--border-color)' }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            3. Parameter Reference &amp; SI Units
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead
              className="border-b text-[11px]"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-inset)',
                color: 'var(--text-muted)',
              }}
            >
              <tr>
                <th className="px-4 py-2 font-medium">Parameter</th>
                <th className="px-4 py-2 font-medium">Symbol</th>
                <th className="px-4 py-2 font-medium">Default</th>
                <th className="px-4 py-2 font-medium">Unit</th>
                <th className="px-4 py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="text-[11px]">
              {[
                ['v0', 'v₀', '120.0', 'm/s', 'Initial launch speed magnitude'],
                ['launchAngleDeg', 'γ₀', '42.0', 'deg', 'Initial elevation angle above horizontal'],
                ['mass0', 'm', '2.0', 'kg', 'Constant point mass (no fuel burn)'],
                ['Cd', 'C_D', '0.35', '-', 'Constant aerodynamic drag coefficient'],
                ['area', 'A', '0.012', 'm²', 'Reference cross-sectional area'],
                ['rho', 'ρ₀', '1.225', 'kg/m³', 'Constant or sea-level reference air density'],
                ['g', 'g', '9.80665', 'm/s²', 'Standard gravitational acceleration'],
                ['windX, windZ', 'w_x, w_z', '0.0, 0.0', 'm/s', 'Constant background wind components'],
                ['thrust', 'T', '0.0', 'N', 'Optional constant thrust along fixed launch angle + offset'],
                ['atmosphereModel', '—', 'constant', 'enum', 'Constant density or U.S. Standard Atmosphere 1976'],
              ].map(([p, sym, def, unit, desc]) => (
                <tr
                  key={p}
                  className="border-b last:border-b-0 transition hover:bg-slate-500/5"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <td className="px-4 py-2 font-mono" style={{ color: 'var(--accent)' }}>
                    {p}
                  </td>
                  <td className="px-4 py-2 font-mono" style={{ color: 'var(--text-primary)' }}>
                    {sym}
                  </td>
                  <td className="px-4 py-2 font-mono" style={{ color: 'var(--text-primary)' }}>
                    {def}
                  </td>
                  <td className="px-4 py-2 font-mono" style={{ color: 'var(--text-muted)' }}>
                    {unit}
                  </td>
                  <td className="px-4 py-2" style={{ color: 'var(--text-secondary)' }}>
                    {desc}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assumptions & Run commands */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel space-y-2.5 p-5">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            4. Assumptions &amp; Limitations
          </h3>
          <ul className="list-disc space-y-1.5 pl-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <li>2D planar point-mass model: no lateral/crossrange state, no lift, no pitch/yaw moments.</li>
            <li>Monte Carlo spread (<span className="font-mono">rangeMAD_m</span>) is 1D only — NOT 2D CEP.</li>
            <li>Mass is constant; propulsion burn-time and propellant depletion are not modeled.</li>
            <li>Flat, non-rotating Earth (no Coriolis or curvature effects); constant gravity g.</li>
            <li>Control systems module is an illustrative 2nd-order transfer function, not a validated autopilot.</li>
            <li>Web UI runs a verified Python/SciPy numerical mirror matching the MATLAB source equations.</li>
          </ul>
        </div>

        <div className="panel space-y-2.5 p-5">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            5. Running Locally &amp; Verification
          </h3>
          <div
            className="space-y-1.5 rounded-lg border p-3.5 font-mono text-[11px]"
            style={{
              borderColor: 'var(--border-color)',
              backgroundColor: 'var(--bg-inset)',
              color: 'var(--text-primary)',
            }}
          >
            <div style={{ color: 'var(--text-muted)' }}># Backend API (FastAPI + SciPy)</div>
            <div>python -m uvicorn backend.main:app --reload --port 8000</div>
            <div className="pt-1" style={{ color: 'var(--text-muted)' }}># Backend Mathematical Tests</div>
            <div>python -m unittest backend.test_backend -v</div>
            <div className="pt-1" style={{ color: 'var(--text-muted)' }}># Frontend Dashboard (Vite + React)</div>
            <div>cd frontend &amp;&amp; npm run dev</div>
            <div className="pt-1" style={{ color: 'var(--text-muted)' }}># Native MATLAB (when installed)</div>
            <div>addpath('src'); disp(runtests('tests/test_core.m'));</div>
          </div>
        </div>
      </div>
    </div>
  );
}
