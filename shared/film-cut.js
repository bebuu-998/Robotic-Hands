// Manus HX-9 — 25.0s Fast-Paced Viral Film Choreography Engine (Pure render(t)).
// Starts with an immediate 0.25s EXPLODE hook, then sweeps seamlessly through
// CORE OPEN clamshell bloom, 5-gear palm macro, 3-planet wrist gimbal, precision
// thumb-index pinch + 90° bevel gears, X-ray helical ball-screws, grand exploded
// finale orbit, and crisp reassembly lock. Zero state carried between frames.
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, SEQS, VIEWS} from './console.js';
import {VIEW_FN, wrap} from './film.js';
import {SEQ, solveHand} from './kin.js';
import {createHandStage} from './stage.js';

export const FILM_DURATION = 25.0;
const W = 1600;
const H = 900;
const D2R = Math.PI / 180;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const easeOutQuart = (x) => {
  const u = clamp(x, 0, 1);
  return 1 - Math.pow(1 - u, 4);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));

// Fast-paced 25s operator click script (every timestamp matches timeline.json!)
export const FILM_EVENTS = [
  {t: 0.25, kind: 'disp', k: 'exploded'},
  {t: 0.45, kind: 'seq', k: 'wave'},
  {t: 0.65, kind: 'disp', k: 'orbit'},
  {t: 0.90, kind: 'disp', k: 'labels'},

  {t: 4.20, kind: 'disp', k: 'exploded'}, // snap back!
  {t: 4.55, kind: 'disp', k: 'coreopen'}, // bloom clamshell!
  {t: 4.80, kind: 'seq', k: 'power'},
  {t: 5.05, kind: 'disp', k: 'orbit'}, // stop turntable for macro lock

  {t: 6.80, kind: 'view', k: 'core'},
  {t: 7.35, kind: 'disp', k: 'tendons'},

  {t: 10.20, kind: 'view', k: 'wrist'},

  {t: 13.40, kind: 'seq', k: 'pinch'},
  {t: 13.80, kind: 'view', k: 'knuckle'},

  {t: 16.80, kind: 'disp', k: 'xray'},
  {t: 17.15, kind: 'view', k: 'actuators'},
  {t: 17.50, kind: 'seq', k: 'spread'},

  {t: 19.75, kind: 'view', k: 'hero'},
  {t: 19.90, kind: 'disp', k: 'xray'},
  {t: 19.95, kind: 'disp', k: 'coreopen'},
  {t: 20.05, kind: 'disp', k: 'exploded'},
  {t: 20.30, kind: 'seq', k: 'wave'},
  {t: 20.45, kind: 'disp', k: 'orbit'},

  {t: 22.85, kind: 'disp', k: 'exploded'},
  {t: 23.10, kind: 'disp', k: 'orbit'},
  {t: 23.35, kind: 'disp', k: 'tendons'},
  {t: 23.60, kind: 'disp', k: 'labels'},
  {t: 23.85, kind: 'seq', k: 'power'},
];

const eventBtnKey = (e) => (e.kind === 'view' ? `view_${e.k}` : e.kind === 'disp' ? `disp_${e.k}` : e.k);

// Pure function: toggle state + smoothly eased 0..1 float for any display toggle!
function evalDisplay(t) {
  const on = Object.fromEntries(DISPLAY.map((k) => [k, 0]));
  const lastChange = Object.fromEntries(DISPLAY.map((k) => [k, -10]));
  for (const e of FILM_EVENTS) {
    if (e.kind === 'disp' && t >= e.t) {
      on[e.k] = on[e.k] ? 0 : 1;
      lastChange[e.k] = e.t;
    }
  }
  const smooth = {};
  for (const k of DISPLAY) {
    const dt = t - lastChange[k];
    const dur = k === 'exploded' ? 0.72 : k === 'coreopen' ? 0.65 : 0.45;
    if (lastChange[k] < 0) smooth[k] = 0;
    else {
      const u = easeOutQuart(dt / dur);
      smooth[k] = on[k] ? u : 1 - u;
    }
  }
  return {on, smooth};
}

