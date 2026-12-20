/**
 * Reference data for the simulated coupling.
 *
 * Every value carries a provenance tag:
 *   M = manufacturer-specified (public Flender catalogue "Flender Fluid Couplings FLE 10.4 EN" or the
 *       public FLUDEX product page) — page numbers given
 *   A = assumed / approximated for this educational model (NOT Flender data)
 *   C = calculated in this application from M and A values
 *
 * The simulator is an independent educational model inspired by the FLUDEX FAD type.
 * It is not a Flender product-selection or engineering tool.
 */

export const SOURCES = {
  catalogue: 'Flender Fluid Couplings catalogue FLE 10.4 EN (public PDF, flender.com)',
  productPage: 'flender.com › Products › Couplings › FLUDEX Fluid Coupling (ATN02901)',
};

/** FAD size 395 — catalogue p. 13/32 (dimension table) and p. 13/22–23 (IEC motor assignment, 1500 min⁻¹). */
export const FAD395 = {
  size: { v: 395, unit: '', tag: 'M', ref: '13/32' },            // size = working-circuit profile diameter (p. 13/7)
  nKmax: { v: 3000, unit: 'rpm', tag: 'M', ref: '13/32' },
  DA: { v: 448, unit: 'mm', tag: 'M', ref: '13/32' },
  LG: { v: 299, unit: 'mm', tag: 'M', ref: '13/32' },
  L1: { v: 140, unit: 'mm', tag: 'M', ref: '13/32' },
  D1max: { v: 65, unit: 'mm', tag: 'M', ref: '13/32' },
  D2max: { v: 100, unit: 'mm', tag: 'M', ref: '13/32' },
  L2: { v: 90, unit: 'mm', tag: 'M', ref: '13/32' },
  NL2: { v: 90, unit: 'mm', tag: 'M', ref: '13/32' },
  D3: { v: 225, unit: 'mm', tag: 'M', ref: '13/32' },            // N-EUPEX D add-on coupling size
  S: { v: 4.5, unit: 'mm', tag: 'M', ref: '13/32' },
  A: { v: 9, unit: 'mm', tag: 'M', ref: '13/32' },
  mass: { v: 53, unit: 'kg', tag: 'M', ref: '13/32' },
  // IEC motor assignment table, 1500 min⁻¹ (p. 13/22–23): motor 225M, 45 kW, D1×L1 = 60×140, oil 7.9 l
  motorFrame: { v: '225 M', unit: '', tag: 'M', ref: '13/23' },
  motorPower: { v: 45, unit: 'kW', tag: 'M', ref: '13/23' },
  boreD1: { v: 60, unit: 'mm', tag: 'M', ref: '13/23' },
  oilFill: { v: 7.9, unit: 'l', tag: 'M', ref: '13/23' },
};

/** General statements quoted/condensed from the catalogue and product page. */
export const DOCUMENTED = {
  slipNominal: { v: '≈ 2 %', tag: 'M', ref: 'product page' },
  slipRange: { v: '2 – 6 %', tag: 'M', ref: '13/7' },
  fluid: { v: 'mineral oil VG 22 / VG 32', tag: 'M', ref: '13/7' },
  fillChartRange: { v: '55 – 80 %', tag: 'M', ref: '13/8 (qualitative curves)' },
  plugStandard: { v: '140 °C (continuous ≤ 85 °C, NBR/FPM)', tag: 'M', ref: '13/4' },
  plugOptions: { v: '110 °C · 140 °C · 160 °C (FPM, ≤ 110 °C)', tag: 'M', ref: '13/4' },
  balancing: { v: 'G6.3 at 1800 rpm', tag: 'M', ref: '13/9' },
  ambient: { v: '−40 … +40 °C', tag: 'M', ref: '13/9' },
  vibration: { v: 'torsional excitation > 5 Hz virtually absorbed', tag: 'M', ref: '13/2' },
};

/** Materials (catalogue p. 13/3). */
export const MATERIALS = {
  castAl: 'Cast aluminium AlSi10Mg or AlSi9Mg',
  shaftSteel: 'Steel, yield point > 400 N/mm²',
  seals: 'Perbunan NBR or Viton FPM',
  addOn: 'EN-GJL-250, EN-GJS-400 or steel',
};

/** Principal geometry used by the model (mm). Values not in FAD395 are approximations (A). */
export const GEO = {
  // working circuit: size 395 = profile diameter (M); inner diameter ratio and section shape (A)
  xc: 85,          // parting plane between turbine (101) and pump (105), from drive end (A, measured from drawing p. 13/32)
  Rm: 146,         // mean radius of toroidal circuit (A)
  a: 51,           // tube radius → outer profile Ø = 2·(Rm + a) ≈ 394 mm (≈ size 395)
  shellT: 7,       // pump shell wall (A)
  pumpBlades: 36,  // (A) blade counts are not given in the public catalogue
  turbineBlades: 40,
  bladeT: 3.5,
  bolts: 18,       // (A)
  boltR: 215,
  claws: 5,        // N-EUPEX cam count (A)
  bore1: 30,       // motor shaft Ø60 (M, assignment table)
  hollowOD: 40,    // (A)
  bore2: 32.5,     // gearbox input shaft Ø65 ≤ D2max 100 (A)
};

/**
 * Educational drive model parameters (all A unless noted).
 * T_N is derived from the documented 45 kW assignment and an assumed motor rated speed.
 */
export const MODEL = {
  P_N: 45000,                 // W (M: assignment)
  n_N: 1480,                  // rpm, assumed rated speed of a 4-pole 45 kW motor (A)
  sNominal: 0.02,             // calibration point: 2 % slip at T_N with 80 % filling (A, consistent with M ≈ 2 %)
  fillRef: 0.8,               // reference filling for calibration (A; within documented curve range)
  s0: 0.035,                  // characteristic slip constant (A) → stall torque ≈ 2.3·T_N at 80 % fill
  J1: 0.65,                   // kg·m², motor rotor + hollow shaft + pump wheel (A)
  J2default: 30,              // kg·m², load inertia referred to coupling output (A)
  motorTorqueLimit: 2.5,      // × T_N, motor/drive breakdown torque (A)
  motorRampTime: 1.2,         // s, 0 → 1500 rpm setpoint ramp (A)
  bearingLossFrac: 0.004,     // × T_N friction torque on input side (A)
  ambient: 25,                // °C (A)
  Cth: 50000,                 // J/K, oil + housing heat capacity (A: 7.9 l oil + ≈ 40 kg Al)
  hA0: 6,                     // W/K, still-air convection (A)
  hA1: 16.5,                  // W/K at rated speed, rotating-housing convection (A) → ≈ 65 °C at rated load
  plugTemp: 140,              // °C, standard fusible safety plug (M, p. 13/4)
  warnTemp: 110,              // °C, UI warning threshold (A)
  monitorTripTemp: 125,       // °C, assumed external monitoring trip in scenario E (A)
};

export const TN = MODEL.P_N / ((2 * Math.PI * MODEL.n_N) / 60); // ≈ 290 N·m (C)
