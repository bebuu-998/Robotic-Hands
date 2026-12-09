// Manus HX-9 Choreographed Auto-Tour & Film Director (30 s loop).
// Defines all 6 assembly camera presets, timed tour events, virtual operator cursor,
// precomputed tension curves, and 3D-to-2D margin callout layout.
import {DISPLAY, SEQS} from './console.js';
import {SEQ, solveHand} from './kin.js';

export const DURATION = 30.0;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

// Camera presets (az, el in degrees; d in metres; tx/ty/tz world target; sx/sy view offset in px)
// All 6 presets frame cleanly between the left/right columns and above the y=764 bottom console.
export const VIEW_FN = {
  hero: (s) => ({
    tx: 0,
    ty: 0.165,
    tz: 0.005,
    az: -26 + Math.sin(s * 0.35) * 4,
    el: 12 + Math.cos(s * 0.28) * 1.5,
    d: 1.21,
    sx: 0,
    sy: 98,
  }),
  core: (s) => ({
    tx: -0.002,
    ty: 0.246,
    tz: 0.008,
    az: -12 + Math.sin(s * 0.45) * 7,
    el: 10,
    d: 0.34,
    sx: 0,
    sy: 22,
  }),
  wrist: (s) => ({
    tx: 0,
    ty: 0.186,
    tz: 0.006,
    az: -24 + Math.sin(s * 0.45) * 8,
    el: 14,
    d: 0.34,
    sx: 0,
    sy: 24,
  }),
  actuators: (s) => ({
    tx: 0,
    ty: 0.104,
    tz: 0.006,
    az: -28 + Math.sin(s * 0.4) * 6,
    el: 10,
    d: 0.42,
    sx: 0,
    sy: 24,
  }),
  knuckle: (s) => ({
    tx: -0.028,
    ty: 0.278,
    tz: 0.034,
    az: -62 + Math.sin(s * 0.35) * 5,
    el: 9,
    d: 0.40,
    sx: 0,
    sy: 24,
  }),
  top: (s) => ({
    tx: -0.006,
    ty: 0.248,
    tz: 0.024,
    az: -12 + Math.sin(s * 0.3) * 6,
    el: 68,
    d: 0.70,
    sx: 0,
    sy: 26,
  }),
};

// 30 s choreographed dramatic tour:
//   0.0–3.2s : HERO solid ceramic-white hand running POWER GRIP
//   3.2s     : CORE OPEN + LABELS (clamshell petals bloom open -> neural cable core & 5-gear train)
//   6.8s     : CORE macro view + TENDONS +
//   10.6s    : PINCH + KNUCKLE macro (orange servo drums + 90 deg bevel differential + thumb-index pinch)
//   14.6s    : X-RAY + ACTUATORS macro (3D helical ball-screws + orange cartridges)
//   18.6s    : X-RAY off, CORE OPEN off, EXPLODED on + DEX WAVE + HERO + TURNTABLE (radial CAD teardown)
//   25.8s    : EXPLODED off, TURNTABLE off, TENDONS + off, LABELS off -> clean HERO reassembly
export const TOUR_EVENTS = [
  {t: 3.2, kind: 'disp', k: 'coreopen'},
  {t: 4.0, kind: 'disp', k: 'labels'},
  {t: 6.8, kind: 'view', k: 'core'},
  {t: 7.6, kind: 'disp', k: 'tendons'},
  {t: 10.6, kind: 'seq', k: 'pinch'},
  {t: 11.4, kind: 'view', k: 'knuckle'},
  {t: 14.6, kind: 'disp', k: 'xray'},
  {t: 15.4, kind: 'view', k: 'actuators'},
  {t: 18.6, kind: 'disp', k: 'xray'},
  {t: 19.0, kind: 'disp', k: 'coreopen'},
  {t: 19.4, kind: 'view', k: 'hero'},
  {t: 19.8, kind: 'disp', k: 'exploded'},
  {t: 20.4, kind: 'seq', k: 'wave'},
  {t: 21.0, kind: 'disp', k: 'orbit'},
  {t: 25.8, kind: 'disp', k: 'exploded'},
  {t: 26.4, kind: 'disp', k: 'orbit'},
  {t: 27.0, kind: 'disp', k: 'tendons'},
  {t: 27.6, kind: 'disp', k: 'labels'},
];

export const eventBtnKey = (e) => {
  if (e.kind === 'view') return `view_${e.k}`;
  if (e.kind === 'disp') return `disp_${e.k}`;
  return e.k;
};

export function seqAt(t) {
  let seq = 'power';
  let t0 = 0;
  for (const e of TOUR_EVENTS) {
    if (e.kind === 'seq' && t >= e.t) {
      seq = e.k;
      t0 = e.t;
    }
  }
  const dur = SEQ[seq].dur;
  return {seq, tau: (t - t0) % dur};
}

