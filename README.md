# Hydrodynamic Fluid Coupling Simulator

An interactive 3D WebGL simulator of a constant-fill hydrodynamic fluid coupling. It follows the Föttinger principle and the **type FAD, size 395** layout with an **N-EUPEX D** add-on coupling.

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
| `npm run test:smoke` | Checks the formulas and the operating model, then runs every mode and scenarios A–G in headless Chromium. Screenshots go to `screenshots/` |
| `npm run export:video` | Exports the cinematic to MP4 frame by frame (see below) |

## Using it

- **Modes** (top bar or keys `1`–`6`):
  - **External**
  - **Cutaway**: a quarter of the housing is removed and the section faces are shown in red
  - **Transparent**: the housing fades and its outline stays visible
  - **Exploded**: parts move apart along the axis in assembly order
  - **Hydrodynamic flow**: velocity-coloured particles, streamlines, the 5-step circulation markers and arrows
  - **Drivetrain**: motor → coupling → bevel-helical gear unit → belt conveyor
- **Click a part** to see its item number, material (where documented) and function. The *Components* list in the panel does the same.
- **Operation**:
  - Start/stop, emergency stop (a demonstration with a motor-side brake), direction of rotation
  - Input speed 0–3000 rpm, driven load, load inertia, oil filling level
- **Scenarios A–G**:
  - A: Standstill
  - B: Startup
  - C: Normal operation
  - D: Increased load
  - E: Overload / blocked output with drive monitoring
  - F: Reduced filling
  - G: Thermal protection. The fusible plug releases at 140 °C and an educational inset explains the plug. Thermal time is compressed and labelled as compressed.
- **Visualization**:
  - Animation speed: rotation is shown slowed down stroboscopically, while every displayed value is real-time
  - Housing transparency
  - Oil style (amber or relative velocity)
  - Toggles for streamlines, labels, auto-rotate and AO quality
- **Live values**: speeds, slip, torques, powers, power loss, efficiency and estimated oil temperature. Each value carries a **C** (calculated), **A** (assumed model) or **M** (manufacturer-documented) tag.
- **Charts** (bottom dock):
  - Speed, torque, slip, power and temperature against time
  - Torque against slip, with an FG 55–80 % family and the load line
  - Startup acceleration curve
- **Presentation** (`P`): an 82 s cinematic in 10 scenes with captions. **EN/DE** switches all text. `Esc` exits.
- URL options: `?mode=cutaway`, `?run=C`, `?labels`, `?oil=velocity`, `?nodash`, `?lang=de`, `?cinematic`.

## Video export (local, deterministic)

Playwright opens the app in `?capture` mode and steps a fixed time step per frame, so wall-clock time does not affect the result. It screenshots every frame and pipes the frames into FFmpeg (`ffmpeg-static`, H.264, yuv420p).

```bash
npm run export:video                                  # 1920×1080, 30 fps, 82 s, no UI
npm run export:video -- --preset 4k --fps 60          # 3840×2160
npm run export:video -- --preset portrait --ui        # 1080×1920, with HUD and captions
npm run export:video -- --duration 60 --lang de --hw  # 60 s cut, German, Apple VideoToolbox encoder
npm run export:video -- --seconds 5                   # quick test: first 5 s only
```

Output goes to `exports/`. On Apple Silicon, Chromium renders through ANGLE/Metal on the GPU, at about 30 frames/s for 1080p. The *Export* section of the panel builds the command for you.

## Data provenance

All dimensions come from the Flender FLUDEX catalogue (FLE 10.4 EN) and the product page. They are stored with page references in [`src/data/fludexData.js`](src/data/fludexData.js).

| Item | Value | Source |
|---|---|---|
| FAD 395: DA / LG / L1 / D1 max / D2 max | 448 / 299 / 140 / 65 / 100 mm | Catalogue p. 13/32 (M) |
| N-EUPEX D size D3, S, A, mass | 225 mm, 4.5 mm, 9 mm, 53 kg | p. 13/32 (M) |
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

These are scaled to the documented outer dimensions but are not taken from manufacturer drawings.

**Operating model (A):**

- Coupling torque: `T = K·f(FG)·ω₁²·(1 − e^(−s/s₀))`, calibrated so that FG 80 % gives about 2 % slip at T_N ≈ 290 N·m (45 kW at 1480 rpm)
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
src/model/                   geometry (revolve profiles, blades, bolts, N-EUPEX), PBR materials, drivetrain
src/flow/oilFlow.js          toroidal particle kinematics, streamlines, arrows, oil body, plug spray
src/sim/                     operating model, scenarios A–G
src/views/viewController.js  modes, cut planes, transparency, exploded, picking, labels
src/ui/                      panel, HUD, charts, EN/DE strings
src/cinematic/cinematic.js   82 s deterministic timeline
scripts/                     export-video.mjs, smoke-test.mjs
```

## Limitations

- The flow is a kinematic visualization of the documented circulation principle. It is not a CFD solution.
- Torque, slip, startup and temperature figures come from the simplified model above. Do not use them for selection or design. Use the manufacturer's selection tools and documentation for that.
- A prolonged stall is not safe. Scenario G shows why thermal protection exists. It is not an operating mode.
