import { MATERIALS as MAT } from '../data/fludexData.js';

/**
 * Component catalogue: names, documented material, engineering function, explode offsets.
 * Item numbers (101, 102, 103, 105, 106, 153) follow the catalogue sectional drawing (p. 13/3).
 * `rotor`: which rotating assembly the part belongs to — 'pump' (drive side), 'turbine' (output side),
 * 'cage' (bearing balls), 'static'.
 * `ex`: axial explode offset in mm; `exR`: extra radial offset (mm) in the part's own rotating frame.
 * `tag`: provenance of the material statement — M documented in catalogue, A approximated/typical.
 */
export const COMPONENTS = [
  {
    id: 'housing', item: '101', rotor: 'turbine', ex: -130, anchor: [40, 205, 0],
    name: { en: 'Blade wheel housing (outer wheel)', de: 'Schaufelradgehäuse (Außenrad)' },
    mat: { en: `${MAT.castAl}; blue industrial paint`, de: 'Aluminiumguss AlSi10Mg oder AlSi9Mg; blaue Industrielackierung' }, tag: 'M',
    fn: {
      en: 'Drive-end half of the outer housing. In type FAD the whole housing rotates with the output (turbine) side. Its integral radial blades form the turbine runner. Carries the drive-side bearing and shaft seal and dissipates the slip heat to the surroundings.',
      de: 'Antriebsseitige Hälfte des Außengehäuses. Bei der Bauart FAD dreht das gesamte Gehäuse mit der Abtriebsseite (Turbine). Die angegossenen Radialschaufeln bilden das Turbinenrad. Trägt das antriebsseitige Lager und den Wellendichtring und gibt die Schlupfwärme an die Umgebung ab.',
    },
  },
  {
    id: 'turbine', item: '101', rotor: 'turbine', ex: -130, anchor: [58, 150, 0],
    name: { en: 'Turbine runner (radial blades of 101)', de: 'Turbinenrad (Radialschaufeln von 101)' },
    mat: { en: MAT.castAl, de: 'Aluminiumguss AlSi10Mg oder AlSi9Mg' }, tag: 'M',
    fn: {
      en: 'Driven impeller. Oil arriving from the pump at the outer radius gives up its angular momentum to the blades while flowing inward; this produces the output torque. Blade count shown is approximated.',
      de: 'Getriebenes Laufrad. Das am Außendurchmesser aus der Pumpe kommende Öl gibt beim Einwärtsströmen seinen Drall an die Schaufeln ab und erzeugt so das Abtriebsmoment. Die dargestellte Schaufelzahl ist angenähert.',
    },
  },
  {
    id: 'pump', item: '105', rotor: 'pump', ex: 40, anchor: [112, 150, 0],
    name: { en: 'Pump impeller (inner blade wheel)', de: 'Pumpenrad (inneres Schaufelrad)' },
    mat: { en: MAT.castAl, de: 'Aluminiumguss AlSi10Mg oder AlSi9Mg' }, tag: 'M',
    fn: {
      en: 'Driving impeller, rigidly connected to the hollow shaft. Converts mechanical energy into kinetic energy of the oil: oil entering near the inner radius is accelerated outward by centrifugal force.',
      de: 'Treibendes Laufrad, starr mit der Hohlwelle verbunden. Wandelt mechanische Energie in Strömungsenergie: Das am Innendurchmesser eintretende Öl wird durch die Fliehkraft nach außen beschleunigt.',
    },
  },
  {
    id: 'cover', item: '102', rotor: 'turbine', ex: 170, anchor: [120, 224, 0],
    name: { en: 'Cover', de: 'Deckel' },
    mat: { en: `${MAT.castAl}; blue industrial paint`, de: 'Aluminiumguss AlSi10Mg oder AlSi9Mg; blaue Industrielackierung' }, tag: 'M',
    fn: {
      en: 'Second housing half, enclosing the pump impeller. Bolted flange joint to 101, sealed by an O-ring. Its hub carries the output-side bearing and the cams/pockets of the N-EUPEX D add-on coupling.',
      de: 'Zweite Gehäusehälfte, umschließt das Pumpenrad. Verschraubte Flanschverbindung mit 101, mit O-Ring abgedichtet. Die Nabe trägt das abtriebsseitige Lager sowie Nocken/Taschen der N-EUPEX-D-Anbaukupplung.',
    },
  },
  {
    id: 'hollowShaft', item: '106', rotor: 'pump', ex: -430, anchor: [-10, 40, 0],
    name: { en: 'Hollow shaft (input)', de: 'Hohlwelle (Antrieb)' },
    mat: { en: MAT.shaftSteel, de: 'Stahl, Streckgrenze > 400 N/mm²' }, tag: 'M',
    fn: {
      en: 'Mounted on the motor shaft (bore Ø60 with keyway to DIN 6885, secured by a retaining screw). Drives the pump impeller. Double bearing support against the housing.',
      de: 'Sitzt auf der Motorwelle (Bohrung Ø60 mit Passfedernut nach DIN 6885, mit Halteschraube gesichert). Treibt das Pumpenrad an. Zweifach gegen das Gehäuse gelagert.',
    },
  },
  {
    id: 'bearingDrive', item: '—', rotor: 'mixed', ex: -250, anchor: [18, 62, 0],
    name: { en: 'Rolling bearing, drive side', de: 'Wälzlager, Antriebsseite' },
    mat: { en: 'Bearing steel (type approximated)', de: 'Wälzlagerstahl (Bauart angenähert)' }, tag: 'A',
    fn: {
      en: 'Supports the housing (turbine side) on the hollow shaft (pump side). The two sides run at different speeds, so the bearing sees the slip speed. Lubricated by the operating oil.',
      de: 'Lagert das Gehäuse (Turbinenseite) auf der Hohlwelle (Pumpenseite). Beide Seiten laufen mit unterschiedlicher Drehzahl, das Lager sieht die Schlupfdrehzahl. Geschmiert durch das Betriebsöl.',
    },
  },
  {
    id: 'bearingOut', item: '—', rotor: 'mixed', ex: 250, anchor: [173, 62, 0],
    name: { en: 'Rolling bearing, output side', de: 'Wälzlager, Abtriebsseite' },
    mat: { en: 'Bearing steel (type approximated)', de: 'Wälzlagerstahl (Bauart angenähert)' }, tag: 'A',
    fn: {
      en: 'Second bearing of the double bearing support, in the cover hub. Keeps pump and turbine coaxial with a small axial gap between the blade wheels.',
      de: 'Zweites Lager der Doppellagerung in der Deckelnabe. Hält Pumpen- und Turbinenrad koaxial mit kleinem Axialspalt zwischen den Schaufelrädern.',
    },
  },
  {
    id: 'sealDrive', item: '—', rotor: 'turbine', ex: -310, anchor: [3, 52, 0],
    name: { en: 'Radial shaft seal, drive side', de: 'Radialwellendichtring, Antriebsseite' },
    mat: { en: MAT.seals, de: 'Perbunan NBR oder Viton FPM' }, tag: 'M',
    fn: {
      en: 'Seals the oil-filled interior to the outside where the hollow shaft leaves the housing. Seal material is chosen with the fusible plug temperature (NBR/FPM).',
      de: 'Dichtet den ölgefüllten Innenraum nach außen ab, wo die Hohlwelle das Gehäuse verlässt. Werkstoff abhängig von der Schmelzsicherungstemperatur (NBR/FPM).',
    },
  },
  {
    id: 'sealOut', item: '—', rotor: 'turbine', ex: 290, anchor: [190, 50, 0],
    name: { en: 'Radial shaft seal, output side', de: 'Radialwellendichtring, Abtriebsseite' },
    mat: { en: MAT.seals, de: 'Perbunan NBR oder Viton FPM' }, tag: 'M',
    fn: {
      en: 'Seals the cover hub against the hollow shaft end.',
      de: 'Dichtet die Deckelnabe gegen das Hohlwellenende ab.',
    },
  },
  {
    id: 'oring', item: '—', rotor: 'turbine', ex: 10, exR: 0, anchor: [85, 211, 0],
    name: { en: 'O-ring (flange joint)', de: 'O-Ring (Flanschverbindung)' },
    mat: { en: MAT.seals, de: 'Perbunan NBR oder Viton FPM' }, tag: 'M',
    fn: {
      en: 'Static seal of the bolted flange joint between blade wheel housing 101 and cover 102.',
      de: 'Statische Dichtung der verschraubten Flanschverbindung zwischen Schaufelradgehäuse 101 und Deckel 102.',
    },
  },
  {
    id: 'bolts', item: '—', rotor: 'turbine', ex: -360, anchor: [60, 228, 0],
    name: { en: 'Housing connection bolts', de: 'Gehäuseverbindungsschrauben' },
    mat: { en: 'Steel, property class not documented (approximated)', de: 'Stahl, Festigkeitsklasse nicht dokumentiert (angenähert)' }, tag: 'A',
    fn: {
      en: 'Through-bolts with nuts clamping the flange joint of 101 and 102. Number and size are approximated from the outline drawing.',
      de: 'Durchsteckschrauben mit Muttern, verspannen die Flanschverbindung von 101 und 102. Anzahl und Größe aus der Maßzeichnung angenähert.',
    },
  },
  {
    id: 'fillPlug', item: '153', rotor: 'turbine', ex: -175, exR: 0, anchor: [20, 168, 0],
    name: { en: 'Oil filler plugs (2×)', de: 'Öleinfüllschrauben (2×)' },
    mat: { en: 'Steel screw plug with seal (approximated)', de: 'Stahl-Verschlussschraube mit Dichtung (angenähert)' }, tag: 'A',
    fn: {
      en: 'Two filler plugs with integral overflow protection for filling the operating oil (FAD 395 with 45 kW / 1500 min⁻¹: 7.9 l per assignment table).',
      de: 'Zwei Einfüllschrauben mit integriertem Überlaufschutz zum Befüllen mit Betriebsöl (FAD 395 mit 45 kW / 1500 min⁻¹: 7,9 l laut Zuordnungstabelle).',
    },
  },
  {
    id: 'fusePlug', item: '103', rotor: 'turbine', ex: 170, exR: 70, anchor: [118, 240, 0],
    name: { en: 'Fusible safety plug', de: 'Schmelzsicherungsschraube' },
    mat: { en: 'Screw plug with fusible alloy insert; standard 140 °C', de: 'Verschlussschraube mit Schmelzlot-Einsatz; Standard 140 °C' }, tag: 'M',
    fn: {
      en: 'Releases the oil filling when its response temperature is reached (standard 140 °C; 110 °C or 160 °C available). This protects the coupling from overheating/overpressure and disconnects motor and driven machine. Also serves as drain plug.',
      de: 'Gibt die Ölfüllung frei, sobald die Ansprechtemperatur erreicht ist (Standard 140 °C; 110 °C oder 160 °C lieferbar). Schützt die Kupplung vor Überhitzung/Überdruck und trennt Motor und Arbeitsmaschine. Dient auch als Ablassschraube.',
    },
  },
  {
    id: 'elastomers', item: '—', rotor: 'turbine', ex: 360, anchor: [207, 108, 0],
    name: { en: 'N-EUPEX flexible elements', de: 'N-EUPEX-Elastikpakete' },
    mat: { en: 'Elastomer (NBR typical) — not specified in the FLUDEX section', de: 'Elastomer (typisch NBR) — im FLUDEX-Teil nicht spezifiziert' }, tag: 'A',
    fn: {
      en: 'Flexible elements between the cams of the cover and of part 3. Transmit torque and compensate shaft misalignment. Exchangeable without axial displacement of the machines if space A (9 mm) is provided.',
      de: 'Elastische Elemente zwischen den Nocken von Deckel und Teil 3. Übertragen das Drehmoment und gleichen Wellenversatz aus. Wechselbar ohne axiale Verschiebung der Maschinen, wenn Freiraum A (9 mm) vorhanden ist.',
    },
  },
  {
    id: 'part3', item: 'Part 3', rotor: 'turbine', ex: 440, anchor: [235, 112, 0],
    name: { en: 'N-EUPEX D cam ring (part 3)', de: 'N-EUPEX-D-Nockenring (Teil 3)' },
    mat: { en: MAT.addOn, de: 'EN-GJL-250, EN-GJS-400 oder Stahl' }, tag: 'M',
    fn: {
      en: 'Cam ring of the N-EUPEX D add-on coupling, screwed to part 2. Its cams engage between the flexible elements. Size D3 = 225 mm; gap S = 4.5 mm.',
      de: 'Nockenring der N-EUPEX-D-Anbaukupplung, mit Teil 2 verschraubt. Die Nocken greifen zwischen die Elastikpakete. Größe D3 = 225 mm; Spalt S = 4,5 mm.',
    },
  },
  {
    id: 'part2', item: 'Part 2', rotor: 'turbine', ex: 530, anchor: [285, 64, 0],
    name: { en: 'N-EUPEX D hub (part 2)', de: 'N-EUPEX-D-Nabe (Teil 2)' },
    mat: { en: MAT.addOn, de: 'EN-GJL-250, EN-GJS-400 oder Stahl' }, tag: 'M',
    fn: {
      en: 'Hub on the driven-machine shaft (bore D2 up to 100 mm; Ø65 shown). Hub length NL2 = 90 mm.',
      de: 'Nabe auf der Welle der Arbeitsmaschine (Bohrung D2 bis 100 mm; dargestellt Ø65). Nabenlänge NL2 = 90 mm.',
    },
  },
  {
    id: 'retainer', item: '—', rotor: 'pump', ex: 330, anchor: [205, 20, 0],
    name: { en: 'End plate and retaining screw', de: 'Endscheibe und Halteschraube' },
    mat: { en: 'Steel (approximated)', de: 'Stahl (angenähert)' }, tag: 'A',
    fn: {
      en: 'Axially secures the hollow shaft on the motor shaft end.',
      de: 'Sichert die Hohlwelle axial auf dem Motorwellenende.',
    },
  },
  {
    id: 'chamber', item: '—', rotor: 'static', ex: 0, anchor: [85, 200, 0],
    name: { en: 'Toroidal working chamber (oil)', de: 'Torusförmiger Arbeitsraum (Öl)' },
    mat: { en: 'Mineral oil VG 22 / VG 32', de: 'Mineralöl VG 22 / VG 32' }, tag: 'M',
    fn: {
      en: 'Working circuit formed by the pump and turbine blade channels. Profile diameter ≈ 395 mm (= coupling size). The oil circulates toroidally while rotating with the wheels; it also lubricates the bearings.',
      de: 'Arbeitskreislauf aus den Schaufelkanälen von Pumpen- und Turbinenrad. Profildurchmesser ≈ 395 mm (= Baugröße). Das Öl zirkuliert torusförmig und rotiert gleichzeitig mit den Rädern; es schmiert auch die Lager.',
    },
  },
  {
    id: 'motorShaft', item: '—', rotor: 'pump', ex: -620, anchor: [-120, 30, 0], context: true,
    name: { en: 'Motor shaft (context)', de: 'Motorwelle (Kontext)' },
    mat: { en: 'Steel', de: 'Stahl' }, tag: 'A',
    fn: { en: 'Drive shaft of the IEC 225M motor, Ø60 × 140.', de: 'Antriebswelle des IEC-Motors 225M, Ø60 × 140.' },
  },
  {
    id: 'outputShaft', item: '—', rotor: 'turbine', ex: 720, anchor: [340, 32, 0], context: true,
    name: { en: 'Driven shaft (context)', de: 'Abtriebswelle (Kontext)' },
    mat: { en: 'Steel', de: 'Stahl' }, tag: 'A',
    fn: { en: 'Input shaft of the gear unit / driven machine.', de: 'Antriebswelle des Getriebes / der Arbeitsmaschine.' },
  },
];

export const COMPONENT_MAP = Object.fromEntries(COMPONENTS.map((c) => [c.id, c]));
