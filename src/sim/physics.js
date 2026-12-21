import { MODEL, TN, COUPLING_TYPES } from '../data/fludexData.js';

/**
 * Educational two-inertia drive model:  motor ─ pump (J1)  ≈≈ oil ≈≈  turbine ─ load (J2).
 *
 *   J1·dω1/dt = T_motor(ω1) − T_c − T_bearing
 *   J2·dω2/dt = T_c − T_load(ω2)
 *   T_c = K · f(FG) · ω_max² · λ(s),  λ(s) = 1 − e^(−s/s0(FG))      (ASSUMED characteristic, not Flender data)
 *   C·dϑ/dt = P_loss − hA(n_housing)·(ϑ − ϑ_amb)
 *
 * Types with a delay chamber (FVD, FND) keep part of the oil out of the working chamber at standstill. While the
 * housing turns, that oil returns through small holes:
 *   dq/dt = −(1/τ)·√q·(n_housing/n_N)·(0.3 + 0.7·n2/n1),   q = share still waiting (1 … 0)          (ASSUMED)
 * so the working-chamber filling, and with it the torque, rises during the start — also with a blocked output.
 * T_c always uses the filling of the working chamber only.
 *
 * The characteristic is calibrated so that, at 80 % filling and the assumed rated motor speed,
 * the coupling transmits T_N at ≈ 2 % slip (consistent with the documented "approx. 2 %").
 * Transmissible torque ∝ ω² follows the documented statement that torque increases with the
 * square of the drive speed (catalogue p. 13/7).
 */

export const rpm2rad = (n) => (2 * Math.PI * n) / 60;
export const rad2rpm = (w) => (w * 60) / (2 * Math.PI);

const wN = rpm2rad(MODEL.n_N);
const K = TN / (wN * wN * (1 - Math.exp(-MODEL.sNominal / MODEL.s0)));

/**
 * Torque at high slip against filling. The exponent is fitted to the qualitative curves for FG 55 … 80 % in the
 * catalogue (p. 13/8), read at 100 % slip: 80 → 1.00, 75 → 0.78, 70 → 0.57, 65 → 0.46, 60 → 0.31, 55 → 0.19.
 */
export function fillFactor(fg) {
  return Math.pow(Math.max(0, fg) / MODEL.fillRef, MODEL.fillExp);
}
export function slipConst(fg) {
  return MODEL.s0 * (MODEL.fillRef / Math.max(0.08, fg));
}
/** Coupling torque for pump speed w1, turbine speed w2 (rad/s, same sign convention). */
export function couplingTorque(w1, w2, fg) {
  const wmax = Math.max(Math.abs(w1), Math.abs(w2));
  if (wmax < 1e-6 || fg <= 0) return 0;
  const s = (w1 - w2) / wmax; // −1 … 1 (negative when the turbine overruns the pump)
  const lam = 1 - Math.exp(-Math.abs(s) / slipConst(fg));
  return Math.sign(s) * K * fillFactor(fg) * wmax * wmax * lam;
}
/** Steady characteristic for the torque–slip chart: torque at pump speed n1 and slip s (0…1). */
export function torqueAtSlip(n1, s, fg) {
  const w1 = rpm2rad(n1);
  return couplingTorque(w1, w1 * (1 - s), fg);
}

