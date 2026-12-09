// Manus HX-9 Interactive Live Page Runtime.
// Real-time orbit/zoom, grasp modes, 6 assembly views, CORE OPEN clamshell bloom,
// 65-part radial EXPLODED teardown, X-RAY scan, TENDONS +, LABELS, TURNTABLE,
// parallel shader warm-up, GPU auto-tiering, and deterministic ?render hook.
import {warmComposer} from 'teardown-kit/warm.js';
import {createConsole, DISPLAY, SEQS, VIEWS} from './console.js';
import {camAt, displayAt, DURATION, makeConsoleFrame, makeCursor, seqAt, viewAt, VIEW_FN, wrap} from './film.js';
import {SEQ, solveHand} from './kin.js';
import {createHandStage} from './stage.js';

const W = 1600;
const H = 900;
const IDLE = 25;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const SPEED = [0.1, 2.0];
const speedK = (v) => (v - SPEED[0]) / (SPEED[1] - SPEED[0]);

const CSS = `
html,body{background:#f5f3ee;overflow:hidden}
#app{position:absolute!important;inset:auto!important;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0}
#gl{touch-action:none;cursor:grab}
#gl.drag{cursor:grabbing}
.bt{pointer-events:auto;cursor:pointer}
.bt:hover{filter:brightness(.95)}
.hit{position:absolute;pointer-events:auto;cursor:ew-resize}
.tourchip{position:absolute;left:800px;top:92px;transform:translateX(-50%);display:flex;align-items:center;gap:7px;height:22px;padding:0 11px;border:1px solid #dfd9ce;border-radius:4px;background:rgba(255,254,251,.94);color:#1d1c1a;font:700 8.8px 'JetBrains Mono',monospace;letter-spacing:1.3px;white-space:nowrap;cursor:pointer;pointer-events:auto;box-shadow:0 2px 8px rgba(80,68,52,.06)}
.tourchip i{display:block;width:6px;height:6px;border-radius:50%;background:#ee4d24}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.15}}
.turn{position:fixed;left:0;right:0;bottom:18px;text-align:center;font:600 12px/1.4 'JetBrains Mono',monospace;letter-spacing:1px;color:#8b8378;text-transform:uppercase;display:none}
@media (orientation:portrait) and (max-width:820px){.turn{display:block}}
`;

