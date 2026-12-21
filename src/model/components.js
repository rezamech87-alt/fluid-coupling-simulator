import { MATERIALS as MAT } from '../data/fludexData.js';

/**
 * Component catalogue: names, documented material, engineering function, explode offsets.
 * Item numbers (101, 102, 103, 105, 106, 153) follow the catalogue sectional drawing (p. 13/3).
 * `rotor`: which rotating assembly the part belongs to — 'pump' (drive side), 'turbine' (output side),
 * 'cage' (bearing balls), 'static'.
 * The first list describes type FAD; FVD and FND follow below.
 * `ex`: axial explode offset in mm; `exR`: extra radial offset (mm) in the part's own rotating frame.
 * `tag`: provenance of the material statement — M documented in catalogue, A approximated/typical.
 */
const FAD_COMPONENTS = [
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
    id: 'blades101', item: '101', rotor: 'turbine', ex: -130, anchor: [58, 150, 0],
    name: { en: 'Turbine runner (radial blades of 101)', de: 'Turbinenrad (Radialschaufeln von 101)' },
    mat: { en: MAT.castAl, de: 'Aluminiumguss AlSi10Mg oder AlSi9Mg' }, tag: 'M',
    fn: {
      en: 'Driven impeller. Oil arriving from the pump at the outer radius gives up its angular momentum to the blades while flowing inward; this produces the output torque. Blade count shown is approximated.',
      de: 'Getriebenes Laufrad. Das am Außendurchmesser aus der Pumpe kommende Öl gibt beim Einwärtsströmen seinen Drall an die Schaufeln ab und erzeugt so das Abtriebsmoment. Die dargestellte Schaufelzahl ist angenähert.',
    },
  },
  {
    id: 'wheel105', item: '105', rotor: 'pump', ex: 40, anchor: [112, 150, 0],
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

/*
 * FVD and FND are driven through the housing, so pump and turbine swap places: 101/102 is the input, wheel 105 with
 * shaft 106 is the output. Shared parts are taken from the FAD list above and re-described; new parts are added.
 * Item numbers: catalogue p. 13/13 (FVD) and p. 13/14 (FND).
 */
const base = Object.fromEntries(FAD_COMPONENTS.map((c) => [c.id, c]));
const from = (id, over) => ({ ...base[id], ...over });
const addOn = { en: MAT.addOn, de: 'EN-GJL-250, EN-GJS-400 oder Stahl' };
const steelA = { en: 'Steel (approximated)', de: 'Stahl (angenähert)' };

/** Parts that FVD and FND have in common. `x0` is the axial position (mm) of the blade-wheel unit. */
function housingDriven(x0) {
  const k = 370 / 395;
  const at = (x, r) => [x0 + x * k, r * k, 0];
  return {
    housing: from('housing', {
      rotor: 'pump', anchor: at(40, 205),
      name: { en: 'Blade wheel (outer wheel)', de: 'Schaufelrad (Außenrad)' },
      fn: {
        en: 'Drive-side half of the housing. The motor drives it through the delay chamber, so its integral blades work as the pump. It always turns with the motor and is cooled by the air even when the output stands still.',
        de: 'Antriebsseitige Gehäusehälfte. Der Motor treibt sie über die Verzögerungskammer an, ihre angegossenen Schaufeln arbeiten daher als Pumpe. Sie dreht immer mit dem Motor und wird auch bei stehendem Abtrieb von der Luft gekühlt.',
      },
    }),
    blades101: from('blades101', {
      rotor: 'pump', anchor: at(58, 150),
      name: { en: 'Pump blades (integral with 101)', de: 'Pumpenschaufeln (an 101 angegossen)' },
      fn: {
        en: 'Driving blades. They accelerate the oil outward by centrifugal force and pass it to wheel 105 at the outer radius. Blade count shown is approximated.',
        de: 'Treibende Schaufeln. Sie beschleunigen das Öl durch die Fliehkraft nach außen und übergeben es am Außendurchmesser an das Rad 105. Die dargestellte Schaufelzahl ist angenähert.',
      },
    }),
    wheel105: from('wheel105', {
      rotor: 'turbine', anchor: at(112, 150),
      name: { en: 'Turbine runner (inner blade wheel)', de: 'Turbinenrad (inneres Schaufelrad)' },
      fn: {
        en: 'Driven wheel, bolted to shaft 106. The oil gives up its angular momentum here while it flows inward; this produces the output torque.',
        de: 'Getriebenes Rad, mit der Welle 106 verschraubt. Das Öl gibt hier beim Einwärtsströmen seinen Drall ab und erzeugt so das Abtriebsmoment.',
      },
    }),
    cover: from('cover', {
      rotor: 'pump', anchor: at(120, 224),
      fn: {
        en: 'Second housing half on the output side. It encloses wheel 105, turns with the motor and carries the output-side bearing and shaft seal.',
        de: 'Zweite Gehäusehälfte auf der Abtriebsseite. Sie umschließt das Rad 105, dreht mit dem Motor und trägt das abtriebsseitige Lager und den Wellendichtring.',
      },
    }),
    bearingDrive: from('bearingDrive', {
      anchor: at(18, 62),
      fn: {
        en: 'Supports the housing (input) on shaft 106 (output). The two run at different speeds, so the bearing sees the slip speed. Lubricated by the operating oil.',
        de: 'Lagert das Gehäuse (Antrieb) auf der Welle 106 (Abtrieb). Beide laufen mit unterschiedlicher Drehzahl, das Lager sieht die Schlupfdrehzahl. Geschmiert durch das Betriebsöl.',
      },
    }),
    bearingOut: from('bearingOut', { anchor: at(173, 62) }),
    sealDrive: from('sealDrive', {
      rotor: 'pump', anchor: at(3, 52),
      fn: { en: 'Seals the oil-filled interior against shaft 106 on the drive side.', de: 'Dichtet den ölgefüllten Innenraum antriebsseitig gegen die Welle 106 ab.' },
    }),
    sealOut: from('sealOut', {
      rotor: 'pump', anchor: at(190, 50),
      fn: { en: 'Seals the oil-filled interior where shaft 106 leaves the cover.', de: 'Dichtet den ölgefüllten Innenraum dort ab, wo die Welle 106 den Deckel verlässt.' },
    }),
    oring: from('oring', { rotor: 'pump', anchor: at(85, 211) }),
    bolts: from('bolts', { rotor: 'pump', anchor: at(60, 228) }),
    fusePlug: from('fusePlug', { rotor: 'pump', anchor: at(118, 240) }),
    chamber: from('chamber', {
      anchor: at(85, 200),
      fn: {
        en: 'Working circuit formed by the blade channels of 101 and 105. At standstill part of the oil waits in the delay chamber, so the working chamber starts with less oil and the torque is low at first.',
        de: 'Arbeitskreislauf aus den Schaufelkanälen von 101 und 105. Im Stillstand wartet ein Teil des Öls in der Verzögerungskammer. Der Arbeitsraum startet daher mit weniger Öl, das Drehmoment ist zunächst klein.',
      },
    }),
    holes: {
      id: 'holes', item: '—', rotor: 'pump', anchor: at(30, 95), tag: 'A',
      name: { en: 'Return holes (delay → working chamber)', de: 'Rücklaufbohrungen (Verzögerungskammer → Arbeitsraum)' },
      mat: { en: 'Holes in the cast wheel 101 (number and position approximated)', de: 'Bohrungen im Gussrad 101 (Anzahl und Lage angenähert)' },
      fn: {
        en: 'Small holes that let the oil of the delay chamber return slowly into the working chamber. Their size sets how long the soft start lasts.',
        de: 'Kleine Bohrungen, durch die das Öl aus der Verzögerungskammer langsam in den Arbeitsraum zurückläuft. Ihre Größe bestimmt, wie lange der sanfte Anlauf dauert.',
      },
    },
  };
}

/** N-EUPEX D 180, identical in FVD (drive side) and FND (output side); dx = axial position of hub part 2. */
function neupex(dx, rotor, side) {
  return {
    part2: from('part2', {
      rotor, anchor: [dx + 18, 50, 0],
      fn: side === 'drive'
        ? { en: 'Hub on the motor shaft (Ø60 × 140 shown). Hub length NL1 = 70 mm.', de: 'Nabe auf der Motorwelle (dargestellt Ø60 × 140). Nabenlänge NL1 = 70 mm.' }
        : { en: 'Hub on the end of shaft 106. Carries the cam ring, part 3.', de: 'Nabe auf dem Ende der Welle 106. Trägt den Nockenring, Teil 3.' },
    }),
    part3: from('part3', {
      rotor, anchor: [dx + 58, 90, 0],
      fn: {
        en: `Cam ring, screwed to part 2. Its cams engage between the flexible elements. Size D3 = 180 mm; gap S = ${side === 'drive' ? 4 : 5} mm.`,
        de: `Nockenring, mit Teil 2 verschraubt. Die Nocken greifen zwischen die Elastikpakete. Größe D3 = 180 mm; Spalt S = ${side === 'drive' ? 4 : 5} mm.`,
      },
    }),
    elastomers: from('elastomers', {
      item: '12', rotor, anchor: [dx + 88, 76, 0],
      fn: {
        en: 'Flexible elements between the cams of part 3 and the pocket part. They transmit the torque and compensate shaft misalignment.',
        de: 'Elastische Elemente zwischen den Nocken von Teil 3 und dem Taschenteil. Sie übertragen das Drehmoment und gleichen Wellenversatz aus.',
      },
    }),
  };
}

function fvdList() {
  const c = housingDriven(161), n = neupex(0, 'pump', 'drive');
  return [
    { ...n.part2, ex: -500 }, { ...n.part3, ex: -410 }, { ...n.elastomers, ex: -330 },
    {
      id: 'pocket', item: '—', rotor: 'pump', ex: -260, anchor: [92, 95, 0], tag: 'M', mat: addOn,
      name: { en: 'N-EUPEX pocket part', de: 'N-EUPEX-Taschenteil' },
      fn: {
        en: 'Takes the flexible elements and is flanged to the delay chamber. Passes the motor torque on to the housing.',
        de: 'Nimmt die Elastikpakete auf und ist an die Verzögerungskammer angeflanscht. Leitet das Motormoment an das Gehäuse weiter.',
      },
    },
    {
      id: 'delayChamber', item: '115', rotor: 'pump', ex: -170, anchor: [140, 120, 0], tag: 'M',
      mat: { en: MAT.castAl, de: 'Aluminiumguss AlSi10Mg oder AlSi9Mg' },
      name: { en: 'Delay chamber', de: 'Verzögerungskammer' },
      fn: {
        en: 'Ring-shaped chamber on the drive side, bolted to wheel 101. At standstill it takes part of the oil. After the start the oil runs back slowly, so the torque begins low (about 1.5 × T_N) and rises during the run-up, even if the output is blocked.',
        de: 'Ringförmige Kammer auf der Antriebsseite, mit dem Rad 101 verschraubt. Im Stillstand nimmt sie einen Teil des Öls auf. Nach dem Start läuft das Öl langsam zurück. Das Moment beginnt daher klein (etwa 1,5 × T_N) und steigt im Hochlauf, auch bei blockiertem Abtrieb.',
      },
    },
    { ...c.housing, ex: -60 }, { ...c.blades101, ex: -60 }, { ...c.holes, ex: -60 }, { ...c.wheel105, ex: 90 }, { ...c.cover, ex: 240 },
    from('hollowShaft', {
      rotor: 'turbine', ex: 430, anchor: [350, 38, 0],
      name: { en: 'Hollow shaft (output)', de: 'Hohlwelle (Abtrieb)' },
      fn: {
        en: 'Carries wheel 105 and sits on the shaft of the gear unit or driven machine (D2 up to 75 mm; Ø50 shown).',
        de: 'Trägt das Rad 105 und sitzt auf der Welle des Getriebes oder der Arbeitsmaschine (D2 bis 75 mm; dargestellt Ø50).',
      },
    }),
    { ...c.bearingDrive, ex: -10 }, { ...c.bearingOut, ex: 320 }, { ...c.sealDrive, ex: -90 }, { ...c.sealOut, ex: 365 },
    { ...c.oring, ex: 20 }, { ...c.bolts, ex: -110 }, { ...c.fusePlug, ex: 240, exR: 70 },
    from('retainer', {
      rotor: 'turbine', ex: -30, anchor: [160, 20, 0],
      fn: { en: 'Secures the hollow shaft axially on the end of the driven shaft.', de: 'Sichert die Hohlwelle axial auf dem Ende der Abtriebswelle.' },
    }),
    c.chamber,
    from('motorShaft', { rotor: 'pump', ex: -640, anchor: [-120, 30, 0] }),
    from('outputShaft', { rotor: 'turbine', ex: 620, anchor: [420, 26, 0] }),
  ];
}

function fndList() {
  const c = housingDriven(145), n = neupex(334, 'turbine', 'out');
  return [
    {
      id: 'delayChamber', item: '120', rotor: 'pump', ex: -250, anchor: [100, 122, 0], tag: 'M',
      mat: { en: 'Cast version (catalogue p. 13/14); grade not stated', de: 'Gussausführung (Katalog S. 13/14); Werkstoffsorte nicht angegeben' },
      name: { en: 'Hub carrier (large delay chamber)', de: 'Nabenträger (große Verzögerungskammer)' },
      fn: {
        en: 'Sits directly on the motor shaft and carries the coupling. Its hollow body is the large delay chamber: it holds more oil than in the FVD, so the start is softer still (about 1.3 × T_N). Long hub shown, NL1 = 145 mm for the Ø60 × 140 motor shaft.',
        de: 'Sitzt direkt auf der Motorwelle und trägt die Kupplung. Der hohle Körper ist die große Verzögerungskammer: Sie fasst mehr Öl als beim FVD, der Anlauf ist noch sanfter (etwa 1,3 × T_N). Dargestellt ist die lange Nabe, NL1 = 145 mm, für die Motorwelle Ø60 × 140.',
      },
    },
    { ...c.housing, ex: -110 }, { ...c.blades101, ex: -110 }, { ...c.holes, ex: -110 }, { ...c.wheel105, ex: 30 }, { ...c.cover, ex: 170 },
    from('hollowShaft', {
      rotor: 'turbine', ex: 330, anchor: [326, 37, 0],
      name: { en: 'Shaft (output)', de: 'Welle (Abtrieb)' },
      fn: {
        en: 'Carries wheel 105 and leads the torque out to the flexible coupling, part 2.',
        de: 'Trägt das Rad 105 und führt das Drehmoment nach außen zur elastischen Kupplung, Teil 2.',
      },
    }),
    { ...c.bearingDrive, ex: -60 }, { ...c.bearingOut, ex: 235 }, { ...c.sealDrive, ex: -140 }, { ...c.sealOut, ex: 270 },
    { ...c.oring, ex: -40 }, { ...c.bolts, ex: -170 }, { ...c.fusePlug, ex: 170, exR: 70 },
    from('retainer', {
      rotor: 'pump', ex: -190, anchor: [146, 20, 0],
      fn: { en: 'Secures the hub carrier axially on the end of the motor shaft.', de: 'Sichert den Nabenträger axial auf dem Ende der Motorwelle.' },
    }),
    { ...n.part2, ex: 420 }, { ...n.part3, ex: 480 }, { ...n.elastomers, ex: 545 },
    {
      id: 'pocket', item: '10', rotor: 'turbine', ex: 610, anchor: [428, 95, 0], tag: 'M', mat: addOn,
      name: { en: 'N-EUPEX pocket part (part 10)', de: 'N-EUPEX-Taschenteil (Teil 10)' },
      fn: {
        en: 'Takes the flexible elements and is flanged to part 11. When its screws are loosened, the coupling can be lifted out radially without moving motor or gear unit.',
        de: 'Nimmt die Elastikpakete auf und ist an Teil 11 angeflanscht. Nach dem Lösen der Schrauben lässt sich die Kupplung radial ausbauen, ohne Motor oder Getriebe zu verschieben.',
      },
    },
    {
      id: 'part11', item: '11', rotor: 'turbine', ex: 690, anchor: [490, 52, 0], tag: 'M', mat: addOn,
      name: { en: 'Output hub (part 11)', de: 'Abtriebsnabe (Teil 11)' },
      fn: {
        en: 'Hub on the shaft of the gear unit or driven machine (D2 up to 70 mm; Ø50 shown). Hub length NL2 = 70 mm.',
        de: 'Nabe auf der Welle des Getriebes oder der Arbeitsmaschine (D2 bis 70 mm; dargestellt Ø50). Nabenlänge NL2 = 70 mm.',
      },
    },
    c.chamber,
    from('motorShaft', { rotor: 'pump', ex: -420, anchor: [-120, 30, 0] }),
    from('outputShaft', { rotor: 'turbine', ex: 830, anchor: [590, 26, 0] }),
  ];
}

const delayPlug = (ex, x, r) => ({
  id: 'drain173', item: '173', rotor: 'pump', ex, anchor: [x, r, 0], tag: 'A', mat: steelA,
  name: { en: 'Oil drain plug, delay chamber', de: 'Ölablassschraube, Verzögerungskammer' },
  fn: { en: 'Drains the oil that remains in the delay chamber. Position approximated.', de: 'Lässt das Öl ab, das in der Verzögerungskammer verbleibt. Lage angenähert.' },
});

const fillPlug = (ex, x0, oil) => from('fillPlug', {
  rotor: 'pump', ex, anchor: [x0 + 20 * (370 / 395), 176 * (370 / 395), 0],
  fn: {
    en: `Two filler plugs with integral overflow protection for filling the operating oil (maximum ${oil} l for size 370).`,
    de: `Zwei Einfüllschrauben mit integriertem Überlaufschutz zum Befüllen mit Betriebsöl (maximal ${oil.replace('.', ',')} l bei Größe 370).`,
  },
});

const LISTS = {
  FAD: FAD_COMPONENTS,
  FVD: [...fvdList(), fillPlug(-85, 161, '8'), delayPlug(-170, 133, 124)],
  FND: [...fndList(), fillPlug(-140, 145, '8.2'), delayPlug(-250, 90, 126)],
};
const MAPS = Object.fromEntries(Object.entries(LISTS).map(([k, l]) => [k, Object.fromEntries(l.map((c) => [c.id, c]))]));

export const componentsFor = (type) => LISTS[type];
export const componentMapFor = (type) => MAPS[type];