export function createPhysics(typeId = 'FAD') {
  const st = {
    type: COUPLING_TYPES[typeId] ? typeId : 'FAD',
    q: 1, // share of the delay-chamber oil that is still waiting there (1 = standstill, 0 = continuous operation)
    // commanded
    nSet: 1480, loadPct: 100, J2: MODEL.J2default, fillSet: 0.8, dir: 1,
    blocked: false, monitoring: false, thermalScale: 1,
    // state
    motorOn: false, estop: false, nRef: 0,
    w1: 0, w2: 0, temp: MODEL.ambient, fill: 0.8,
    plugMelted: false, plugMeltT: -1, tripped: false, tripReason: '',
    stallTime: 0, t: 0, startT: -1,
    // outputs
    Tm: 0, Tc: 0, Tin: 0, Tout: 0, Tload: 0, Ploss: 0,
    events: [],
  };

  const type = () => COUPLING_TYPES[st.type];
  /** Filling of the working chamber: total filling minus the oil waiting in the delay chamber. */
  const workFill = () => st.fill * (1 - type().sim.delayShare * st.q);
  /** Change the coupling type. Keeps the commands, returns to standstill. */
  function setType(id) {
    if (!COUPLING_TYPES[id]) return;
    st.type = id;
    reset();
  }

  function loadTorque(w2) {
    // blocked output: very high resisting torque while moving, no break-away at standstill
    if (st.blocked) return w2 > 1e-4 ? 12 * TN : Infinity;
    const base = (st.loadPct / 100) * TN;
    return base * (0.85 + 0.15 * Math.min(4, (w2 / wN) ** 2));
  }

  function motorTorque() {
    if (st.estop) {
      // demonstration: motor disconnected and holding brake applied on the motor side (assumed 1.5·T_N)
      return st.w1 > 1e-3 ? -1.5 * TN : 0;
    }
    if (!st.motorOn) return 0;
    const wRef = rpm2rad(st.nRef);
    const lim = MODEL.motorTorqueLimit * TN * Math.min(1, 1500 / Math.max(1, rad2rpm(st.w1)));
    const kp = lim / 4; // N·m per rad/s
    return Math.max(-lim, Math.min(lim, kp * (wRef - st.w1)));
  }

  function step(dt) {
    st.t += dt;
    // setpoint ramp (soft start of the drive)
    const target = st.motorOn && !st.estop ? st.nSet : 0;
    const rate = 1500 / MODEL.motorRampTime;
    if (st.nRef < target) st.nRef = Math.min(target, st.nRef + rate * dt);
    else st.nRef = Math.max(target, st.nRef - rate * 2 * dt);

    // fusible plug: oil is expelled within a few seconds after release
    if (st.plugMelted) st.fill = Math.max(0, st.fill - st.fill * dt / 0.7 - 0.01 * dt);
    else st.fill += (st.fillSet - st.fill) * Math.min(1, dt * 2);

    // delay chamber: empties slowly while the housing turns, refills by gravity near standstill
    const ty = type();
    const wH = ty.outer === 'pump' ? st.w1 : st.w2;
    if (ty.sim.delayShare > 0) {
      if (wH > 8) {
        const ratio = st.w1 > 1 ? Math.min(1, Math.max(0, st.w2 / st.w1)) : 1;
        st.q = Math.max(0, st.q - (dt / ty.sim.delayTime) * Math.sqrt(st.q) * (wH / wN) * (0.3 + 0.7 * ratio));
        if (st.q < 1e-4) st.q = 0;
      } else if (!st.motorOn) st.q += (1 - st.q) * Math.min(1, dt / 1.5);
    }

    const Tc = couplingTorque(st.w1, st.w2, workFill());
    const Tb = MODEL.bearingLossFrac * TN * Math.tanh(st.w1 / 5);
    const Tm = motorTorque();
    st.w1 += ((Tm - Tc - Tb) / ty.sim.J1) * dt;
    if (st.estop && st.w1 < 0) st.w1 = 0;
    if (!st.motorOn && st.w1 < 0) st.w1 = 0;

    // output side with static friction (break-away)
    const TL = loadTorque(st.w2);
    let Tload;
    if (st.w2 <= 1e-4 && Tc <= TL * 1.05) {
      st.w2 = 0;
      Tload = Math.min(Tc, TL);
    } else {
      Tload = TL;
      st.w2 += ((Tc - Tload) / (st.J2 + ty.sim.J2add)) * dt;
      if (st.w2 < 0) st.w2 = 0;
    }

    // thermal model (lumped)
    const Ploss = Math.max(0, Tc * (st.w1 - st.w2)) + Tb * st.w1;
    const nHousing = rad2rpm(ty.outer === 'pump' ? st.w1 : st.w2); // the housing carries the heat away
    const hA = MODEL.hA0 + ty.sim.hA1 * Math.pow(Math.min(2.5, nHousing / MODEL.n_N), 0.8);
    st.temp += ((Ploss - hA * (st.temp - MODEL.ambient)) / ty.sim.Cth) * dt * st.thermalScale;

    if (!st.plugMelted && st.temp >= MODEL.plugTemp) {
      st.plugMelted = true;
      st.plugMeltT = st.t;
      st.events.push({ t: st.t, type: 'plug' });
    }
    // stall detection & optional external monitoring (scenario E)
    const n1 = rad2rpm(st.w1), n2 = rad2rpm(st.w2);
    // stalled = the output stands still; a slow soft start (FVD, FND) already turns and is no fault
    if (n1 > 300 && n2 < 15) st.stallTime += dt; else st.stallTime = 0;
    if (st.monitoring && st.motorOn && (st.temp >= MODEL.monitorTripTemp || st.stallTime > 12)) {
      st.motorOn = false;
      st.tripped = true;
      st.tripReason = st.temp >= MODEL.monitorTripTemp ? 'temp' : 'stall';
      st.events.push({ t: st.t, type: 'trip' });
    }

    st.Tm = Tm; st.Tc = Tc; st.Tin = Tc + Tb; st.Tout = Tc; st.Tload = Tload; st.Ploss = Ploss;
  }

  /** Advance by dt seconds with fixed 0.5 ms sub-steps (deterministic). */
  function advance(dt) {
    const h = 0.0005;
    let n = Math.max(1, Math.round(dt / h));
    if (n > 400) n = 400; // cap after tab switches
    const hh = dt / n;
    for (let i = 0; i < n; i++) step(hh);
  }

  /** Solve the steady state for the current commands (used by scenario presets). */
  function settle(n1 = st.nSet) {
    st.motorOn = true; st.estop = false; st.nRef = n1; st.fill = st.fillSet; st.q = 0;
    st.w1 = rpm2rad(n1);
    // fixed-point on motor droop: T_motor(w1) = T_c(w1, w2) = T_load(w2)
    for (let it = 0; it < 30; it++) {
      // bisection on slip so that T_c = T_load at the current w1
      let lo = 0, hi = 1;
      for (let i = 0; i < 60; i++) {
        const s = (lo + hi) / 2;
        const w2 = st.w1 * (1 - s);
        const tc = couplingTorque(st.w1, w2, st.fill);
        if (tc > loadTorque(w2)) hi = s; else lo = s;
      }
      st.w2 = st.w1 * (1 - hi);
      const tc = couplingTorque(st.w1, st.w2, st.fill);
      const kp = (MODEL.motorTorqueLimit * TN * Math.min(1, 1500 / Math.max(1, n1))) / 4;
      st.w1 = rpm2rad(n1) - tc / kp;
    }
    st.temp = MODEL.ambient + steadyTempRise();
    advance(0.05);
  }
  function steadyTempRise() {
    const Tc = couplingTorque(st.w1, st.w2, st.fill);
    const P = Tc * (st.w1 - st.w2);
    const hA = MODEL.hA0 + type().sim.hA1 * Math.pow(rad2rpm(type().outer === 'pump' ? st.w1 : st.w2) / MODEL.n_N, 0.8);
    return Math.min(55, P / hA);
  }

  function reset() {
    Object.assign(st, {
      motorOn: false, estop: false, nRef: 0, w1: 0, w2: 0, temp: MODEL.ambient, fill: st.fillSet, q: 1,
      plugMelted: false, plugMeltT: -1, tripped: false, tripReason: '', stallTime: 0, blocked: false,
      monitoring: false, thermalScale: 1, startT: -1,
    });
  }
  function start() {
    if (st.plugMelted) return false;
    st.estop = false; st.tripped = false; st.motorOn = true;
    if (st.w1 < 1) st.startT = st.t;
    st.events.push({ t: st.t, type: 'start' });
    return true;
  }
  function stop() { st.motorOn = false; st.events.push({ t: st.t, type: 'stop' }); }
  function emergencyStop() { st.motorOn = false; st.estop = true; st.events.push({ t: st.t, type: 'estop' }); }

  /** Derived quantities for the dashboard. Zero-speed / zero-power safe. */
  function readout() {
    const n1 = rad2rpm(st.w1), n2 = rad2rpm(st.w2);
    const slip = n1 > 1 ? (100 * (n1 - n2)) / n1 : 0;
    const Pin = (st.Tin * n1) / 9550;   // kW
    const Pout = (st.Tout * n2) / 9550; // kW
    const Ploss = Pin - Pout;
    const eff = Pin > 0.05 ? (100 * Pout) / Pin : null;
    const effIdeal = n1 > 1 ? (100 * n2) / n1 : null;
    return {
      n1, n2, slip, Tin: st.Tin, Tout: st.Tout, Tload: st.Tload, Pin, Pout, Ploss, eff, effIdeal,
      temp: st.temp, fill: workFill(), fillTotal: st.fill, fillDelay: st.fill - workFill(), q: st.q, w1: st.w1, w2: st.w2,
      motorOn: st.motorOn, estop: st.estop, plugMelted: st.plugMelted, tripped: st.tripped,
      blocked: st.blocked, stallTime: st.stallTime, t: st.t,
    };
  }

  return { st, step, advance, settle, reset, setType, start, stop, emergencyStop, readout, TN };
}