export function runLive() {
  const q = new URLSearchParams(location.search);
  const renderMode = !!window.__CAPTURE || q.has('render') || q.has('capture');

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);

  const st = createHandStage({canvas});
  const ui = createConsole(app);
  const frameConsole = makeConsoleFrame(ui, st);

  // Quality tiers
  const TIERS = [
    {samples: 8, ao: true, shadow: 2048, pr: 2},
    {samples: 4, ao: false, shadow: 1024, pr: 1.5},
    {samples: 2, ao: false, shadow: 1024, pr: 1},
  ];
  const light = !renderMode && (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700);
  let tier = light ? 2 : 0;
  let scale = 1;

  const fit = () => {
    scale = Math.min(innerWidth / W, innerHeight / H);
    app.style.transform = `translate(${(innerWidth - W * scale) / 2}px, ${(innerHeight - H * scale) / 2}px) scale(${scale})`;
    st.resize(W, H, clamp((devicePixelRatio || 1) * scale, 0.75, TIERS[tier].pr));
  };
  const applyTier = () => {
    const {pr, ...qual} = TIERS[tier];
    st.setQuality(qual);
    fit();
  };
  applyTier();
  addEventListener('resize', fit);

  const toStage = (cx, cy) => {
    const r = app.getBoundingClientRect();
    return [(cx - r.left) / scale, (cy - r.top) / scale];
  };

  const tourChip = document.createElement('div');
  tourChip.className = 'tourchip';
  if (!renderMode) ui.root.appendChild(tourChip);

  const note = document.createElement('div');
  note.className = 'turn';
  note.textContent = 'Turn your phone sideways for the full console';
  document.body.appendChild(note);

  const spots = {...ui.spots};
  for (const v of VIEWS) spots[`view_${v}`] = ui.viewSpots[v];
  for (const d of DISPLAY) spots[`disp_${d}`] = ui.dispSpots[d];
  const tourCursor = makeCursor(spots);

  // State
  let T = 0;
  let seq = 'power';
  let tau = 0;
  let speed = 1;
  let paused = false;
  let view = 'hero';
  let viewAt0 = 0;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: 0, t: -9}]));
  const off = {az: 0, el: 0, k: 1};
  const cam = {...VIEW_FN.hero(0)};
  let ring = {t: -9, x: 0, y: 0};

  const eased = (k, dur = 0.65) => {
    const d = disp[k];
    if (!d) return 0;
    const x = ss(d.t, d.t + dur, T);
    return d.on ? x : 1 - x;
  };
  const pulsePt = (pt) => {
    if (pt) ring = {t: T, x: pt[0], y: pt[1]};
  };

  // Auto Tour
  const AP = {on: true, t0: 0, loop: 0};
  let lastInput = 0;
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    AP.loop = 0;
    paused = false;
    speed = 1;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    const cyc = (T - AP.t0) % DURATION;
    const [t0, v] = viewAt(cyc);
    view = v;
    viewAt0 = T - (cyc - t0);
  };

  tourChip.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    lastInput = T;
    if (AP.on) takeOver();
    else startTour();
  });
  addEventListener('pointerdown', (e) => {
    if (e.target !== tourChip) takeOver();
  });

  const syncDisplay = (cyc) => {
    const want = displayAt(cyc);
    for (const k of DISPLAY) {
      if (disp[k].on !== want[k]) {
        disp[k].on = want[k];
        disp[k].t = T;
      }
    }
  };

  // Controls
  for (const s of SEQS) {
    ui.seqBtn[s].addEventListener('click', () => {
      takeOver();
      pulsePt(ui.spots[s]);
      seq = s;
      tau = 0;
      paused = false;
    });
  }
  for (const v of VIEWS) {
    ui.viewBtn[v].addEventListener('click', () => {
      takeOver();
      pulsePt(ui.viewSpots[v]);
      view = v;
      viewAt0 = T;
      Object.assign(off, {az: 0, el: 0, k: 1});
    });
  }
  for (const k of DISPLAY) {
    ui.dispBtn[k].addEventListener('click', () => {
      takeOver();
      pulsePt(ui.dispSpots[k]);
      disp[k].on = disp[k].on ? 0 : 1;
      disp[k].t = T;
    });
  }
  ui.btn.play.addEventListener('click', () => {
    takeOver();
    pulsePt(ui.spots.play);
    if (tau >= SEQ[seq].dur - 1e-3) tau = 0;
    paused = !paused;
  });

  const slider = (x0, w, y, apply) => {
    const d = document.createElement('div');
    d.className = 'hit';
    Object.assign(d.style, {left: `${x0 - 8}px`, top: `${y - 11}px`, width: `${w + 16}px`, height: '22px'});
    const move = (e) => {
      const [x] = toStage(e.clientX, e.clientY);
      apply(clamp((x - x0) / w, 0, 1));
      lastInput = T;
    };
    d.addEventListener('pointerdown', (e) => {
      takeOver();
      d.setPointerCapture(e.pointerId);
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      move(e);
    });
    ui.root.appendChild(d);
  };

  slider(ui.TL.x, ui.TL.w, ui.TL.y ?? 828, (k) => {
    tau = k * SEQ[seq].dur;
    paused = true;
  });
  slider(ui.SP.x, ui.SP.w, ui.SP.y ?? 828, (k) => (speed = SPEED[0] + k * (SPEED[1] - SPEED[0])));

  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'hero', 2: 'core', 3: 'wrist', 4: 'actuators', 5: 'knuckle', 6: 'top'}[key];
    if (v && ui.viewBtn[v]) ui.viewBtn[v].click();
    else if (key === ' ') ui.btn.play.click();
    else if (key === 'c' && ui.dispBtn.coreopen) ui.dispBtn.coreopen.click();
    else if (key === 'e' && ui.dispBtn.exploded) ui.dispBtn.exploded.click();
    else if (key === 'x' && ui.dispBtn.xray) ui.dispBtn.xray.click();
    else if (key === 't' && ui.dispBtn.tendons) ui.dispBtn.tendons.click();
    else if (key === 'l' && ui.dispBtn.labels) ui.dispBtn.labels.click();
    else if (key === 'o' && ui.dispBtn.orbit) ui.dispBtn.orbit.click();
    else return;
    e.preventDefault();
  });

  // Orbit & Zoom
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = {x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    off.az += ((e.clientX - drag.x) / scale) * 0.35;
    off.el = clamp(off.el + ((e.clientY - drag.y) / scale) * 0.25, -25, 72);
    drag = {x: e.clientX, y: e.clientY};
    lastInput = T;
  });
  const endDrag = () => {
    drag = null;
    canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      takeOver();
      off.k = clamp(off.k * Math.exp(e.deltaY * 0.0012), 0.36, 2.2);
    },
    {passive: false},
  );

  // Deterministic ?render hook
  const renderAtTourTime = (t) => {
    const cyc = ((t % DURATION) + DURATION) % DURATION;
    const s = seqAt(cyc);
    const [, v] = viewAt(cyc);
    const dNow = displayAt(cyc);
    const tgt = camAt(cyc, dNow.orbit);
    const m = solveHand(s.seq, s.tau);
    st.frame(
      {
        mech: m,
        coreOpen: dNow.coreopen ? 1 : 0,
        explode: dNow.exploded ? 1 : 0,
        xray: dNow.xray ? 1 : 0,
        tendons: dNow.tendons ? 1 : 0,
      },
      {...tgt, az: tgt.az * D2R, el: tgt.el * D2R},
    );
    frameConsole(cyc, {
      seq: s.seq,
      tau: s.tau,
      mech: m,
      view: v,
      display: dNow,
      labels: dNow.labels ? 1 : 0,
      cursor: tourCursor(cyc),
      paused: false,
      speed: 1,
      speedK: speedK(1),
    });
  };

  if (renderMode) {
    window.DURATION = DURATION;
    window.FPS = 60;
    window.seek = (t) => renderAtTourTime(t);
    window.SIM = {duration: DURATION, fps: 60, ready: true, render: (t) => renderAtTourTime(t)};
    renderAtTourTime(0);
    return;
  }

  // Live loop
  startTour();
  let last = performance.now();
  const perf = {n: 0, sum: 0, slow: 0, age: 0};

  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;

    if (tier < TIERS.length - 1) {
      perf.age += dt;
      if (perf.age > 0.6) {
        perf.sum += dt;
        perf.n++;
        if (perf.sum >= 0.5 && perf.n >= 6) {
          perf.slow = perf.sum / perf.n > 0.022 ? perf.slow + 1 : 0;
          perf.sum = 0;
          perf.n = 0;
          if (perf.slow >= (perf.age < 6 ? 1 : 2)) {
            tier++;
            applyTier();
            Object.assign(perf, {age: 0, slow: 0});
          }
        }
      }
    }

    let tgt;
    let cursor;
    let since;
    if (AP.on) {
      const c = T - AP.t0;
      const loop = Math.floor(c / DURATION);
      const cyc = c - loop * DURATION;
      if (loop > AP.loop) AP.loop = loop;
      const s = seqAt(cyc);
      seq = s.seq;
      tau = s.tau;
      syncDisplay(cyc);
      tgt = camAt(cyc, displayAt(cyc).orbit);
      const [t0, v] = viewAt(cyc);
      view = v;
      since = cyc - t0;
      cursor = tourCursor(cyc);
    } else {
      if (T - lastInput > IDLE) startTour();
      if (!paused) tau = (tau + dt * speed) % SEQ[seq].dur;
      since = T - viewAt0;
      tgt = {...VIEW_FN[view](since)};
      tgt.az += off.az + (disp.orbit.on ? 20 * (T - disp.orbit.t) : 0);
      tgt.el = clamp(tgt.el + off.el, -25, 84);
      tgt.d *= off.k;
      const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
      cursor = {x: -99, y: -99, press: false, ring: rk, ringX: ring.x, ringY: ring.y};
    }

    const m = solveHand(seq, tau);
    const k = 1 - Math.exp(-dt / (AP.on ? 0.22 : 0.35));
    cam.az += wrap(tgt.az - cam.az) * k;
    for (const key of ['tx', 'ty', 'tz', 'el', 'd', 'sx', 'sy']) cam[key] += (tgt[key] - cam[key]) * k;

    const coreOpen = eased('coreopen', 0.72);
    const explode = eased('exploded', 0.80);
    const xray = eased('xray', 0.58);
    const tendons = eased('tendons', 0.48);

    st.frame(
      {mech: m, coreOpen, explode, xray, tendons},
      {...cam, az: cam.az * D2R, el: cam.el * D2R},
    );

    const display = Object.fromEntries(DISPLAY.map((x) => [x, disp[x].on]));
    frameConsole(T, {
      seq,
      tau,
      mech: m,
      view,
      display,
      labels: eased('labels', 0.42) * ss(0.25, 0.85, since + 0.5),
      cursor,
      paused: AP.on ? false : paused,
      speed: AP.on ? 1 : speed,
      speedK: speedK(AP.on ? 1 : speed),
    });

    if (tourChip.classList.contains('on') !== AP.on || !tourChip.firstChild) {
      tourChip.classList.toggle('on', AP.on);
      tourChip.innerHTML = AP.on ? '<i></i>AUTO TOUR · CLICK TO TAKE OVER' : '▶ RESUME TOUR';
    }
    if (!window.SIM_SHOWN) {
      window.SIM_SHOWN = true;
      dispatchEvent(new Event('simframe'));
    }
    requestAnimationFrame(frame);
  };

  warmComposer(st.renderer, st.composer, st.scene, st.camera).then(() => requestAnimationFrame(frame));
  window.LIVE = {
    st,
    cam,
    startTour,
    takeOver,
    get tier() {
      return tier;
    },
    get T() {
      return T;
    },
  };
}