export function viewAt(t) {
  let v = 'hero';
  let t0 = 0;
  for (const e of TOUR_EVENTS) {
    if (e.kind === 'view' && t >= e.t) {
      v = e.k;
      t0 = e.t;
    }
  }
  return [t0, v];
}

export function displayAt(t) {
  const d = Object.fromEntries(DISPLAY.map((k) => [k, 0]));
  for (const e of TOUR_EVENTS) {
    if (e.kind === 'disp' && t >= e.t) d[e.k] = d[e.k] ? 0 : 1;
  }
  return d;
}

export function camAt(t, orbitOn) {
  const [t0, v] = viewAt(t);
  const tgt = {...VIEW_FN[v](t - t0)};
  if (orbitOn) {
    let ot = t0;
    for (const e of TOUR_EVENTS) {
      if (e.kind === 'disp' && e.k === 'orbit' && t >= e.t) ot = e.t;
    }
    tgt.az += (t - ot) * 26;
  }
  return tgt;
}

// Precompute 41-point tension curves for each sequence
const TENSION_CURVES = Object.fromEntries(
  SEQS.map((name) => {
    const dur = SEQ[name].dur;
    const pts = [];
    for (let i = 0; i <= 40; i++) pts.push(solveHand(name, (i / 40) * dur).peakTensionN);
    return [name, pts];
  }),
);

// Smooth virtual operator cursor visiting each tour event button
export function makeCursor(spots) {
  const home = [1218, 480];
  return (t) => {
    let prev = {t: -2, pt: home};
    let next = null;
    for (const e of TOUR_EVENTS) {
      const pt = spots[eventBtnKey(e)] || home;
      if (e.t <= t) prev = {t: e.t, pt};
      else {
        next = {t: e.t, pt};
        break;
      }
    }
    const lead = 0.6;
    let x = prev.pt[0];
    let y = prev.pt[1];
    if (next && t > next.t - lead) {
      const k = ss(next.t - lead, next.t - 0.05, t);
      x = prev.pt[0] + (next.pt[0] - prev.pt[0]) * k;
      y = prev.pt[1] + (next.pt[1] - prev.pt[1]) * k;
    } else if (t < 0.75) {
      x = home[0];
      y = home[1];
    }
    const sinceClick = t - prev.t;
    const press = sinceClick >= -0.04 && sinceClick <= 0.14;
    const ring = sinceClick >= 0 && sinceClick < 0.55 ? 1 - sinceClick / 0.55 : 0;
    return {x, y, press, ring, ringX: prev.pt[0], ringY: prev.pt[1]};
  };
}

// 3D engineering callouts positioned cleanly in open left (x=345) & right (x=1045) stage margins
const CALLOUT_DEFS = [
  {key: 'tactile', name: 'TACTILE SENSOR ARRAY', sub: 'CAPACITIVE · 0–18 N', label: [1045, 180], w: 184},
  {key: 'knuckle', name: 'KNUCKLE SERVO DRUMS', sub: '12T GEARS · MCP / PIP', label: [345, 225], w: 180},
  {key: 'thumb', name: '90° BEVEL DIFFERENTIAL', sub: '16T CONICAL · 4-DOF THUMB', label: [345, 405], w: 188},
  {key: 'tendons', fallback: 'core', name: 'NEURAL PALM CORE', sub: '5-GEAR CLAMSHELL STAGE', label: [1045, 355], w: 184},
  {key: 'wrist', name: '3-PLANET WRIST STAGE', sub: '32T RING · 12T SUN · 2-DOF', label: [1045, 510], w: 188},
  {key: 'actuators', name: '6× HELICAL BALL-SCREWS', sub: 'BLDC CARTRIDGE DRIVES', label: [345, 560], w: 188},
];

export function makeConsoleFrame(ui, st) {
  return (T, opts) => {
    const m = opts.mech;
    const callouts = CALLOUT_DEFS.map((c) => {
      let world = null;
      try {
        world = st.hand.anchorWorld(c.key);
      } catch {
        if (c.fallback) {
          try {
            world = st.hand.anchorWorld(c.fallback);
          } catch {
            world = null;
          }
        }
      }
      const pt = world ? st.project(world[0], world[1], world[2]) : null;
      const inView = pt && pt[0] > 325 && pt[0] < 1275 && pt[1] > 105 && pt[1] < 745;
      return {
        ...c,
        at: inView ? pt : null,
        o: inView ? opts.labels : 0,
      };
    });
    ui.update({
      runtime: T,
      seq: opts.seq,
      tau: opts.tau,
      prog: m.prog,
      mech: m,
      tensionCurve: TENSION_CURVES[opts.seq],
      view: opts.view,
      display: opts.display,
      paused: opts.paused,
      speed: opts.speed,
      speedK: opts.speedK,
      callouts,
      cursor: opts.cursor,
    });
  };
}

export {wrap};
