import { MathTex } from '../components/MathTex';

export function DocsView() {
  return (
    <div className="space-y-6">
      <div className="panel p-6">
        <h2 className="text-xl font-semibold text-slate-100">
          Technical Documentation &amp; Mathematical Reference
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400">
          Complete engineering documentation for the Trajectory Simulation &amp; Dispersion Analysis
          platform — developed as a 4th-year B.E. project in Electronics and Telecommunication
          Engineering, Jadavpur University.
        </p>
      </div>

      {/* System Architecture */}
      <div className="panel space-y-4 p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
          1. System Architecture
        </h3>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-[10px] uppercase tracking-wider text-cyan-400">Frontend Layer</div>
            <div className="mt-1 text-sm font-semibold text-slate-100">React 19 + TypeScript + Plotly</div>
            <p className="mt-1 text-xs text-slate-400">
              Interactive parameter controls, real-time HTML5 Canvas trajectory playback, Plotly
              scientific plots, KaTeX equations, and CSV/PNG exports.
            </p>
          </div>
          <div className="rounded border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-[10px] uppercase tracking-wider text-emerald-400">API / Solver Bridge</div>
            <div className="mt-1 text-sm font-semibold text-slate-100">FastAPI + SciPy / NumPy Mirror</div>
            <p className="mt-1 text-xs text-slate-400">
              Non-blocking async endpoints executing real numerical ODE integration (RK45, RK23,
              DOP853, Radau) with strict input validation and transparent engine reporting.
            </p>
          </div>
          <div className="rounded border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-[10px] uppercase tracking-wider text-amber-400">Reference MATLAB Codebase</div>
            <div className="mt-1 text-sm font-semibold text-slate-100">src/*.m + scripts/*.m + tests/</div>
            <p className="mt-1 text-xs text-slate-400">
              Pure MATLAB R2020b+ implementation requiring no toolboxes. Implements identical physics,
              ISA 1976 atmosphere, solver comparisons, Monte Carlo, control, and PN demos.
            </p>
          </div>
        </div>
      </div>

      {/* Governing Equations */}
      <div className="panel space-y-4 p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
          2. Governing Equations
        </h3>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2 rounded border border-slate-800 bg-slate-950/50 p-4">
            <h4 className="text-xs font-semibold text-slate-200">Point-Mass Translational Dynamics</h4>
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

          <div className="space-y-2 rounded border border-slate-800 bg-slate-950/50 p-4">
            <h4 className="text-xs font-semibold text-slate-200">Vacuum Analytical Reference</h4>
            <MathTex
              display
              tex="R = \frac{v_0^2 \sin(2\gamma_0)}{g}, \qquad z_{\max} = \frac{(v_0\sin\gamma_0)^2}{2g}, \qquad t_f = \frac{2 v_0 \sin\gamma_0}{g}"
            />
            <h4 className="pt-2 text-xs font-semibold text-slate-200">Second-Order Control Example</h4>
            <MathTex
              display
              tex="H(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}, \qquad M_p = 100\,e^{-\pi\zeta/\sqrt{1-\zeta^2}}"
            />
          </div>

          <div className="space-y-2 rounded border border-slate-800 bg-slate-950/50 p-4 lg:col-span-2">
            <h4 className="text-xs font-semibold text-slate-200">Proportional Navigation Kinematic Correction</h4>
            <p className="text-xs text-slate-400">
              In planar coordinates with relative position <MathTex tex="r_x = x_t - x_m,\ r_y = y_t - y_m" />,
              the line-of-sight angle is <MathTex tex="\lambda = \operatorname{atan2}(r_y, r_x)" />.
              Differentiating with respect to time yields the exact LOS rate:
            </p>
            <MathTex
              display
              tex="\dot{\lambda} = \frac{r_x (v_{ty} - v_{my}) - r_y (v_{tx} - v_{mx})}{r_x^2 + r_y^2}, \qquad V_c = -\frac{r_x (v_{tx}-v_{mx}) + r_y (v_{ty}-v_{my})}{\sqrt{r_x^2 + r_y^2}}, \qquad a_{\text{cmd}} = N\,V_c\,\dot{\lambda}"
            />
            <p className="text-xs text-amber-300">
              The legacy repository equation omitted <MathTex tex="v_{mx}, v_{my}" /> from the numerator of{' '}
              <MathTex tex="\dot{\lambda}" />, breaking collision-triangle convergence. Both modes are
              exposed in the PN module for transparent academic comparison.
            </p>
          </div>
        </div>
      </div>

      {/* Parameters & Units Table */}
      <div className="panel overflow-hidden">
        <div className="border-b border-slate-800/80 px-4 py-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            3. Parameter Reference &amp; SI Units
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2">Parameter</th>
                <th className="px-4 py-2">Symbol</th>
                <th className="px-4 py-2">Default</th>
                <th className="px-4 py-2">Unit</th>
                <th className="px-4 py-2">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-[11px]">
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
                <tr key={p} className="hover:bg-slate-800/30">
                  <td className="px-4 py-2 font-mono text-cyan-300">{p}</td>
                  <td className="px-4 py-2 font-mono text-slate-300">{sym}</td>
                  <td className="px-4 py-2 font-mono text-slate-200">{def}</td>
                  <td className="px-4 py-2 font-mono text-slate-400">{unit}</td>
                  <td className="px-4 py-2 text-slate-400">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assumptions, Limitations, and Execution */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel space-y-2.5 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
            4. Assumptions &amp; Limitations
          </h3>
          <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-400">
            <li>2D planar point-mass model: no lateral/crossrange state, no lift, no pitch/yaw moments.</li>
            <li>Monte Carlo spread (<span className="font-mono">rangeMAD_m</span>) is 1D only — NOT 2D CEP.</li>
            <li>Mass is constant; propulsion burn-time and propellant depletion are not modeled.</li>
            <li>Flat, non-rotating Earth (no Coriolis or curvature effects); constant gravity g.</li>
            <li>Control systems module is an illustrative 2nd-order transfer function, not a validated autopilot.</li>
            <li>MATLAB is not installed in this runtime; web UI runs a verified Python/SciPy numerical mirror.</li>
          </ul>
        </div>

        <div className="panel space-y-2.5 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            5. Running Locally &amp; Verification
          </h3>
          <div className="space-y-2 rounded border border-slate-800 bg-slate-950/70 p-3 font-mono text-[11px] text-slate-300">
            <div className="text-slate-500"># Backend API (FastAPI + SciPy)</div>
            <div>python -m uvicorn backend.main:app --reload --port 8000</div>
            <div className="pt-1 text-slate-500"># Backend Mathematical Verification Tests</div>
            <div>python -m unittest backend.test_backend -v</div>
            <div className="pt-1 text-slate-500"># Frontend Dashboard (Vite + React)</div>
            <div>cd frontend &amp;&amp; npm run dev</div>
            <div className="pt-1 text-slate-500"># Native MATLAB (when installed)</div>
            <div>addpath('src'); disp(runtests('tests/test_core.m'));</div>
          </div>
        </div>
      </div>
    </div>
  );
}
