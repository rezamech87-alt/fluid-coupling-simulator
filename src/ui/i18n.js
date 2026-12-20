/** English / German UI strings. Component texts live in model/components.js. */
const STR = {
  en: {
    title: 'Hydrodynamic Fluid Coupling',
    subtitle: 'FAD type · size 395 · with N-EUPEX D add-on coupling — independent educational simulation inspired by Flender FLUDEX',
    'mode.external': 'External', 'mode.cutaway': 'Cutaway', 'mode.transparent': 'Transparent', 'mode.exploded': 'Exploded',
    'mode.flow': 'Hydrodynamic flow', 'mode.drivetrain': 'Drivetrain',
    present: 'Presentation', stopPresent: 'Exit presentation', fullscreen: 'Fullscreen', charts: 'Charts',
    'sec.operation': 'Operation', 'sec.scenarios': 'Operating scenarios', 'sec.vis': 'Visualization', 'sec.components': 'Components',
    'sec.data': 'Data sources & assumptions', 'sec.export': 'Video export',
    start: 'Start motor', stop: 'Stop motor', estop: 'Emergency stop (demo)', reset: 'Reset', refill: 'Refill oil & fit new plug',
    dir: 'Direction of rotation (viewed from drive end)', cw: 'Clockwise', ccw: 'Counter-clockwise', dirHint: 'Change only at standstill',
    nIn: 'Input speed (setpoint)', load: 'Driven load', inertia: 'Load inertia (at coupling output)', fill: 'Oil filling level FG',
    fillNote: 'Documented curves cover FG 55–80 % (qualitative). 7.9 l is the documented fill quantity for this size with a 45 kW / 1500 min⁻¹ motor.',
    animSpeed: 'Animation speed (rotation slow-motion)', housingT: 'Housing transparency', oilFlow: 'Oil flow visible',
    oilStyle: 'Oil display', amber: 'Realistic amber oil', velocity: 'Relative velocity', streamlines: 'Streamlines & arrows',
    labels: 'Component labels', autoRotate: 'Automatic camera rotation', quality: 'Ambient occlusion (quality)',
    'st.standstill': 'Standstill', 'st.starting': 'Starting', 'st.running': 'Running', 'st.stopping': 'Coasting down',
    'st.estop': 'EMERGENCY STOP', 'st.plug': 'Fusible plug released', 'st.trip': 'Drive tripped by monitoring', 'st.stall': 'Output stalled',
    'p.n1': 'Input speed', 'p.n2': 'Output speed', 'p.slip': 'Slip', 'p.Tin': 'Input torque', 'p.Tout': 'Output torque',
    'p.Pin': 'Input power', 'p.Pout': 'Output power', 'p.Ploss': 'Power loss', 'p.eff': 'Hydrodynamic efficiency', 'p.temp': 'Est. oil temperature',
    'p.fill': 'Active filling',
    effIdeal: 'ideal ≈ n₂/n₁', 'tag.C': 'Calculated', 'tag.A': 'Assumed', 'tag.M': 'Manufacturer', tagHelp: 'C = calculated · A = assumed model · M = manufacturer catalogue',
    'th.normal': 'Normal', 'th.elev': 'Elevated', 'th.high': 'High — reduce load', 'th.crit': 'Critical — fusible plug imminent', 'th.released': 'Plug released — oil lost',
    'sc.A': 'A · Standstill', 'sc.B': 'B · Motor startup', 'sc.C': 'C · Normal operation', 'sc.D': 'D · Increased load',
    'sc.E': 'E · Overload / blocked output', 'sc.F': 'F · Reduced oil filling', 'sc.G': 'G · Thermal protection (fusible plug)',
    'scd.A': 'Both shafts stationary. Oil pooled in the lower part of the circuit.',
    'scd.B': 'The pump accelerates first with the motor. Circulation builds up; the turbine follows gradually.',
    'scd.C': 'Rated load: both sides at nearly the same speed with ≈ 2 % slip.',
    'scd.D': 'Load is raised to 170 %: output speed falls, slip and losses rise.',
    'scd.E': 'The driven machine blocks. The pump keeps turning, all input power becomes heat. A monitoring system trips the drive. Prolonged stalled operation is NOT safe.',
    'scd.F': 'Filling 55 % instead of 80 %: softer start, lower stall torque, higher operating slip and temperature.',
    'scd.G': 'Blocked output without monitoring (thermal time compressed ×6): the fusible plug melts at 140 °C, the oil is expelled and the drive is disconnected.',
    thermalFast: 'Thermal time compressed ×{k} for demonstration',
    disclaimer: 'Independent educational simulation inspired by Flender FLUDEX. Not an official Flender engineering or product-selection tool. Torque, temperature and filling characteristics are educational approximations, not verified Flender performance data. Oil flow is illustrative, not a CFD result.',
    cfdNote: 'Educational flow approximation — not a validated CFD simulation.',
    chartsNote: 'Educational model — calculated from an assumed characteristic',
    'ch.speed': 'Speed', 'ch.torque': 'Torque', 'ch.slip': 'Slip', 'ch.power': 'Power', 'ch.temp': 'Estimated oil temperature',
    'ch.ts': 'Torque vs. slip (current n₁)', 'ch.startup': 'Startup acceleration (last start)',
    in: 'input', out: 'output', loss: 'loss', load2: 'load', plug: 'plug 140 °C', cont: 'cont. ≤ 85 °C', time: 'time',
    opPoint: 'operating point', since: 's since start',
    'flow.1': 'Oil enters the pump at the inner radius', 'flow.2': 'Pump accelerates the oil outward', 'flow.3': 'Momentum transfer to the turbine',
    'flow.4': 'Oil flows inward through the turbine', 'flow.5': 'Return to the pump',
    legendV: 'Relative velocity', vLow: 'low', vHigh: 'highest', slFrame: 'Streamlines drawn in a frame rotating with the mean wheel speed; particles show absolute motion.',
    close: 'Close', item: 'Item', rotorP: 'Rotates with: input (pump side)', rotorT: 'Rotates with: output (turbine side)', rotorM: 'Inner ring: input · outer ring: output',
    rotorS: 'Stationary relative to the circuit', material: 'Material', function: 'Engineering function',
    exportIntro: 'Deterministic frame-by-frame rendering with Playwright + FFmpeg (runs locally). Copy the command into a terminal in the project folder:',
    preset: 'Format', fps: 'Frame rate', duration: 'Duration', withUI: 'With data overlay', copy: 'Copy', copied: 'Copied',
    loading: 'Building coupling geometry…',
    plugTitle: 'Fusible safety plug — function', plugT: 'Housing temperature', plugMelt: 'Fusible alloy melts → oil escapes',
    plugOk: 'Alloy solid — plug sealed', plugHint: 'Response temperature 140 °C (standard). Replace plug and refill before restart.',
    'dt.motor': 'Motor IEC 225M (generic)', 'dt.coupling': 'Fluid coupling FAD 395', 'dt.gear': 'Bevel-helical gear unit (generic, i ≈ 25)',
    'dt.pulley': 'Conveyor drive pulley', 'dt.belt': 'Belt conveyor',
    hint: 'Drag: orbit · Right-drag: pan · Wheel: zoom · Click a part for details',
    srcCat: 'Catalogue', srcProd: 'Product page', calcRel: 'Relationships used',
    alertStall: 'Output stalled — 100 % slip: all input power is converted to heat. Stop the drive!',
    alertHot: 'Coupling temperature high',
    alertPlug: 'Fusible plug released: oil expelled, drive disconnected. Refill and replace the plug before restarting.',
    alertTrip: 'Monitoring system tripped the motor.',
    alertEstop: 'Emergency stop: motor disconnected, holding brake applied.',
    noFlow: 'No circulation: pump and turbine at the same speed (or standstill).',
  },
  de: {
    title: 'Hydrodynamische Strömungskupplung',
    subtitle: 'Bauart FAD · Größe 395 · mit N-EUPEX-D-Anbaukupplung — unabhängige Lernsimulation, inspiriert von Flender FLUDEX',
    'mode.external': 'Außenansicht', 'mode.cutaway': 'Schnittmodell', 'mode.transparent': 'Transparent', 'mode.exploded': 'Explosionsdarstellung',
    'mode.flow': 'Hydrodynamische Strömung', 'mode.drivetrain': 'Antriebsstrang',
    present: 'Präsentation', stopPresent: 'Präsentation beenden', fullscreen: 'Vollbild', charts: 'Diagramme',
    'sec.operation': 'Betrieb', 'sec.scenarios': 'Betriebsszenarien', 'sec.vis': 'Darstellung', 'sec.components': 'Bauteile',
    'sec.data': 'Datenquellen & Annahmen', 'sec.export': 'Videoexport',
    start: 'Motor starten', stop: 'Motor stoppen', estop: 'Not-Halt (Demo)', reset: 'Zurücksetzen', refill: 'Öl nachfüllen & neue Schmelzsicherung',
    dir: 'Drehrichtung (Blick auf die Antriebsseite)', cw: 'Rechtslauf', ccw: 'Linkslauf', dirHint: 'Nur im Stillstand umschaltbar',
    nIn: 'Antriebsdrehzahl (Sollwert)', load: 'Lastmoment', inertia: 'Lastträgheit (am Kupplungsabtrieb)', fill: 'Ölfüllgrad FG',
    fillNote: 'Dokumentierte Kennlinien zeigen FG 55–80 % (qualitativ). 7,9 l ist die dokumentierte Füllmenge dieser Größe mit 45-kW-/1500-min⁻¹-Motor.',
    animSpeed: 'Animationsgeschwindigkeit (Zeitlupe)', housingT: 'Gehäusetransparenz', oilFlow: 'Ölströmung anzeigen',
    oilStyle: 'Öldarstellung', amber: 'Realistisches Öl (bernstein)', velocity: 'Relativgeschwindigkeit', streamlines: 'Stromlinien & Pfeile',
    labels: 'Bauteilbeschriftung', autoRotate: 'Automatische Kamerarotation', quality: 'Umgebungsverdeckung (Qualität)',
    'st.standstill': 'Stillstand', 'st.starting': 'Hochlauf', 'st.running': 'Betrieb', 'st.stopping': 'Auslauf',
    'st.estop': 'NOT-HALT', 'st.plug': 'Schmelzsicherung ausgelöst', 'st.trip': 'Antrieb durch Überwachung abgeschaltet', 'st.stall': 'Abtrieb blockiert',
    'p.n1': 'Antriebsdrehzahl', 'p.n2': 'Abtriebsdrehzahl', 'p.slip': 'Schlupf', 'p.Tin': 'Antriebsmoment', 'p.Tout': 'Abtriebsmoment',
    'p.Pin': 'Antriebsleistung', 'p.Pout': 'Abtriebsleistung', 'p.Ploss': 'Verlustleistung', 'p.eff': 'Hydrodyn. Wirkungsgrad', 'p.temp': 'Geschätzte Öltemperatur',
    'p.fill': 'Wirksame Füllung',
    effIdeal: 'ideal ≈ n₂/n₁', 'tag.C': 'Berechnet', 'tag.A': 'Angenommen', 'tag.M': 'Hersteller', tagHelp: 'C = berechnet · A = Modellannahme · M = Herstellerkatalog',
    'th.normal': 'Normal', 'th.elev': 'Erhöht', 'th.high': 'Hoch — Last reduzieren', 'th.crit': 'Kritisch — Schmelzsicherung spricht gleich an', 'th.released': 'Sicherung ausgelöst — Öl verloren',
    'sc.A': 'A · Stillstand', 'sc.B': 'B · Motorhochlauf', 'sc.C': 'C · Normalbetrieb', 'sc.D': 'D · Erhöhte Last',
    'sc.E': 'E · Überlast / blockierter Abtrieb', 'sc.F': 'F · Reduzierte Ölfüllung', 'sc.G': 'G · Thermischer Schutz (Schmelzsicherung)',
    'scd.A': 'Beide Wellen stehen. Das Öl sammelt sich im unteren Teil des Kreislaufs.',
    'scd.B': 'Das Pumpenrad läuft mit dem Motor zuerst hoch. Die Zirkulation baut sich auf; das Turbinenrad folgt allmählich.',
    'scd.C': 'Nennlast: Beide Seiten laufen fast gleich schnell mit ≈ 2 % Schlupf.',
    'scd.D': 'Die Last steigt auf 170 %: Abtriebsdrehzahl sinkt, Schlupf und Verluste steigen.',
    'scd.E': 'Die Arbeitsmaschine blockiert. Das Pumpenrad dreht weiter, die gesamte Antriebsleistung wird zu Wärme. Eine Überwachung schaltet ab. Längerer Betrieb mit blockiertem Abtrieb ist NICHT sicher.',
    'scd.F': 'Füllung 55 % statt 80 %: weicherer Anlauf, geringeres Kippmoment, höherer Betriebsschlupf und höhere Temperatur.',
    'scd.G': 'Blockierter Abtrieb ohne Überwachung (Wärmezeit ×6 gerafft): Die Schmelzsicherung schmilzt bei 140 °C, das Öl tritt aus und der Antrieb wird getrennt.',
    thermalFast: 'Thermische Zeit zur Demonstration ×{k} gerafft',
    disclaimer: 'Unabhängige Lernsimulation, inspiriert von Flender FLUDEX. Kein offizielles Auslegungs- oder Produktauswahl-Werkzeug von Flender. Drehmoment-, Temperatur- und Füllgradkennlinien sind didaktische Näherungen, keine verifizierten Flender-Leistungsdaten. Die Ölströmung ist illustrativ, kein CFD-Ergebnis.',
    cfdNote: 'Didaktische Strömungsnäherung — keine validierte CFD-Simulation.',
    chartsNote: 'Lernmodell — berechnet aus einer angenommenen Kennlinie',
    'ch.speed': 'Drehzahl', 'ch.torque': 'Drehmoment', 'ch.slip': 'Schlupf', 'ch.power': 'Leistung', 'ch.temp': 'Geschätzte Öltemperatur',
    'ch.ts': 'Drehmoment über Schlupf (aktuelles n₁)', 'ch.startup': 'Hochlaufkurve (letzter Start)',
    in: 'Antrieb', out: 'Abtrieb', loss: 'Verlust', load2: 'Last', plug: 'Sicherung 140 °C', cont: 'Dauer ≤ 85 °C', time: 'Zeit',
    opPoint: 'Betriebspunkt', since: 's seit Start',
    'flow.1': 'Öl tritt am Innendurchmesser ins Pumpenrad ein', 'flow.2': 'Das Pumpenrad beschleunigt das Öl nach außen', 'flow.3': 'Drallübertragung auf das Turbinenrad',
    'flow.4': 'Öl strömt durch das Turbinenrad nach innen', 'flow.5': 'Rückströmung ins Pumpenrad',
    legendV: 'Relativgeschwindigkeit', vLow: 'gering', vHigh: 'am höchsten', slFrame: 'Stromlinien im mit der mittleren Raddrehzahl rotierenden System; Partikel zeigen die Absolutbewegung.',
    close: 'Schließen', item: 'Pos.', rotorP: 'Dreht mit: Antrieb (Pumpenseite)', rotorT: 'Dreht mit: Abtrieb (Turbinenseite)', rotorM: 'Innenring: Antrieb · Außenring: Abtrieb',
    rotorS: 'Ortsfest gegenüber dem Kreislauf', material: 'Werkstoff', function: 'Technische Funktion',
    exportIntro: 'Deterministisches Einzelbild-Rendering mit Playwright + FFmpeg (lokal). Befehl im Projektordner in einem Terminal ausführen:',
    preset: 'Format', fps: 'Bildrate', duration: 'Dauer', withUI: 'Mit Daten-Overlay', copy: 'Kopieren', copied: 'Kopiert',
    loading: 'Kupplungsgeometrie wird aufgebaut…',
    plugTitle: 'Schmelzsicherungsschraube — Funktion', plugT: 'Gehäusetemperatur', plugMelt: 'Schmelzlot schmilzt → Öl tritt aus',
    plugOk: 'Lot fest — Schraube dicht', plugHint: 'Ansprechtemperatur 140 °C (Standard). Vor Wiederanlauf Sicherung ersetzen und Öl auffüllen.',
    'dt.motor': 'Motor IEC 225M (generisch)', 'dt.coupling': 'Strömungskupplung FAD 395', 'dt.gear': 'Kegelstirnradgetriebe (generisch, i ≈ 25)',
    'dt.pulley': 'Antriebstrommel', 'dt.belt': 'Gurtförderer',
    hint: 'Ziehen: drehen · Rechts ziehen: verschieben · Mausrad: zoomen · Bauteil anklicken für Details',
    srcCat: 'Katalog', srcProd: 'Produktseite', calcRel: 'Verwendete Beziehungen',
    alertStall: 'Abtrieb blockiert — 100 % Schlupf: Die gesamte Antriebsleistung wird zu Wärme. Antrieb abschalten!',
    alertHot: 'Kupplungstemperatur hoch',
    alertPlug: 'Schmelzsicherung ausgelöst: Öl ausgetreten, Antrieb getrennt. Vor Wiederanlauf Öl auffüllen und Sicherung ersetzen.',
    alertTrip: 'Überwachung hat den Motor abgeschaltet.',
    alertEstop: 'Not-Halt: Motor getrennt, Haltebremse aktiv.',
    noFlow: 'Keine Zirkulation: Pumpen- und Turbinenrad gleich schnell (oder Stillstand).',
  },
};

let lang = 'en';
const listeners = new Set();
export const getLang = () => lang;
export function setLang(l) {
  lang = l === 'de' ? 'de' : 'en';
  document.documentElement.lang = lang;
  for (const f of listeners) f(lang);
}
export const onLang = (f) => listeners.add(f);
export function t(key, vars) {
  let s = STR[lang][key] ?? STR.en[key] ?? key;
  if (vars) for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
  return s;
}
/** Localised number formatting (German uses decimal comma). */
export function fmt(v, d = 0) {
  if (v == null || !Number.isFinite(v)) return '—';
  return v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
}
/** Re-apply data-i18n attributes. */
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
}
