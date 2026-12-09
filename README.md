# Robotic Hands — Manus HX-9

Interactive 3D simulator of a 22-DOF tendon-driven robotic hand built with Three.js.

![Manus HX-9 3D Teardown Demo](assets/preview.gif)

**[Download / Watch Full 1080p 60fps Video with Audio (MP4)](assets/manus-hx9-25s-60fps.mp4)**

## Overview

- **22 DOF & 34 Meshing Gears:** 36T pedestal index ring, 6 forearm BLDC drive spur gears, 3-planet epicyclic wrist gearbox (`32T` ring / `12T` sun / `3×10T` planets), 5-gear palm coaxial transmission, 90° bevel thumb differential, and exposed knuckle gears.
- **Forearm-Mounted Actuation:** 6 helical ball-screw actuators drive braided flexor tendons routed through the 2-DOF wrist gimbal over brass carpal pulleys into all 5 fingers.
- **Interactive Teardown:** Switch between grasp modes (`Power Grip`, `Pinch`, `Dex Wave`, `Spread`), open the hinged clamshell carapace (`Core Open`), burst all sub-assemblies radially (`Exploded`), toggle `X-Ray`, orbit/zoom freely, and inspect real-time joint/tension telemetry.

## Run Locally

Open [`dist/dex-hand.html`](dist/dex-hand.html) directly in any modern browser (offline self-contained build), or serve the folder locally:

```bash
python -m http.server 8765 --directory dist
```

Then open `http://localhost:8765/dex-hand.html`.

## Controls

- **Drag / Scroll:** Orbit & zoom camera
- **`1` – `6`:** Switch assembly camera views (`Hero`, `Core`, `Wrist`, `Actuators`, `Knuckle`, `Top`)
- **`C`:** Core Open (hinged shells)
- **`E`:** Exploded teardown view
- **`X`:** X-Ray shells
- **`T`:** Highlight flexor tendons
- **`L`:** Toggle callout labels
- **`O`:** Toggle turntable orbit
- **`Space`:** Play / pause actuation

## Project Structure

```text
├── main.js                 # Live interactive entry
├── shared/
│   ├── kin.js              # 22-DOF kinematics, pulley excursion & telemetry model
│   ├── gears.js            # Procedural spur, ring, bevel gear & helical screw generators
│   ├── materials.js        # Surface materials, harmonic servo drum & part registry
│   ├── forearm.js          # Forearm actuator bay, wiring loom & 2-DOF planetary wrist
│   ├── fingers.js          # Palm 5-gear core, hinged shells, 4 fingers & 4-DOF thumb
│   ├── hand.js             # Unified hand assembly
│   ├── stage.js            # Studio lighting, VSM shadows & GTAO render pipeline
│   ├── console.js          # 1600x900 telemetry HUD & 2D kinematic schematic
│   ├── film.js             # Camera presets & auto-tour choreography
│   ├── film-cut.js         # 25s film timeline & eased render(t) driver
│   ├── live.js             # Interactive runtime & controls
│   └── score.py            # Synced procedural mechanical sound score
├── dex-hand-film/          # 60fps film entry & beat timeline
├── dist/dex-hand.html      # Offline single-file build
└── assets/                 # Demo GIF preview & 1080p 60fps MP4
```
