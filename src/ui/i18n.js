/** English / German UI strings. Component texts live in model/components.js. */
const STR = {
  en: {
    titleLong: 'Hydrodynamic fluid coupling', settings: 'Settings', viewModes: 'View', viewportLabel: '3D view of the fluid coupling', chooseChart: 'Choose a chart',
    type: 'Coupling type', 'ty.drive': 'Motor drives', 'ty.oil': 'Delay chamber', 'ty.start': 'Starting torque',
    'ty.FAD.drive': 'the inner wheel (hollow shaft)', 'ty.FVD.drive': 'the housing', 'ty.FND.drive': 'the housing (hub carrier)',
    'ty.FAD.oil': 'none', 'ty.FVD.oil': 'yes, soft start', 'ty.FND.oil': 'large, softest start', 'ty.startV': 'about {f} × T_N',
    'scd.A.delay': 'Both shafts stand still. The oil lies in the lower part, and some of it waits in the delay chamber.',
    'scd.B.delay': 'The working chamber starts with less oil, so the torque begins low. The oil from the delay chamber returns through small holes and the torque rises.',
    'scd.E.delay': 'The driven machine blocks. The housing keeps turning with the motor and all input power becomes heat. After a few seconds the monitoring stops the motor. Running with a blocked output is not safe.',
    delayOil: 'Delay chamber', rotorMH: 'Inner ring turns with the output, outer ring with the input', wall: 'Housing wall',
    'ch.compare': 'Motor start: the three types compared',
    'cn.ts': 'Thin lines: other fillings. At high slip the filling decides how much torque passes.',
    'cn.tsDelay': 'Dashed: the curve once all oil has left the delay chamber.',
    'cn.compare': 'Same motor, load and filling. Less oil at the start means less torque and a longer run-up.',
    'cn.startup': 'Start the motor to record a new curve.',
    allOil: 'all oil in', noStart: 'does not start',
    title: 'Fluid coupling simulator',
   
    'mode.external': 'External', 'mode.cutaway': 'Cutaway', 'mode.transparent': 'Transparent', 'mode.exploded': 'Exploded',
    'mode.flow': 'Oil flow', 'mode.drivetrain': 'Drivetrain',
    present: 'Presentation', stopPresent: 'Exit presentation', fullscreen: 'Fullscreen',
    'sec.vis': 'View', 'sec.components': 'Components',
    'sec.data': 'Data sources and assumptions', 'sec.export': 'Video export',
    start: 'Start motor', stop: 'Stop', estop: 'E-stop', reset: 'Reset', refill: 'Refill oil, new plug',
    dir: 'Direction of rotation (viewed from drive end)', cw: 'Clockwise', ccw: 'Counter-clockwise', dirHint: 'Change only at standstill',
    nIn: 'Speed', load: 'Load', inertia: 'Load inertia at the coupling output', fill: 'Oil filling',
    fillNote: 'The catalogue shows curves for 55–80 % filling and rates the couplings at 80–85 %.',
    animSpeed: 'Rotation shown in slow motion', housingT: 'Housing transparency', oilFlow: 'Oil flow visible',
    oilStyle: 'Oil display', amber: 'Realistic amber oil', velocity: 'Relative velocity', streamlines: 'Streamlines & arrows',
    labels: 'Component labels', autoRotate: 'Automatic camera rotation', quality: 'Contact shadows (better picture, slower)',
    'st.standstill': 'Standstill', 'st.starting': 'Starting', 'st.running': 'Running', 'st.stopping': 'Coasting down',
    'st.estop': 'EMERGENCY STOP', 'st.plug': 'Fusible plug released', 'st.trip': 'Drive tripped by monitoring', 'st.stall': 'Output stalled',
    'p.n1': 'Speed', 'p.slip': 'Slip', 'p.Tin': 'Torque',
    'p.Pin': 'Power', 'p.eff': 'Efficiency', 'p.temp': 'Oil temperature',
    'p.fill': 'Oil in the working chamber',
    'tag.C': 'Calculated', 'tag.A': 'Assumed', 'tag.M': 'Manufacturer', tagHelp: 'C = calculated · A = assumed model · M = manufacturer catalogue',
    'th.normal': 'Normal', 'th.elev': 'Elevated', 'th.high': 'High, reduce the load', 'th.crit': 'Critical, plug about to melt', 'th.released': 'Oil lost',
    'sc.A': 'Standstill', 'sc.B': 'Motor start', 'sc.C': 'Rated load', 'sc.D': 'Load 170 %',
    'sc.E': 'Blocked output', 'sc.F': 'Less oil', 'sc.G': 'Fusible plug',
    'scd.A': 'Both shafts stand still. The oil lies in the lower part of the coupling.',
    'scd.B': 'The input runs up with the motor first. Oil circulation builds up and the output follows gradually.',
    'scd.C': 'Both sides turn at nearly the same speed, with about 2 % slip.',
    'scd.D': 'The load rises to 170 %. The output slows down, slip and losses rise.',
    'scd.E': 'The driven machine blocks. The input keeps turning and all input power becomes heat. After a few seconds the monitoring stops the motor. Running with a blocked output is not safe.',
    'scd.F': '75 % filling instead of 80 %: lower starting torque, longer start, more slip in operation.',
    'scd.G': 'Blocked output without monitoring. At 140 °C the fusible plug melts, the oil escapes and the drive is disconnected. Heating is shown 6 times faster than real.',
    thermalFast: 'Heating shown {k} times faster than real',
    disclaimer: 'Independent educational simulation inspired by Flender FLUDEX. Not an official Flender tool and not for selection or design. Torque, temperature and filling behaviour are approximations; the oil flow is illustrative, not a CFD result.',
    cfdNote: 'Illustrative flow, not a CFD result.',
    chartsNote: 'Educational model',
    'ch.speed': 'Speed over time', 'ch.torque': 'Torque over time', 'ch.slip': 'Slip over time', 'ch.power': 'Power over time', 'ch.temp': 'Oil temperature over time',
    'ch.ts': 'Torque and slip', 'ch.startup': 'Last motor start',
    in: 'In', out: 'Out', loss: 'Lost', load2: 'Load', plug: 'plug melts at 140 °C', cont: 'continuous limit 85 °C', time: 'time',
    opPoint: 'now', since: 'time since start [s]',
    'flow.1': 'Oil enters the pump near the shaft', 'flow.2': 'The pump throws the oil outward', 'flow.3': 'Oil passes to the turbine',
    'flow.4': 'Oil flows inward and drives the turbine', 'flow.5': 'Oil returns to the pump',
    legendV: 'Oil speed relative to the blades', vLow: 'slow', vHigh: 'fast',
    close: 'Close', rotorP: 'Turns with the motor (input, pump side)', rotorT: 'Turns with the driven machine (output, turbine side)', rotorM: 'Inner ring turns with the input, outer ring with the output',
    rotorS: 'Stationary relative to the circuit',
    exportIntro: 'Renders the presentation frame by frame on your computer. Copy this command into a terminal in the project folder:',
    preset: 'Format', fps: 'Frame rate', duration: 'Duration', withUI: 'With data overlay', copy: 'Copy', copied: 'Copied',
    loading: 'Building the 3D model…',
    plugTitle: 'Fusible plug', plugMelt: 'The plug has melted, the oil escapes',
    plugOk: 'Plug closed', plugHint: 'Melts at 140 °C. Fit a new plug and refill the oil before the next start.',
    'dt.motor': 'Motor 225M (generic)', 'dt.coupling': 'Fluid coupling {type}', 'dt.gear': 'Gear unit (generic, i ≈ 25)',
    'dt.pulley': 'Conveyor drive pulley', 'dt.belt': 'Belt conveyor',
    hint: 'Drag to turn, scroll to zoom, click a part for details',
    srcCat: 'Catalogue', srcProd: 'Product page', calcRel: 'Relationships used',
    alertStall: 'Output blocked: all input power becomes heat. Stop the motor.',
    alertHot: 'The coupling is hot. Reduce the load.',
    alertPlug: 'The fusible plug has melted and the oil has escaped. Refill the oil and fit a new plug before starting.',
    alertTrip: 'The monitoring has stopped the motor.',
    alertEstop: 'Emergency stop: motor off, brake on.',
   
  },
  de: {
    titleLong: 'Hydrodynamische Strömungskupplung', settings: 'Einstellungen', viewModes: 'Ansicht', viewportLabel: '3D-Ansicht der Strömungskupplung', chooseChart: 'Diagramm wählen',
    type: 'Kupplungsbauart', 'ty.drive': 'Motor treibt', 'ty.oil': 'Verzögerungskammer', 'ty.start': 'Anfahrmoment',
    'ty.FAD.drive': 'das innere Rad (Hohlwelle)', 'ty.FVD.drive': 'das Gehäuse', 'ty.FND.drive': 'das Gehäuse (Nabenträger)',
    'ty.FAD.oil': 'keine', 'ty.FVD.oil': 'ja, sanft', 'ty.FND.oil': 'groß, am sanftesten', 'ty.startV': 'etwa {f} × T_N',
    'scd.A.delay': 'Beide Wellen stehen. Das Öl liegt im unteren Teil, ein Teil davon wartet in der Verzögerungskammer.',
    'scd.B.delay': 'Der Arbeitsraum startet mit weniger Öl, das Moment beginnt daher klein. Das Öl aus der Verzögerungskammer läuft durch kleine Bohrungen zurück und das Moment steigt.',
    'scd.E.delay': 'Die Arbeitsmaschine blockiert. Das Gehäuse dreht mit dem Motor weiter, die gesamte Leistung wird zu Wärme. Nach einigen Sekunden schaltet die Überwachung den Motor ab. Betrieb mit blockiertem Abtrieb ist nicht sicher.',
    delayOil: 'Verzögerungskammer', rotorMH: 'Innenring dreht mit dem Abtrieb, Außenring mit dem Antrieb', wall: 'Gehäusewand',
    'ch.compare': 'Motorstart: die drei Bauarten im Vergleich',
    'cn.ts': 'Dünne Linien: andere Füllungen. Bei großem Schlupf bestimmt die Füllung, wie viel Moment übertragen wird.',
    'cn.tsDelay': 'Gestrichelt: die Kennlinie, wenn alles Öl die Verzögerungskammer verlassen hat.',
    'cn.compare': 'Gleicher Motor, gleiche Last und Füllung. Weniger Öl am Anfang bedeutet weniger Moment und längeren Hochlauf.',
    'cn.startup': 'Motor starten, um eine neue Kurve aufzuzeichnen.',
    allOil: 'alles Öl', noStart: 'läuft nicht an',
    title: 'Strömungskupplung-Simulator',
   
    'mode.external': 'Außenansicht', 'mode.cutaway': 'Schnitt', 'mode.transparent': 'Transparent', 'mode.exploded': 'Explosion',
    'mode.flow': 'Ölströmung', 'mode.drivetrain': 'Antriebsstrang',
    present: 'Präsentation', stopPresent: 'Präsentation beenden', fullscreen: 'Vollbild',
    'sec.vis': 'Ansicht', 'sec.components': 'Bauteile',
    'sec.data': 'Datenquellen und Annahmen', 'sec.export': 'Videoexport',
    start: 'Motor starten', stop: 'Stopp', estop: 'Not-Halt', reset: 'Zurücksetzen', refill: 'Öl nachfüllen, neue Sicherung',
    dir: 'Drehrichtung (Blick auf die Antriebsseite)', cw: 'Rechtslauf', ccw: 'Linkslauf', dirHint: 'Nur im Stillstand umschaltbar',
    nIn: 'Drehzahl', load: 'Last', inertia: 'Lastträgheit am Kupplungsabtrieb', fill: 'Ölfüllung',
    fillNote: 'Der Katalog zeigt Kennlinien für 55–80 % Füllung und legt die Kupplungen bei 80–85 % aus.',
    animSpeed: 'Drehung in Zeitlupe', housingT: 'Gehäusetransparenz', oilFlow: 'Ölströmung anzeigen',
    oilStyle: 'Öldarstellung', amber: 'Realistisches Öl (bernstein)', velocity: 'Relativgeschwindigkeit', streamlines: 'Stromlinien & Pfeile',
    labels: 'Bauteilbeschriftung', autoRotate: 'Automatische Kamerarotation', quality: 'Kontaktschatten (besseres Bild, langsamer)',
    'st.standstill': 'Stillstand', 'st.starting': 'Hochlauf', 'st.running': 'Betrieb', 'st.stopping': 'Auslauf',
    'st.estop': 'NOT-HALT', 'st.plug': 'Schmelzsicherung ausgelöst', 'st.trip': 'Antrieb durch Überwachung abgeschaltet', 'st.stall': 'Abtrieb blockiert',
    'p.n1': 'Drehzahl', 'p.slip': 'Schlupf', 'p.Tin': 'Drehmoment',
    'p.Pin': 'Leistung', 'p.eff': 'Wirkungsgrad', 'p.temp': 'Öltemperatur',
    'p.fill': 'Öl im Arbeitsraum',
    'tag.C': 'Berechnet', 'tag.A': 'Angenommen', 'tag.M': 'Hersteller', tagHelp: 'C = berechnet · A = Modellannahme · M = Herstellerkatalog',
    'th.normal': 'Normal', 'th.elev': 'Erhöht', 'th.high': 'Hoch, Last reduzieren', 'th.crit': 'Kritisch, Sicherung schmilzt gleich', 'th.released': 'Öl verloren',
    'sc.A': 'Stillstand', 'sc.B': 'Motorstart', 'sc.C': 'Nennlast', 'sc.D': 'Last 170 %',
    'sc.E': 'Abtrieb blockiert', 'sc.F': 'Weniger Öl', 'sc.G': 'Schmelzsicherung',
    'scd.A': 'Beide Wellen stehen. Das Öl liegt im unteren Teil der Kupplung.',
    'scd.B': 'Der Antrieb läuft mit dem Motor zuerst hoch. Die Ölzirkulation baut sich auf, der Abtrieb folgt allmählich.',
    'scd.C': 'Beide Seiten drehen fast gleich schnell, mit etwa 2 % Schlupf.',
    'scd.D': 'Die Last steigt auf 170 %. Der Abtrieb wird langsamer, Schlupf und Verluste steigen.',
    'scd.E': 'Die Arbeitsmaschine blockiert. Der Antrieb dreht weiter, die gesamte Leistung wird zu Wärme. Nach einigen Sekunden schaltet die Überwachung den Motor ab. Betrieb mit blockiertem Abtrieb ist nicht sicher.',
    'scd.F': '75 % Füllung statt 80 %: kleineres Anfahrmoment, längerer Anlauf, mehr Schlupf im Betrieb.',
    'scd.G': 'Blockierter Abtrieb ohne Überwachung. Bei 140 °C schmilzt die Sicherung, das Öl tritt aus und der Antrieb ist getrennt. Die Erwärmung läuft 6-mal schneller als in Wirklichkeit.',
    thermalFast: 'Erwärmung {k}-mal schneller als in Wirklichkeit',
    disclaimer: 'Unabhängige Lernsimulation, inspiriert von Flender FLUDEX. Kein offizielles Werkzeug von Flender, nicht zur Auswahl oder Auslegung. Drehmoment-, Temperatur- und Füllverhalten sind Näherungen; die Ölströmung ist illustrativ, kein CFD-Ergebnis.',
    cfdNote: 'Illustrative Strömung, kein CFD-Ergebnis.',
    chartsNote: 'Lernmodell',
    'ch.speed': 'Drehzahl über der Zeit', 'ch.torque': 'Drehmoment über der Zeit', 'ch.slip': 'Schlupf über der Zeit', 'ch.power': 'Leistung über der Zeit', 'ch.temp': 'Öltemperatur über der Zeit',
    'ch.ts': 'Drehmoment und Schlupf', 'ch.startup': 'Letzter Motorstart',
    in: 'Antrieb', out: 'Abtrieb', loss: 'Verlust', load2: 'Last', plug: 'Sicherung schmilzt bei 140 °C', cont: 'Dauergrenze 85 °C', time: 'Zeit',
    opPoint: 'jetzt', since: 'Zeit seit Start [s]',
    'flow.1': 'Öl tritt nahe der Welle in die Pumpe ein', 'flow.2': 'Die Pumpe schleudert das Öl nach außen', 'flow.3': 'Das Öl geht auf die Turbine über',
    'flow.4': 'Das Öl strömt nach innen und treibt die Turbine', 'flow.5': 'Das Öl kehrt zur Pumpe zurück',
    legendV: 'Ölgeschwindigkeit relativ zu den Schaufeln', vLow: 'langsam', vHigh: 'schnell',
    close: 'Schließen', rotorP: 'Dreht mit dem Motor (Antrieb, Pumpenseite)', rotorT: 'Dreht mit der Arbeitsmaschine (Abtrieb, Turbinenseite)', rotorM: 'Innenring dreht mit dem Antrieb, Außenring mit dem Abtrieb',
    rotorS: 'Ortsfest gegenüber dem Kreislauf',
    exportIntro: 'Rendert die Präsentation Bild für Bild auf Ihrem Rechner. Diesen Befehl in ein Terminal im Projektordner kopieren:',
    preset: 'Format', fps: 'Bildrate', duration: 'Dauer', withUI: 'Mit Daten-Overlay', copy: 'Kopieren', copied: 'Kopiert',
    loading: '3D-Modell wird aufgebaut…',
    plugTitle: 'Schmelzsicherung', plugMelt: 'Die Sicherung ist geschmolzen, Öl tritt aus',
    plugOk: 'Sicherung geschlossen', plugHint: 'Schmilzt bei 140 °C. Vor dem nächsten Start neue Sicherung einsetzen und Öl nachfüllen.',
    'dt.motor': 'Motor 225M (generisch)', 'dt.coupling': 'Strömungskupplung {type}', 'dt.gear': 'Getriebe (generisch, i ≈ 25)',
    'dt.pulley': 'Antriebstrommel', 'dt.belt': 'Gurtförderer',
    hint: 'Ziehen: drehen, Mausrad: zoomen, Bauteil anklicken für Details',
    srcCat: 'Katalog', srcProd: 'Produktseite', calcRel: 'Verwendete Beziehungen',
    alertStall: 'Abtrieb blockiert: Die gesamte Leistung wird zu Wärme. Motor stoppen.',
    alertHot: 'Die Kupplung ist heiß. Last reduzieren.',
    alertPlug: 'Die Schmelzsicherung ist geschmolzen, das Öl ist ausgetreten. Vor dem Start Öl nachfüllen und neue Sicherung einsetzen.',
    alertTrip: 'Die Überwachung hat den Motor abgeschaltet.',
    alertEstop: 'Not-Halt: Motor aus, Bremse aktiv.',
   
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
/** Text for the coupling type if there is one, otherwise the general text. */
export const tFor = (key, suffix) => (STR[lang][`${key}.${suffix}`] ? t(`${key}.${suffix}`) : t(key));
/** Localised number formatting (German uses decimal comma). */
export function fmt(v, d = 0) {
  if (v == null || !Number.isFinite(v)) return '—';
  return v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
}
/** Re-apply data-i18n attributes. */
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
}