// Pure function: active sequence and accelerated local tau (1.6x pace so every grasp visibly completes in its 3s beat!)
function evalSeq(t) {
  let seq = 'power';
  let t0 = 0;
  let offset = 0;
  for (const e of FILM_EVENTS) {
    if (e.kind === 'seq' && t >= e.t) {
      seq = e.k;
      t0 = e.t;
      // Start pinch slightly pre-positioned so full pinch lock lands right inside the knuckle macro!
      offset = e.k === 'pinch' ? 1.2 : e.k === 'spread' ? 1.8 : e.k === 'power' && e.t > 1 ? 1.1 : 0;
    }
  }
  const dur = SEQ[seq].dur;
  const pace = seq === 'wave' ? 1.65 : seq === 'power' && t > 23.5 ? 0.45 : 1.55;
  const tau = ((t - t0) * pace + offset) % dur;
  return {seq, tau};
}

// Pure function: smooth blended camera across all view transitions + dynamic turntable orbit!
function evalCam(t, orbitOn) {
  const views = [{t: -5, v: 'hero'}];
  for (const e of FILM_EVENTS) {
    if (e.kind === 'view') views.push({t: e.t, v: e.k});
  }
  let idx = 0;
  for (let i = 0; i < views.length; i++) {
    if (t >= views[i].t) idx = i;
  }
  const cur = views[idx];
  const prev = views[Math.max(0, idx - 1)];
  const curCam = {...VIEW_FN[cur.v](Math.max(0, t - cur.t))};

  // Smooth 0.72s transition from previous camera view
  const blend = ss(cur.t, cur.t + 0.72, t);
  if (idx > 0 && blend < 0.999) {
    const prevCam = {...VIEW_FN[prev.v](Math.max(0, t - prev.t))};
    for (const k of ['tx', 'ty', 'tz', 'el', 'd', 'sx', 'sy']) {
      curCam[k] = prevCam[k] + (curCam[k] - prevCam[k]) * blend;
    }
    curCam.az = prevCam.az + wrap(curCam.az - prevCam.az) * blend;
  }

  // Compute accumulated turntable angle analytically (pure function of t!)
  let orbitAngle = 0;
  let segStart = null;
  for (const e of FILM_EVENTS) {
    if (e.kind === 'disp' && e.k === 'orbit') {
      if (e.t >= t) break;
      if (segStart === null) segStart = e.t;
      else {
        orbitAngle += (e.t - segStart) * 34;
        segStart = null;
      }
    }
  }
  if (segStart !== null) orbitAngle += (t - segStart) * 34;
  // Blend turntable spin out smoothly when transitioning into macro views (4.8..19.7s) and at reassembly (22.8..25s)
  const orbitMask =
    (1 - ss(4.9, 5.6, t)) + ss(20.3, 20.9, t) * (1 - ss(23.0, 23.9, t));
  curCam.az += orbitAngle * clamp(orbitMask, 0, 1);

  // Subtle dynamic dolly-in punch during explode hook & finale for extra kinetic energy!
  const hookZoom = ss(0.25, 1.1, t) * (1 - ss(3.8, 4.5, t));
  curCam.d *= 1 - hookZoom * 0.04;

  return {cam: curCam, view: cur.v, since: Math.max(0, t - cur.t)};
}

// Precompute tension curves
const TENSION_CURVES = Object.fromEntries(
  SEQS.map((name) => {
    const dur = SEQ[name].dur;
    const pts = [];
    for (let i = 0; i <= 40; i++) pts.push(solveHand(name, (i / 40) * dur).peakTensionN);
    return [name, pts];
  }),
);

// Virtual operator cursor
function makeFilmCursor(spots) {
  const home = [1220, 560];
  return (t) => {
    let prev = {t: -2, pt: home};
    let next = null;
    for (const e of FILM_EVENTS) {
      const pt = spots[eventBtnKey(e)] || home;
      if (e.t <= t) prev = {t: e.t, pt};
      else {
        next = {t: e.t, pt};
        break;
      }
    }
    const lead = 0.28;
    let x = prev.pt[0];
    let y = prev.pt[1];
    if (next && t > next.t - lead) {
      const k = ss(next.t - lead, next.t - 0.03, t);
      x = prev.pt[0] + (next.pt[0] - prev.pt[0]) * k;
      y = prev.pt[1] + (next.pt[1] - prev.pt[1]) * k;
    } else if (t < 0.05) {
      x = home[0];
      y = home[1];
    }
    const sinceClick = t - prev.t;
    const press = sinceClick >= -0.02 && sinceClick <= 0.10;
    const ring = sinceClick >= 0 && sinceClick < 0.42 ? 1 - sinceClick / 0.42 : 0;
    return {x, y, press, ring, ringX: prev.pt[0], ringY: prev.pt[1]};
  };
}

