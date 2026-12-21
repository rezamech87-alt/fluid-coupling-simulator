import { MODEL } from '../data/fludexData.js';

/**
 * Operating scenarios A–G. Each scenario sets commands on the physics model and may run a short
 * scripted timeline (load ramps, blocking, thermal time compression). All timing is in simulation time.
 */
export function createScenarios(physics, hooks = {}) {
  const P = physics;
  let active = null;

  const defs = {
    A: {
      init() { P.reset(); P.st.loadPct = 100; P.st.J2 = MODEL.J2default; P.st.fillSet = 0.8; P.st.fill = 0.8; P.st.nSet = MODEL.n_N; },
    },
    B: {
      init() { P.reset(); Object.assign(P.st, { loadPct: 85, J2: 45, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N }); },
      events: [[0.6, () => { P.start(); hooks.onStart?.(); }]],
    },
    C: {
      init() { P.reset(); Object.assign(P.st, { loadPct: 100, J2: MODEL.J2default, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N }); P.settle(); },
    },
    D: {
      init() { P.reset(); Object.assign(P.st, { loadPct: 100, J2: MODEL.J2default, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N }); P.settle(); },
      ramp: [[1.0, 5.0, 100, 170]],
    },
    E: {
      init() {
        P.reset(); Object.assign(P.st, { loadPct: 100, J2: MODEL.J2default, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N });
        P.settle(); P.st.monitoring = true; P.st.thermalScale = 3;
      },
      events: [[2.0, () => { P.st.blocked = true; }]],
    },
    F: {
      init() { P.reset(); Object.assign(P.st, { loadPct: 85, J2: 45, fillSet: 0.75, fill: 0.75, nSet: MODEL.n_N }); },
      events: [[0.6, () => { P.start(); hooks.onStart?.(); }]],
    },
    G: {
      init() {
        P.reset(); Object.assign(P.st, { loadPct: 100, J2: MODEL.J2default, fillSet: 0.8, fill: 0.8, nSet: MODEL.n_N });
        P.settle(); P.st.thermalScale = 6; P.st.monitoring = false;
      },
      events: [[1.5, () => { P.st.blocked = true; }]],
    },
  };

  function run(id) {
    const d = defs[id];
    if (!d) return;
    d.init();
    active = { id, t0: P.st.t, fired: new Set() };
    hooks.onScenario?.(id);
  }

  function step() {
    if (!active) return;
    const d = defs[active.id];
    const t = P.st.t - active.t0;
    for (const [i, [te, fn]] of (d.events || []).entries()) {
      if (t >= te && !active.fired.has(i)) { active.fired.add(i); fn(); }
    }
    for (const [t0, t1, a, b] of d.ramp || []) {
      if (t >= t0 && t <= t1 + 0.05) P.st.loadPct = a + (b - a) * Math.min(1, (t - t0) / (t1 - t0));
    }
  }
  function clear() { active = null; }

  return { run, step, clear, get active() { return active?.id || null; } };
}