/**
 * Start-up of every type with the same drive and load, for the comparison chart (compare catalogue p. 13/11).
 * Returns { FAD: { t[], tq[] (T/T_N), n2[], tEnd }, … }. Coarse 2 ms steps are enough here.
 */
export function compareStartups({ loadPct = 85, J2 = 45, fill = 0.8, nSet = MODEL.n_N, tMax = 90 } = {}) {
  const out = {};
  for (const id of Object.keys(COUPLING_TYPES)) {
    const p = createPhysics(id);
    Object.assign(p.st, { loadPct, J2, fillSet: fill, fill, nSet });
    p.start();
    const c = { t: [], tq: [], n2: [], tEnd: null };
    for (let i = 0; i * 0.002 < tMax; i++) {
      p.step(0.002);
      if (i % 50 === 0) {
        const n1 = rad2rpm(p.st.w1), n2 = rad2rpm(p.st.w2);
        c.t.push(i * 0.002); c.tq.push(p.st.Tc / TN); c.n2.push(n2);
        if (c.tEnd == null && n1 > 0.9 * nSet && n2 > 0.95 * n1) c.tEnd = i * 0.002;
        if (c.tEnd != null && i * 0.002 > c.tEnd + 6) break;
      }
    }
    out[id] = c;
  }
  return out;
}
