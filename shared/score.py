"""Synced procedural mechanical sound score for Manus HX-9 (25.0s fast-paced film).
Reads every beat timestamp directly from ../dex-hand-film/timeline.json so audio
never drifts from visuals. Mastered automatically to -14 LUFS via run_sfx.py.

    python run_sfx.py shared/score.py
"""

import os

from sfx.score_kit import airy, bang, bed, chords, hz, motor, puff, rattle, thud
from sfx.synth import chime, click, whoosh

TIMELINE = "../dex-hand-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "manus-hx9-score.wav")
TARGET_LUFS = -14.0
SEED = 42

# Crisp modern kinetic harmonic progression in F minor / Ab major (116 BPM)
CHORDS = chords(
    "Fm9:F2 C3 Eb3 G3 Ab3/F1",
    "Dbmaj7:Db2 Ab2 C3 F3/Db1",
    "Abmaj7:Ab2 Eb3 G3 C4/Ab1",
    "Eb6sus:Eb2 Bb2 C3 F3/Eb1",
)
MOTIF = [(0.5, hz("C5")), (1.5, hz("Eb5")), (2.25, hz("G5")), (3.0, hz("F5"))]

# Every operator cursor click timestamp (matches FILM_EVENTS in shared/film-cut.js)
CLICKS = (
    0.25, 0.45, 0.65, 0.90,
    4.20, 4.55, 4.80, 5.05,
    6.80, 7.35, 10.20,
    13.40, 13.80,
    16.80, 17.15, 17.50,
    19.75, 20.05, 20.30, 20.45,
    22.85, 23.10, 23.35, 23.60, 23.85,
)


def score(mix, tl):
    dur = tl["duration"]
    b = tl["beats"]

    # Energetic 116 BPM kinetic underscore bed (drums enter from bar 0 right on the hook!)
    left, right, low, drums = bed(
        dur,
        116,
        CHORDS,
        MOTIF,
        motif_voice="blip",
        kicks=(0, 1.5, 2.75),
        snares=(1, 3),
        hats=8,
        swing=0.04,
        drums_from=0,
        keys_vel=0.72,
        keys_lp=3800,
    )
    mix.put_stereo(0, left, right, 0.13)
    mix.put(0, low, 0.13)
    mix.put(0, drums, 0.055)

    # 1. 0.25s EXPLODE HOOK — punchy low impact + air burst + metallic hardware scatter
    t_hook = b["hook_explode"]
    mix.put(t_hook, bang(0.95, seed=1), 0.14)
    mix.put(t_hook, whoosh(0.55, 280, 2200, peak=0.35), 0.09)
    mix.put(t_hook + 0.06, rattle(0.95, rate=28.0, f=3400, seed=2, level=0.8), 0.055)

    # 2. 4.20s Snap-back + 4.55s CORE OPEN clamshell bloom + POWER GRIP servo load
    t_snap = b["explode_off_1"]
    mix.put(t_snap, whoosh(0.45, 1800, 320, peak=0.65), 0.075)
    mix.put(t_snap + 0.36, thud(82, 0.08, 0.35), 0.11)

    t_open = b["core_open"]
    mix.put(t_open, airy(0.65, 420, 1900, 0.8), 0.06)
    mix.put(t_open + 0.10, motor(1.85, 240, 1550, 19), 0.032)

    # 3. 6.80s CORE macro zoom (5-gear transmission) + tendons highlight
    t_core = b["view_core"]
    mix.put(t_core, whoosh(0.50, 360, 1650, peak=0.45), 0.065)
    mix.put(t_core + 0.25, motor(2.4, 290, 1800, 22), 0.024)

    # 4. 10.20s WRIST planetary stage glide
    t_wrist = b["view_wrist"]
    mix.put(t_wrist, whoosh(0.50, 480, 1500, peak=0.45), 0.06)
    mix.put(t_wrist + 0.20, motor(2.3, 210, 1300, 15), 0.028)

    # 5. 13.40s PRECISION PINCH + KNUCKLE bevel differential macro
    t_pinch = b["seq_pinch"]
    mix.put(b["view_knuckle"], whoosh(0.52, 340, 1750, peak=0.45), 0.065)
    mix.put(t_pinch + 0.25, motor(1.9, 320, 2100, 24), 0.026)
    mix.put(t_pinch + 1.85, thud(110, 0.05, 0.22), 0.075)  # subtle tactile pinch contact

    # 6. 16.80s X-RAY + ACTUATORS helical ball-screw close-up + SPREAD clench
    mix.put(b["xray_on"], puff(0.85), 0.055)
    mix.put(b["view_actuators"], whoosh(0.48, 1400, 380, peak=0.5), 0.065)
    mix.put(b["seq_spread"], motor(1.85, 260, 1700, 21), 0.034)

    # 7. 19.75s HERO pull-back + 20.05s GRAND EXPLODED FINALE
    mix.put(b["view_hero_finale"], whoosh(0.55, 320, 1950, peak=0.45), 0.07)
    t_exp2 = b["explode_finale"]
    mix.put(t_exp2, bang(0.90, seed=7), 0.13)
    mix.put(t_exp2 + 0.05, rattle(0.85, rate=26.0, f=3600, seed=8, level=0.75), 0.05)

    # 8. 22.85s REASSEMBLY + 23.85s crisp mechanical lock + resolved harmonic chime
    t_re = b["reassemble"]
    mix.put(t_re, whoosh(0.65, 2100, 280, peak=0.70), 0.085)
    mix.put(t_re + 0.08, rattle(0.60, rate=24.0, f=3000, seed=9, level=0.65), 0.045)
    mix.put(b["end_lock"] - 0.12, thud(78, 0.09, 0.36), 0.12)
    mix.put(b["end_lock"], chime([hz("F4"), hz("C5"), hz("G5")], dur=1.2, tau=0.45), 0.055)

    # Tactile mechanical UI clicks on every operator press
    for t in CLICKS:
        mix.put(t, click(2500, 0.022), 0.05)
