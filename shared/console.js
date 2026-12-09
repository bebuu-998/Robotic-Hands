// Manus HX-9 Bionic Manipulator — Swiss Engineering Console (1600 x 900).
// Matches bright architectural gallery aesthetic with blueprint compass reticle,
// segmented load meter, floating dynamic mode banner, and 8 telemetry/control modules.

export const C = {
  bg: '#f5f3ee',
  ink: '#1d1c1a',
  mute: '#8c857b',
  faint: '#d6cfc4',
  line: '#e4dfd6',
  panel: 'rgba(255,254,251,0.92)',
  or: '#ee4d24',
  green: '#2ea366',
  blue: '#366f9e',
  compass: '#c9c2b6',
};

export const SEQS = ['power', 'pinch', 'wave', 'spread'];
export const SEQ_LABEL = {
  power: 'POWER GRIP',
  pinch: 'PINCH',
  wave: 'DEX WAVE',
  spread: 'SPREAD',
};

const SEQ_HEADLINE = {
  power: 'POWER GRIP',
  pinch: 'PRECISION PINCH',
  wave: 'DEXTERITY WAVE',
  spread: 'SPREAD & CLENCH',
};

export const VIEWS = ['hero', 'core', 'wrist', 'actuators', 'knuckle', 'top'];
export const VIEW_LABEL = {
  hero: 'HERO',
  core: 'CORE',
  wrist: 'WRIST',
  actuators: 'ACTUATORS',
  knuckle: 'KNUCKLE',
  top: 'TOP',
};

export const DISPLAY = ['labels', 'coreopen', 'exploded', 'xray', 'tendons', 'orbit'];
export const DISPLAY_LABEL = {
  labels: 'LABELS',
  coreopen: 'CORE OPEN',
  exploded: 'EXPLODED',
  xray: 'X-RAY',
  tendons: 'TENDONS +',
  orbit: 'TURNTABLE',
};

const SUBSYSTEMS = [
  {id: '01', name: 'TACTILE ARRAY', sub: '5× CAPACITIVE · FINGERTIPS'},
  {id: '02', name: 'PALM GEARBOX', sub: '5-GEAR DIFF · NEURAL CORE'},
  {id: '03', name: 'WRIST PLANETARY', sub: '32T RING · 3 PLANETS · 2-DOF'},
  {id: '04', name: 'TENDON LOOM', sub: '6× DYNEEMA · 52 N RATED'},
  {id: '05', name: 'FOREARM DRIVE', sub: '6× HELICAL BALL-SCREWS'},
  {id: '06', name: 'THUMB BEVEL', sub: '90° CONICAL · 4-DOF OPP'},
];

const CSS = `
#app{font-family:Inter,system-ui,-apple-system,sans-serif;color:${C.ink};background:${C.bg};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.mo{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,monospace}
.cp{position:absolute;background:${C.panel};border:1px solid ${C.line};border-radius:4px;box-shadow:0 1px 8px rgba(60,52,40,.045)}
.ph{position:absolute;display:flex;align-items:center;gap:8px;font:700 9.5px 'JetBrains Mono',monospace;letter-spacing:1.7px;color:${C.ink}}
.ph i{display:block;width:2.5px;height:11px;background:${C.or}}
.pn{position:absolute;font:500 8.5px 'JetBrains Mono',monospace;color:${C.mute};letter-spacing:1px}
.sm{font:500 8px 'JetBrains Mono',monospace;letter-spacing:1.5px;color:${C.mute};text-transform:uppercase;white-space:nowrap}
.bt{position:absolute;height:24px;padding:0 6px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:3px;background:#fffefb;font:700 8.6px 'JetBrains Mono',monospace;letter-spacing:1.1px;color:${C.ink};white-space:nowrap;box-sizing:border-box}
.pill{display:inline-flex;align-items:center;justify-content:center;height:15px;min-width:58px;padding:0 5px;border-radius:2px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:1px;color:#fff;text-transform:uppercase;box-sizing:border-box}
.call{position:absolute;white-space:nowrap}
.call b{display:flex;align-items:center;gap:6px;font:700 9px 'JetBrains Mono',monospace;letter-spacing:1.3px;color:${C.ink}}
.call b i{display:block;width:5px;height:5px;background:${C.or}}
.call span{display:block;font:500 7.6px 'JetBrains Mono',monospace;letter-spacing:1.1px;color:#746d63;margin-top:2px;padding-left:11px}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.32))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
`;