const CALLOUT_DEFS = [
  {key: 'tactile', name: 'TACTILE SENSOR ARRAY', sub: 'CAPACITIVE · 0–18 N', label: [1045, 185], w: 185},
  {key: 'knuckle', name: 'KNUCKLE SERVO DRUMS', sub: '12T GEARS · MCP / PIP', label: [345, 235], w: 175},
  {key: 'thumb', name: '90° BEVEL DIFFERENTIAL', sub: '16T CONICAL · 4-DOF THUMB', label: [345, 415], w: 190},
  {key: 'tendons', name: 'NEURAL PALM CORE', sub: '5-GEAR CLAMSHELL STAGE', label: [1045, 365], w: 188},
  {key: 'wrist', name: '3-PLANET WRIST STAGE', sub: '32T RING · 12T SUN · 2-DOF', label: [1045, 515], w: 190},
  {key: 'actuators', name: '6× HELICAL BALL-SCREWS', sub: 'BLDC CARTRIDGE DRIVES', label: [345, 580], w: 192},
];

const CSS = `
html,body{background:#f5f3ee;overflow:hidden}
#app{position:absolute!important;inset:auto!important;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0}
`;

export function runFilm() {
  const DEFAULTS = {
    duration: FILM_DURATION,
    fps: 60,
    hud: {enabled: false},
    director: {enabled: false},
  };

  runSim(DEFAULTS, async ({canvas}) => {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const app = document.getElementById('app');
    const st = createHandStage({canvas});
    const ui = createConsole(app);

    const spots = {...ui.spots};
    for (const v of VIEWS) spots[`view_${v}`] = ui.viewSpots[v];
    for (const d of DISPLAY) spots[`disp_${d}`] = ui.dispSpots[d];
    const cursorAt = makeFilmCursor(spots);

    const resize = () => {
      const scale = Math.min(innerWidth / W, innerHeight / H);
      app.style.transform = `translate(${(innerWidth - W * scale) / 2}px, ${(innerHeight - H * scale) / 2}px) scale(${scale})`;
      st.resize(W, H, Math.min(2, (devicePixelRatio || 1) * scale));
    };
    resize();

    const render = (t) => {
      const cyc = ((t % FILM_DURATION) + FILM_DURATION) % FILM_DURATION;
      const {on, smooth} = evalDisplay(cyc);
      const {seq, tau} = evalSeq(cyc);
      const {cam, view} = evalCam(cyc, on.orbit);
      const m = solveHand(seq, tau);

      st.frame(
        {
          mech: m,
          explode: smooth.exploded,
          coreOpen: smooth.coreopen,
          xray: smooth.xray,
          tendons: smooth.tendons,
        },
        {...cam, az: cam.az * D2R, el: cam.el * D2R},
      );

      const callouts = CALLOUT_DEFS.map((c) => {
        const [wx, wy, wz] = st.hand.anchorWorld(c.key);
        const pt = st.project(wx, wy, wz);
        const inView = pt && pt[0] > 325 && pt[0] < 1275 && pt[1] > 100 && pt[1] < 745;
        return {
          ...c,
          at: inView ? pt : null,
          o: inView ? smooth.labels : 0,
        };
      });

      ui.update({
        T: cyc,
        runtime: cyc,
        seq,
        tau,
        prog: m.prog,
        mech: m,
        tensionCurve: TENSION_CURVES[seq],
        view,
        display: on,
        paused: false,
        speed: 1.5,
        speedK: 0.74,
        callouts,
        cursor: cursorAt(cyc),
      });
      return {};
    };

    return {render, resize};
  });
}
