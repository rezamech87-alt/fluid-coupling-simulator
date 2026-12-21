# Hydrodynamic Fluid Coupling Simulator

An interactive 3D WebGL simulator of a constant-fill hydrodynamic fluid coupling. It follows the Föttinger principle and shows three FLUDEX layouts with an **N-EUPEX D** add-on coupling: **FAD 395**, **FVD 370** and **FND 370**, all for the same motor (225M, 45 kW, 1500 rpm).

**Try it online:** https://rezamech87-alt.github.io/fluid-coupling-simulator/ (desktop browser with WebGL 2 recommended)

> **Independent educational simulation inspired by Flender FLUDEX.** This is not an official Flender engineering or product-selection tool. Torque, temperature and filling characteristics are educational approximations, not verified Flender performance data. The oil flow is illustrative, not a CFD result.

## Run

```bash
npm install          # also installs Playwright's Chromium (for export and tests)
npm run dev          # http://127.0.0.1:5174
```

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` / `npm run preview` | Production build in `dist/` and a local preview on port 4174 |
| `npm run test:smoke` | Checks the formulas and the operating model, then runs every view, scenarios A–G and the three types in headless Chromium. Screenshots go to `screenshots/` |
| `npm run export:video` | Exports the cinematic to MP4 frame by frame (see below) |

## Coupling types

| | FAD 395 | FVD 370 | FND 370 |
|---|---|---|---|
| Motor drives | inner wheel, through the hollow shaft | housing | housing, through the hub carrier |
| Delay chamber | none | yes (part 115) | large (inside the hub carrier 120) |
| Starting torque (catalogue p. 13/15) | about 2.0 × T_N | about 1.5 × T_N | about 1.3 × T_N |
| Run-up in the simulation (85 % load, 45 kg·m²) | 17 s | 26 s | 38 s |

In the types with a delay chamber, part of the oil waits outside the working chamber at standstill. After the start it runs back through small holes, so the torque begins low and rises, even with a blocked output.

## Using it

The page has the 3D view in the middle, the chart and the value table on the right, and the operation strip below. Everything that is needed less often is behind **Settings**.

- **Type** (plate at the top left): FAD, FVD or FND. A running scenario starts again with the new type, so the types can be compared directly.
- **Views** (top bar or keys `1`–`6`): external, cutaway, transparent, exploded, oil flow, drivetrain. The cut faces are closed and hatched as in a section drawing: red = housing, grey = inner wheel, amber = oil.
- **Click a part** or a cut face to see its item number, function and material (where documented).
- **Operation**: start, stop, emergency stop, speed 0–3000 rpm, load, oil filling. Load inertia and direction of rotation are in the settings.
- **Scenarios**: A standstill, B motor start, C rated load, D load 170 %, E blocked output with drive monitoring, F less oil (75 %), G fusible plug (releases at 140 °C; the time is compressed and labelled as such).
- **Values**: speed, torque and power as *in / out / lost*, slip, efficiency, oil temperature, and the oil in the working chamber and in the delay chamber.
- **Charts** (list above the chart):
  - Torque and slip, drawn like the catalogue curves, with the present operating point
  - Motor start of the three types compared
  - Run-up; speed, torque, power, slip and temperature over time
- **Presentation** (`P`): an 82 s film with captions for the chosen type. `Esc` exits. **EN/DE** switches all texts.
- URL options: `?type=FVD`, `?mode=cutaway`, `?run=C`, `?chart=compare`, `?labels`, `?oil=velocity`, `?nodash`, `?lang=de`, `?cinematic`.

Sources and assumptions are marked in the data table: **M** manufacturer-documented, **A** assumed model, **C** calculated.

## Video export (local, deterministic)

Playwright opens the app in `?capture` mode and steps a fixed time step per frame, so wall-clock time does not affect the result. It screenshots every frame and pipes the frames into FFmpeg (`ffmpeg-static`, H.264, yuv420p).

```bash
npm run export:video                                  # 1920×1080, 30 fps, 82 s, no UI
npm run export:video -- --preset 4k --fps 60          # 3840×2160
npm run export:video -- --preset portrait --ui        # 1080×1920, with HUD and captions
npm run export:video -- --duration 60 --lang de --hw  # 60 s cut, German, Apple VideoToolbox encoder
npm run export:video -- --type FND                    # coupling type: FAD (default), FVD, FND
npm run export:video -- --seconds 5                   # quick test: first 5 s only
```

Output goes to `exports/`. On Apple Silicon, Chromium renders through ANGLE/Metal on the GPU, at about 30 frames/s for 1080p. The *Video export* section in the settings builds the command for you.

## Data provenance

All dimensions come from the Flender FLUDEX catalogue (FLE 10.4 EN) and the product page. They are stored with page references in [`src/data/fludexData.js`](src/data/fludexData.js).

| Item | Value | Source |
|---|---|---|
| FAD 395: DA / LG / L1 / D1 max / D2 max | 448 / 299 / 140 / 65 / 100 mm | Catalogue p. 13/32 (M) |
| N-EUPEX D size D3, S, A, mass | 225 mm, 4.5 mm, 9 mm, 53 kg | p. 13/32 (M) |
| FVD 370: DA / LG / NL1 / D1 max / D2 max | 420 / 341 / 70 / 80 / 75 mm | p. 13/47 (M) |
| FND 370, long hub: DA / LG / NL1 / D1 max / D2 max | 420 / 524 / 145 / 80 / 70 mm | p. 13/54 (M) |
| Mass moments of inertia, oil quantity FVD / FND | see `fludexData.js` | p. 13/17, 13/18 (M) |
| Delay chamber, starting factors | see above | p. 13/8, 13/11, 13/13–13/15 (M) |
| Assignment for 225M, 45 kW, 1500 rpm | bore 60×140, oil 7.9 l | p. 13/23 (M) |
| Slip | ≈ 2 % nominal, 2–6 % typical | Product page; p. 13/7 (M) |
| Fusible plug | 140 °C standard (continuous ≤ 85 °C), options 110 / 160 °C | p. 13/4 (M) |
| Materials | Blade wheels and housing in cast Al; shafts in steel; seals NBR/FPM | p. 13/3 (M) |

**Approximated geometry (A):**

- Toroidal working-circuit profile (mean radius 146 mm, half-width 51 mm)
- Blade counts (36 pump / 40 turbine)
- Wall thicknesses, bolt count and bolt circle
- Bearing and seal sizes
- Claw count of the N-EUPEX coupling

The FND is shown with the long hub, because the standard hub does not take the Ø60 × 140 shaft of the 225M motor. The FVD and FND use the same blade-wheel unit, scaled from size 395 to 370.

These are scaled to the documented outer dimensions but are not taken from manufacturer drawings.

**Operating model (A):**

- Coupling torque: `T = K·FG^4.5·ω₁²·(1 − e^(−s/s₀))`. The exponent 4.5 is fitted to the filling curves on p. 13/8; K is calibrated so that FG 80 % gives about 2 % slip at T_N ≈ 290 N·m (45 kW at 1480 rpm)
- Delay chamber: 10 % (FVD) or 17 % (FND) of the filling waits at standstill and returns with a time constant of 14 s or 18 s. These values are assumed; they are chosen so that the start matches the catalogue curves (p. 13/11)
- Two-inertia drive with a speed-controlled motor
- Lumped thermal model `C·dϑ/dt = P_V − hA(n)·Δϑ`

The gear ratio (25) and the conveyor are assumed context.

**Formulas (C):**

- `s = 100·(n₁−n₂)/n₁`
- `ω = 2πn/60`
- `P = T·n/9550`
- `P_V = P₁ − P₂`
- `η = 100·P₂/P₁ ≈ n₂/n₁`
- Values at zero speed or zero power are shown as "—", so no division by zero occurs.

## Structure

```
src/data/fludexData.js       documented values (M), model constants (A)
src/model/                   geometry (revolve profiles, blades, bolts, N-EUPEX), PBR materials, filled cut faces, drivetrain
src/flow/oilFlow.js          toroidal particle kinematics, streamlines, arrows, oil body, plug spray
src/sim/                     operating model, scenarios A–G
src/views/viewController.js  modes, cut planes, transparency, exploded, picking, labels
src/ui/                      controls, value table, charts, EN/DE strings
src/cinematic/cinematic.js   82 s deterministic timeline
scripts/                     export-video.mjs, smoke-test.mjs
```

## Limitations

- The flow is a kinematic visualization of the documented circulation principle. It is not a CFD solution.
- Torque, slip, startup and temperature figures come from the simplified model above. Do not use them for selection or design. Use the manufacturer's selection tools and documentation for that.
- A prolonged stall is not safe. Scenario G shows why thermal protection exists. It is not an operating mode.