const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);

  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };

  // ============================================================
  // 0. SUBTLE CAD TECHNICAL BLUEPRINT COMPASS OVERLAY (x=800, y=420)
  // ============================================================
  {
    const cx = 800;
    const cy = 420;
    const rIn = 225;
    const rOut = 305;
    let svg = '';
    svg += `<circle cx="${cx}" cy="${cy}" r="${rIn}" fill="none" stroke="${C.compass}" stroke-width="1"/>`;
    svg += `<circle cx="${cx}" cy="${cy}" r="${rOut}" fill="none" stroke="${C.compass}" stroke-width="1"/>`;
    // Short radial degree ticks every 15 deg
    for (let deg = 0; deg < 360; deg += 15) {
      const a = (deg * Math.PI) / 180;
      const isCard = deg % 90 === 0;
      const is45 = deg % 45 === 0 && !isCard;
      const r0 = isCard ? rOut - 10 : is45 ? rOut - 7 : rOut - 5;
      const r1 = isCard ? rOut + 12 : is45 ? rOut + 7 : rOut + 4;
      svg += `<line x1="${(cx + Math.cos(a) * r0).toFixed(1)}" y1="${(cy + Math.sin(a) * r0).toFixed(1)}" x2="${(cx + Math.cos(a) * r1).toFixed(1)}" y2="${(cy + Math.sin(a) * r1).toFixed(1)}" stroke="${C.compass}" stroke-width="${isCard ? 1.15 : 0.9}"/>`;
      if (deg % 30 === 0) {
        const ir0 = rIn - 4;
        const ir1 = rIn + 4;
        svg += `<line x1="${(cx + Math.cos(a) * ir0).toFixed(1)}" y1="${(cy + Math.sin(a) * ir0).toFixed(1)}" x2="${(cx + Math.cos(a) * ir1).toFixed(1)}" y2="${(cy + Math.sin(a) * ir1).toFixed(1)}" stroke="${C.compass}" stroke-width="0.85"/>`;
      }
    }
    // Tiny center crosshair + faint cardinal hairlines
    svg += `<line x1="${cx - 12}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="${C.compass}" stroke-width="0.9"/>`;
    svg += `<line x1="${cx}" y1="${cy - 12}" x2="${cx}" y2="${cy + 12}" stroke="${C.compass}" stroke-width="0.9"/>`;
    svg += `<circle cx="${cx}" cy="${cy}" r="3" fill="none" stroke="${C.compass}" stroke-width="0.9"/>`;
    // Subtle outer crosshair marks on diagonal framing corners
    const marks = [
      [cx - rOut - 24, cy],
      [cx + rOut + 24, cy],
      [cx, cy - rOut - 16],
      [cx, cy + rOut + 16],
    ];
    for (const [mx, my] of marks) {
      svg += `<path d="M${mx - 4} ${my}h8M${mx} ${my - 4}v8" stroke="${C.compass}" stroke-width="0.9"/>`;
    }
    // Subtle registration micro-cross strip below top header meter (Mellis/Pelagos motif)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 11; c++) {
        const rx = 680 + c * 24;
        const ry = 92 + r * 14;
        svg += `<path d="M${rx - 2.5} ${ry}h5M${rx} ${ry - 2.5}v5" stroke="${C.compass}" stroke-width="0.85"/>`;
      }
    }
    add(`<svg style="position:absolute;inset:0;opacity:0.55;pointer-events:none" width="1600" height="900">${svg}</svg>`);
    add(`<div class="sm" style="position:absolute;left:348px;top:106px;color:#9b9489;letter-spacing:1.8px">MODEL HX-9 · REV 3</div>`);
    add(`<div class="sm" style="position:absolute;right:348px;top:106px;color:#9b9489;letter-spacing:1.8px">22 DOF · 34 GEARS</div>`);
  }

  // ============================================================
  // 1. HEADER BAR (1600px wide, height 78px)
  // ============================================================
  add(`<div style="position:absolute;left:0;top:0;width:1600px;height:78px;background:rgba(255,254,251,0.82);border-bottom:1px solid ${C.line}"></div>`);
  // Left orange badge (136 x 78) with crisp white bionic-hand SVG icon + HX-9
  add(`<div style="position:absolute;left:0;top:0;width:136px;height:78px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:18px;top:21px" width="38" height="36" viewBox="0 0 38 36" fill="none">
    <path d="M12 29V11.5M18 29V6.5M24 29V8.5M30 29V13.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M5.5 21.5L11.5 29H30.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="12" cy="18" r="1.5" fill="#fff"/>
    <circle cx="18" cy="14" r="1.5" fill="#fff"/>
    <circle cx="24" cy="15.5" r="1.5" fill="#fff"/>
    <circle cx="30" cy="19.5" r="1.5" fill="#fff"/>
    <circle cx="21" cy="24.5" r="2.6" stroke="#fff" stroke-width="1.6"/>
  </svg>`);
  add(`<div class="mo" style="position:absolute;left:68px;top:30px;color:#fff;font-size:14px;font-weight:700;letter-spacing:2.4px">HX-9</div>`);

  // Title block
  add(`<div class="sm" style="position:absolute;left:158px;top:12px;letter-spacing:2px;font-size:7.8px">HUMANOID ACTUATION · 22-DOF HARMONIC HAND</div>`);
  add(`<div style="position:absolute;left:157px;top:25px;font-size:27px;font-weight:700;letter-spacing:-0.7px;line-height:1.05;color:${C.ink}">Manus HX-9 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:158px;top:57px;font-size:9px;letter-spacing:1.9px;color:#736c62">BIONIC MANIPULATOR / FIELD SIMULATOR</div>`);

  // Center-top segmented live load meter bar (20 tiny vertical tick segments)
  add(`<div class="sm" style="position:absolute;left:660px;top:15px;letter-spacing:1.6px">TENDON LOAD</div>`);
  const hdrLoadVal = add(`<div class="mo" style="position:absolute;right:660px;top:14px;font-size:9.5px;font-weight:700;color:${C.ink}">0.0 N</div>`);
  const meterTicks = [];
  for (let i = 0; i < 20; i++) {
    const tx = 660 + i * 14.2;
    meterTicks.push(
      add(`<div style="position:absolute;left:${tx.toFixed(1)}px;top:30px;width:9px;height:14px;border-radius:1.5px;background:#e6e0d6"></div>`),
    );
  }
  add(`<div class="sm" style="position:absolute;left:660px;top:50px;font-size:7.3px">IDLE</div>`);
  add(`<div class="sm" style="position:absolute;left:780px;top:50px;font-size:7.3px">NOMINAL</div>`);
  add(`<div class="sm" style="position:absolute;right:660px;top:50px;font-size:7.3px">PEAK</div>`);

  // Right header telemetry metadata strip
  add(`<div style="position:absolute;left:1022px;top:18px;width:1px;height:42px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1042px;top:20px;font-size:7.5px">UNIT ID</div>`);
  add(`<div class="mo" style="position:absolute;left:1042px;top:37px;font-size:11.5px;font-weight:700;letter-spacing:0.8px">HX9-0422</div>`);

  add(`<div class="sm" style="position:absolute;left:1158px;top:20px;font-size:7.5px">RUNTIME</div>`);
  const hdrRuntime = add(`<div class="mo" style="position:absolute;left:1158px;top:37px;font-size:11.5px;font-weight:700;letter-spacing:0.8px">00:00:00</div>`);

  add(`<div class="sm" style="position:absolute;left:1274px;top:20px;font-size:7.5px">STATUS</div>`);
  const hdrStatus = add(`<div class="mo" style="position:absolute;left:1274px;top:37px;display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:700;letter-spacing:0.9px;color:${C.ink}"><i style="display:inline-block;width:6px;height:6px;border-radius:50%;background:${C.or}"></i><span>POWER GRIP</span></div>`);
  const hdrStatusText = hdrStatus.querySelector('span');

  add(`<div class="sm" style="position:absolute;left:1456px;top:20px;font-size:7.5px">STATION</div>`);
  add(`<div class="mo" style="position:absolute;left:1456px;top:37px;font-size:11.5px;font-weight:700;letter-spacing:0.8px">BAY 3 · R.K.</div>`);

  // ============================================================
  // HELPER: Panel builder
  // ============================================================
  const panel = (x, y, w, h, title, n) => {
    add(`<div class="cp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="ph" style="left:${x + 14}px;top:${y + 12}px"><i></i>${title}</div>`);
    add(`<div class="pn" style="right:${1600 - x - w + 14}px;top:${y + 13}px">${n}</div>`);
  };

  // ============================================================
  // 2. LEFT COLUMN (left: 28px, width: 284px, y: 102..862)
  // ============================================================

  // 01 TENDON KINEMATICS (y: 102..350, h: 248)
  panel(28, 102, 284, 248, 'TENDON KINEMATICS', '01');
  const idxMmVal = add(`<div class="mo" style="position:absolute;left:42px;top:134px;font-size:21px;font-weight:700;letter-spacing:-0.5px;line-height:1">0.0<span style="font-size:10px;color:${C.mute};margin-left:3px">MM</span></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:158px;font-size:7.4px">IDX EXCURSION</div>`);
  const idxDegVal = add(`<div class="mo" style="position:absolute;right:1302px;top:134px;font-size:21px;font-weight:700;letter-spacing:-0.5px;line-height:1;color:${C.ink}">0°</div>`);
  add(`<div class="sm" style="position:absolute;right:1302px;top:158px;font-size:7.4px">FLEXION ARC</div>`);
  add(`<div style="position:absolute;left:42px;top:174px;width:256px;height:1px;background:${C.line}"></div>`);
  const sch = add(`<svg style="position:absolute;left:42px;top:180px" width="256" height="162"></svg>`);

  // 02 POWER (y: 364..526, h: 162)
  panel(28, 364, 284, 162, 'POWER', '02');
  const pwrPct = add(`<div class="mo" style="position:absolute;left:42px;top:398px;font-size:24px;font-weight:700;letter-spacing:-0.6px;line-height:1">88<span style="font-size:11px;color:${C.mute};margin-left:2px">%</span></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:426px;font-size:7.4px">BUS RESERVE</div>`);
  const ledBlocks = [];
  for (let i = 0; i < 10; i++) {
    const bx = 136 + i * 16.4;
    ledBlocks.push(
      add(`<div style="position:absolute;left:${bx.toFixed(1)}px;top:404px;width:12px;height:22px;border-radius:2px;background:#e6e0d6"></div>`),
    );
  }
  add(`<div style="position:absolute;left:42px;top:450px;width:256px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:464px;font-size:7.4px">POWER</div>`);
  const pwrWVal = add(`<div class="mo" style="position:absolute;left:42px;top:482px;font-size:14px;font-weight:700">0.0 W</div>`);
  add(`<div style="position:absolute;left:128px;top:464px;width:1px;height:38px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:140px;top:464px;font-size:7.4px">BUS</div>`);
  const busVVal = add(`<div class="mo" style="position:absolute;left:140px;top:482px;font-size:14px;font-weight:700">24.0 V</div>`);
  add(`<div style="position:absolute;left:222px;top:464px;width:1px;height:38px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:234px;top:464px;font-size:7.4px">TEMP</div>`);
  const tempCVal = add(`<div class="mo" style="position:absolute;left:234px;top:482px;font-size:14px;font-weight:700">38 °C</div>`);

  // 03 JOINT SERVOS (y: 540..862, h: 322)
  panel(28, 540, 284, 322, 'JOINT SERVOS', '03');
  add(`<div class="sm" style="position:absolute;left:42px;top:572px;font-size:7.4px">6 CHANNELS · PEAK TORQUE</div>`);
  const servoBadge = add(`<div class="pill" style="position:absolute;right:1302px;top:569px;background:${C.green}">NOMINAL</div>`);

  const servoCodes = ['THB', 'IDX', 'MID', 'RNG', 'PNK', 'WRS'];
  const servoRows = servoCodes.map((code, i) => {
    const y = 600 + i * 28;
    add(`<div class="mo" style="position:absolute;left:42px;top:${y}px;font-size:9px;font-weight:700;letter-spacing:1px;color:${C.ink}">${code}</div>`);
    add(`<div style="position:absolute;left:78px;top:${y + 4}px;width:136px;height:4px;background:#eae4da;border-radius:2px"></div>`);
    const bar = add(`<div style="position:absolute;left:78px;top:${y + 4}px;width:0px;height:4px;background:${C.ink};border-radius:2px"></div>`);
    const val = add(`<div class="mo" style="position:absolute;right:1302px;top:${y - 1}px;font-size:9.5px;font-weight:600;color:${C.ink}">0%</div>`);
    return {bar, val};
  });

  add(`<div style="position:absolute;left:42px;top:776px;width:256px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:790px;font-size:7.4px">PEAK TENSION (N)</div>`);
  const peakVal = add(`<div class="mo" style="position:absolute;left:42px;top:810px;font-size:19px;font-weight:700;color:${C.or}">0.0 N</div>`);
  add(`<div style="position:absolute;left:170px;top:790px;width:1px;height:48px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:184px;top:790px;font-size:7.4px">GRIP FORCE (N)</div>`);
  const gripVal = add(`<div class="mo" style="position:absolute;left:184px;top:810px;font-size:19px;font-weight:700;color:${C.ink}">0.0 N</div>`);

  // ============================================================
  // 3. FLOATING DYNAMIC MODE HEADLINE (bottom-left of 3D stage)
  // ============================================================
  add(`<div class="sm" style="position:absolute;left:348px;top:660px;font-size:8.2px;letter-spacing:2px;color:#8c857b">ACTUATION MODE</div>`);
  const modeHeadline = add(`<div style="position:absolute;left:348px;top:675px;font-size:26px;font-weight:700;letter-spacing:-0.4px;line-height:1.1;color:${C.or}">POWER GRIP</div>`);
  add(`<div class="sm" style="position:absolute;left:348px;top:708px;font-size:8px;letter-spacing:1.8px;color:#7d766b">TURNTABLE · 34 GEARS · 6 ACTUATORS</div>`);

  // ============================================================
  // 4. RIGHT COLUMN (left: 1288px, width: 284px, y: 102..862)
  // ============================================================
  const btn = {};
  const seqBtn = {};
  const viewBtn = {};
  const dispBtn = {};
  const spots = {};
  const viewSpots = {};
  const dispSpots = {};

  const btnGrid = (target, spotTarget, keys, labels, x0, y0, cols, wTot = 256, gap = 6) => {
    const cw = Math.floor((wTot - gap * (cols - 1)) / cols);
    const bh = 24;
    keys.forEach((k, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const bx = x0 + c * (cw + gap);
      const by = y0 + r * 30;
      const node = add(`<div class="bt" style="left:${bx}px;top:${by}px;width:${cw}px;height:${bh}px">${labels[k]}</div>`);
      target[k] = node;
      spotTarget[k] = [bx + cw / 2, by + bh / 2];
      if (target === seqBtn) {
        btn[k] = node;
        spots[k] = [bx + cw / 2, by + bh / 2];
      }
    });
  };

  // 04 GRASP MODE (y: 102..208, h: 106)
  panel(1288, 102, 284, 106, 'GRASP MODE', '04');
  btnGrid(seqBtn, spots, SEQS, SEQ_LABEL, 1302, 140, 2);

  // 05 ASSEMBLIES (y: 222..328, h: 106)
  panel(1288, 222, 284, 106, 'ASSEMBLIES', '05');
  btnGrid(viewBtn, viewSpots, VIEWS, VIEW_LABEL, 1302, 260, 3);

  // 06 DISPLAY (y: 342..478, h: 136)
  panel(1288, 342, 284, 136, 'DISPLAY', '06');
  btnGrid(dispBtn, dispSpots, DISPLAY, DISPLAY_LABEL, 1302, 380, 2);

  // 07 SUBSYSTEMS (y: 492..862, h: 370)
  panel(1288, 492, 284, 370, 'SUBSYSTEMS', '07');
  const subPills = SUBSYSTEMS.map((sub, i) => {
    const y = 532 + i * 53;
    if (i > 0) {
      add(`<div style="position:absolute;left:1302px;top:${y - 9}px;width:256px;height:1px;background:${C.line}"></div>`);
    }
    add(`<div class="mo" style="position:absolute;left:1302px;top:${y}px;font-size:8.5px;font-weight:600;color:${C.mute}">${sub.id}</div>`);
    add(`<div class="mo" style="position:absolute;left:1324px;top:${y - 1}px;font-size:9.2px;font-weight:700;letter-spacing:0.9px;color:${C.ink}">${sub.name}</div>`);
    add(`<div class="sm" style="position:absolute;left:1324px;top:${y + 15}px;font-size:7.1px;letter-spacing:1px;color:#8c857b">${sub.sub}</div>`);
    const pill = add(`<div class="pill" style="position:absolute;right:42px;top:${y + 2}px;background:${C.green}">NOMINAL</div>`);
    return pill;
  });

  // ============================================================
  // 5. BOTTOM CENTER: 08 OPERATION LOG (410..1190, y: 764..862)
  // ============================================================
  panel(410, 764, 780, 98, 'OPERATION LOG', '08');
  btn.play = add(`<div class="bt" style="left:426px;top:804px;width:42px;height:42px;border-radius:50%;border:none;background:${C.or};color:#fff;font-size:14px">❚❚</div>`);
  spots.play = [426 + 21, 804 + 21];

  const opFrom = add(`<div class="sm" style="position:absolute;left:486px;top:798px;font-size:7.6px"></div>`);
  const opPhase = add(`<div class="mo" style="position:absolute;left:486px;width:514px;top:797px;text-align:center;font-size:9.2px;font-weight:700;letter-spacing:1.4px;color:${C.or}"></div>`);
  const opTo = add(`<div class="sm" style="position:absolute;right:600px;top:798px;font-size:7.6px"></div>`);

  const TL = {x: 486, w: 514};
  add(`<div style="position:absolute;left:${TL.x}px;top:820px;width:${TL.w}px;height:3px;background:#e6dfd4;border-radius:2px"></div>`);
  // Subtle timeline tick notches (Mellis / Pelagos log look)
  for (let i = 1; i < 8; i++) {
    const nx = TL.x + (i / 8) * TL.w;
    add(`<div style="position:absolute;left:${nx.toFixed(1)}px;top:817px;width:1px;height:9px;background:#d8d0c4"></div>`);
  }
  const tlFill = add(`<div style="position:absolute;left:${TL.x}px;top:820px;width:0px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const tlKnob = add(`<div style="position:absolute;left:${TL.x}px;top:814px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#fffefb;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const tlTime = add(`<div class="mo" style="position:absolute;left:486px;top:837px;font-size:9px;color:${C.mute};letter-spacing:1px">00:00 / 00:08</div>`);
  add(`<div class="sm" style="position:absolute;right:600px;top:838px;font-size:7.3px;color:#9a9388">22-DOF LOCKSTEP</div>`);

  // Speed slider
  add(`<div style="position:absolute;left:1016px;top:798px;width:1px;height:48px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1032px;top:798px;font-size:7.6px">SPEED</div>`);
  const spVal = add(`<div class="mo" style="position:absolute;right:424px;top:797px;font-size:9.5px;font-weight:700;color:${C.ink}">1.0×</div>`);
  const SP = {x: 1032, w: 142};
  add(`<div style="position:absolute;left:${SP.x}px;top:823px;width:${SP.w}px;height:3px;background:#e6dfd4;border-radius:2px"></div>`);
  const spFill = add(`<div style="position:absolute;left:${SP.x}px;top:823px;width:0px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const spKnob = add(`<div style="position:absolute;left:${SP.x}px;top:817px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#fffefb;border:2px solid ${C.or};box-sizing:border-box"></div>`);

  // ============================================================
  // 6. FOOTER STRIP
  // ============================================================
  add(`<div class="sm" style="position:absolute;left:28px;top:879px;letter-spacing:1.8px;font-size:7.6px;color:#938c81">MANUS HX-9 BIONIC MANIPULATOR &nbsp;·&nbsp; DRAG TO ORBIT &nbsp;·&nbsp; SCROLL TO ZOOM &nbsp;·&nbsp; 1–6 ASSEMBLIES · C CORE OPEN · E EXPLODE · X X-RAY</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:879px;letter-spacing:1.8px;font-size:7.6px;color:#938c81">HARMONIC TENDON TELEMETRY <span style="color:${C.or}">//////</span></div>`);

  // ============================================================
  // 7. 3D CALLOUT LAYER & VIRTUAL OPERATOR CURSOR
  // ============================================================
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);

  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };

  const fmtMMSS = (s) => `00:${String(Math.floor(Math.max(0, s))).padStart(2, '0')}`;
  const fmtHHMMSS = (s) => {
    const tot = Math.floor(Math.max(0, s));
    const hh = String(Math.floor(tot / 3600)).padStart(2, '0');
    const mm = String(Math.floor((tot % 3600) / 60)).padStart(2, '0');
    const ss = String(tot % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  };

  return {
    spots,
    viewSpots,
    dispSpots,
    btn,
    seqBtn,
    viewBtn,
    dispBtn,
    root: ui,
    timeline: (k) => [TL.x + k * TL.w, 821],
    speedKnob: (k) => [SP.x + k * SP.w, 824],
    TL,
    SP,
    update(s) {
      const m = s.mech;
      const disp = s.display || {};
      const idx = m.fingers[0];

      // Determine active headline mode
      let activeMode = SEQ_HEADLINE[s.seq] || 'POWER GRIP';
      if (disp.exploded) activeMode = 'TEARDOWN';
      else if (disp.coreopen) activeMode = 'CORE OPEN';
      else if (disp.xray) activeMode = 'X-RAY SCAN';

      // Header load meter (20 segments filling in signal orange with m.peakTensionN)
      const loadNorm = Math.max(0, Math.min(1, m.peakTensionN / 52));
      const litTicks = Math.max(1, Math.round(loadNorm * 20));
      for (let i = 0; i < 20; i++) {
        meterTicks[i].style.background = i < litTicks ? C.or : '#e6e0d6';
      }
      hdrLoadVal.textContent = `${m.peakTensionN.toFixed(1)} N`;
      hdrRuntime.textContent = fmtHHMMSS(s.runtime ?? s.tau ?? 0);
      hdrStatusText.textContent = activeMode;
      modeHeadline.textContent = activeMode;

      // 01 TENDON KINEMATICS: top numeric readouts + live animated 2D SVG ball-screw & 3-link finger
      idxMmVal.innerHTML = `${idx.excursionMm.toFixed(1)}<span style="font-size:10px;color:${C.mute};margin-left:3px">MM</span>`;
      idxDegVal.textContent = `${Math.round(idx.totalDeg)}°`;
      {
        const sNorm = idx.stroke;
        const nutX = 70 - sNorm * 38;
        const j0 = [146, 46]; // Raised pivot for generous clearance above bottom formula
        const a1 = idx.mcp * 0.9;
        const a2 = a1 + idx.pip * 0.9;
        const a3 = a2 + idx.dip * 0.9;
        const L1 = 34;
        const L2 = 22;
        const L3 = 15;
        const j1 = [j0[0] + Math.cos(a1) * L1, j0[1] + Math.sin(a1) * L1];
        const j2 = [j1[0] + Math.cos(a2) * L2, j1[1] + Math.sin(a2) * L2];
        const tip = [j2[0] + Math.cos(a3) * L3, j2[1] + Math.sin(a3) * L3];
        const off = (pt, ang, r) => [pt[0] - Math.sin(ang) * r, pt[1] + Math.cos(ang) * r];
        const t1 = off(j0, a1 * 0.5, 6.2);
        const t2 = off(j1, (a1 + a2) * 0.5, 5.0);
        const t3 = off(j2, (a2 + a3) * 0.5, 4.0);

        let h = `<text x="0" y="10" font-size="7.2" letter-spacing="1.1" fill="${C.mute}" font-family="JetBrains Mono">BALL-SCREW ACTUATOR</text>`;
        h += `<text x="146" y="10" font-size="7.2" letter-spacing="1.1" fill="${C.mute}" font-family="JetBrains Mono">INDEX 3-LINK</text>`;
        // Forearm motor + rail box
        h += `<rect x="2" y="28" width="22" height="26" rx="2.5" fill="#27292e"/>`;
        h += `<rect x="24" y="38" width="76" height="6" rx="2" fill="#ece6da" stroke="${C.ink}" stroke-width="0.95"/>`;
        const phasePx = (idx.excursionMm * 3) % 8;
        for (let k = 0; k < 9; k++) {
          const tx = 28 + ((k * 8 + phasePx) % 68);
          h += `<line x1="${tx.toFixed(1)}" y1="38" x2="${(tx + 2).toFixed(1)}" y2="44" stroke="${C.mute}" stroke-width="0.9"/>`;
        }
        // Moving carriage nut
        h += `<rect x="${nutX.toFixed(1)}" y="31" width="11" height="20" rx="2" fill="${C.or}"/>`;
        // Carpal guide pulley
        const rotDeg = ((idx.excursionMm * 14) % 360).toFixed(1);
        h += `<g transform="translate(114 48) rotate(${rotDeg})"><circle r="8.5" fill="#fffefb" stroke="${C.ink}" stroke-width="1.15"/><line x1="-6.5" y1="0" x2="6.5" y2="0" stroke="${C.mute}" stroke-width="0.95"/><line x1="0" y1="-6.5" x2="0" y2="6.5" stroke="${C.mute}" stroke-width="0.95"/></g>`;
        // Active vermilion tendon path
        h += `<polyline points="${(nutX + 11).toFixed(1)},41 114,56.5 ${t1[0].toFixed(1)},${t1[1].toFixed(1)} ${t2[0].toFixed(1)},${t2[1].toFixed(1)} ${t3[0].toFixed(1)},${t3[1].toFixed(1)} ${tip[0].toFixed(1)},${tip[1].toFixed(1)}" fill="none" stroke="${C.or}" stroke-width="2.0" stroke-linejoin="round"/>`;
        // Articulated phalanges
        h += `<line x1="${j0[0]}" y1="${j0[1]}" x2="${j1[0].toFixed(1)}" y2="${j1[1].toFixed(1)}" stroke="${C.ink}" stroke-width="5.8" stroke-linecap="round"/>`;
        h += `<line x1="${j1[0].toFixed(1)}" y1="${j1[1].toFixed(1)}" x2="${j2[0].toFixed(1)}" y2="${j2[1].toFixed(1)}" stroke="${C.ink}" stroke-width="4.7" stroke-linecap="round"/>`;
        h += `<line x1="${j2[0].toFixed(1)}" y1="${j2[1].toFixed(1)}" x2="${tip[0].toFixed(1)}" y2="${tip[1].toFixed(1)}" stroke="${C.ink}" stroke-width="3.8" stroke-linecap="round"/>`;
        for (const pt of [j0, j1, j2]) {
          h += `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="2.9" fill="#fffefb" stroke="${C.ink}" stroke-width="1.2"/>`;
        }
        h += `<circle cx="${tip[0].toFixed(1)}" cy="${tip[1].toFixed(1)}" r="3.4" fill="${idx.tactileN > 0.5 ? C.or : C.mute}"/>`;
        // Generous clearance separator + bottom formula
        h += `<line x1="0" y1="138" x2="256" y2="138" stroke="${C.line}" stroke-width="1"/>`;
        h += `<text x="0" y="154" font-size="7.3" letter-spacing="1" fill="${C.mute}" font-family="JetBrains Mono">EXCURSION ΔL = Σ rᵢ·θᵢ  (${idx.excursionMm.toFixed(1)} / 28 MM)</text>`;
        sch.innerHTML = h;
      }

      // 02 POWER: 10 segmented LED blocks (orange + green, Mellis HB-7 style) + W / V / C
      {
        const reservePct = Math.round(92 - m.meanStroke * 9 - (m.powerW / 32) * 5);
        pwrPct.innerHTML = `${reservePct}<span style="font-size:11px;color:${C.mute};margin-left:2px">%</span>`;
        const litLeds = Math.max(2, Math.min(10, Math.round(reservePct / 10)));
        for (let i = 0; i < 10; i++) {
          if (i < litLeds) {
            ledBlocks[i].style.background = i < 2 ? C.or : C.green;
          } else {
            ledBlocks[i].style.background = '#e6e0d6';
          }
        }
        pwrWVal.textContent = `${m.powerW.toFixed(1)} W`;
        busVVal.textContent = `${m.busV.toFixed(2)} V`;
        tempCVal.textContent = `${m.tempC.toFixed(0)} °C`;
      }

      // 03 JOINT SERVOS: 6 micro-bars + peak tension & grip force
      {
        const wristNorm = Math.min(1, (Math.abs(m.wristPitch) + Math.abs(m.wristRoll)) / 0.36);
        const wristDeg = Math.round(((m.wristPitch + m.wristRoll) * 180) / Math.PI);
        const rows = [
          [m.thumb.flexStroke, `${Math.round(m.thumb.flexStroke * 100)}% · ${Math.round(m.thumb.totalDeg)}°`],
          [m.fingers[0].stroke, `${Math.round(m.fingers[0].stroke * 100)}% · ${Math.round(m.fingers[0].totalDeg)}°`],
          [m.fingers[1].stroke, `${Math.round(m.fingers[1].stroke * 100)}% · ${Math.round(m.fingers[1].totalDeg)}°`],
          [m.fingers[2].stroke, `${Math.round(m.fingers[2].stroke * 100)}% · ${Math.round(m.fingers[2].totalDeg)}°`],
          [m.fingers[3].stroke, `${Math.round(m.fingers[3].stroke * 100)}% · ${Math.round(m.fingers[3].totalDeg)}°`],
          [wristNorm, `${Math.round(wristNorm * 100)}% · ${wristDeg >= 0 ? '+' : ''}${wristDeg}°`],
        ];
        rows.forEach(([k, label], i) => {
          const clamped = Math.max(0, Math.min(1, k));
          servoRows[i].bar.style.width = `${(clamped * 136).toFixed(1)}px`;
          servoRows[i].bar.style.background = disp.exploded || clamped > 0.72 ? C.or : C.ink;
          servoRows[i].val.textContent = label;
        });
        const highTorque = m.peakTensionN > 24 || disp.exploded;
        servoBadge.textContent = disp.exploded ? 'DETACHED' : highTorque ? 'ENGAGED' : 'NOMINAL';
        servoBadge.style.background = highTorque ? C.or : C.green;
        peakVal.textContent = `${m.peakTensionN.toFixed(1)} N`;
        gripVal.textContent = `${m.gripForceN.toFixed(1)} N`;
      }

      // 04 / 05 / 06 Buttons active state (no transitions for frame-accurate capture)
      const onBtn = (node, on) => {
        node.style.background = on ? C.or : '#fffefb';
        node.style.color = on ? '#fff' : C.ink;
        node.style.borderColor = on ? C.or : C.faint;
      };
      for (const k of SEQS) onBtn(seqBtn[k], s.seq === k);
      for (const k of VIEWS) onBtn(viewBtn[k], s.view === k);
      for (const k of DISPLAY) onBtn(dispBtn[k], !!disp[k]);

      // 07 SUBSYSTEMS live status pills
      {
        const states = disp.exploded
          ? [
              ['DETACHED', C.or],
              ['DETACHED', C.or],
              ['DETACHED', C.or],
              ['DETACHED', C.or],
              ['DETACHED', C.or],
              ['DETACHED', C.or],
            ]
          : [
              m.gripForceN > 4 ? ['ENGAGED', C.or] : ['NOMINAL', C.green],
              disp.coreopen || disp.xray
                ? ['OPEN', C.or]
                : m.peakTensionN > 22
                  ? ['ENGAGED', C.or]
                  : ['NOMINAL', C.green],
              disp.xray
                ? ['OPEN', C.or]
                : Math.abs(m.wristPitch) > 0.08 || Math.abs(m.wristRoll) > 0.08
                  ? ['ENGAGED', C.or]
                  : ['NOMINAL', C.green],
              disp.tendons || m.peakTensionN > 20 ? ['ENGAGED', C.or] : ['NOMINAL', C.green],
              disp.xray ? ['OPEN', C.or] : m.meanStroke > 0.35 ? ['ENGAGED', C.or] : ['NOMINAL', C.green],
              m.thumb.opp > 0.45 ? ['ENGAGED', C.or] : ['NOMINAL', C.green],
            ];
        states.forEach(([txt, bg], i) => {
          subPills[i].textContent = txt;
          subPills[i].style.background = bg;
        });
      }

      // 08 OPERATION LOG: play/pause, timeline, speed
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      opFrom.textContent = m.from;
      opTo.textContent = m.to;
      opPhase.textContent = disp.exploded
        ? 'OPERATOR · EXPLODED TEARDOWN'
        : disp.coreopen
          ? 'OPERATOR · PALM CORE OPEN'
          : m.phase;
      tlFill.style.width = `${(s.prog * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + s.prog * TL.w).toFixed(1)}px`;
      tlTime.textContent = `${fmtMMSS(s.tau)} / ${fmtMMSS(m.dur)}`;
      spFill.style.width = `${(s.speedK * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + s.speedK * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;

      // 3D Engineering Callouts
      let lh = '';
      let ch = '';
      for (const c of s.callouts || []) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const ex = right ? lx - 8 : lx + c.w + 8;
        const midX = right ? ex - 16 : ex + 16;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${midX.toFixed(1)},${(ly + 6).toFixed(1)} ${ex.toFixed(1)},${(ly + 6).toFixed(1)}" fill="none" stroke="${C.ink}" stroke-width="0.9" opacity="${(c.o * 0.65).toFixed(2)}"/>`;
        lh += `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      if (s.cursor) pointer(s.cursor);
    },
    pointer,
  };
}
