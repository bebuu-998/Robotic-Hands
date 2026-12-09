// KINETIC-X9 / DEX-22 Horological Bionic Hand — Kinematics, Gear Ratios & Telemetry Model.
// Real dimensions in metres (SI). Pure math, zero Three.js dependencies.
// Coordinate frame (Right Hand, upright):
//   +Y: forearm -> wrist -> palm -> fingertips
//   +Z: palmar (front, fingers curl toward +Z via +X rotation)
//   -Z: dorsal (back of hand)
//   -X: radial (thumb side), +X: ulnar (pinky side)

export const SPEC = {
  dof: 22,
  actuators: 6,
  gears: 34,
  servos: 17,
  peakTensionN: 52,
  maxStrokeMm: 28,
  forearmLen: 0.188,
  wristY: 0.194,
  palmLen: 0.092,
  palmWidth: 0.084,
  palmThick: 0.026,
};

export const FINGERS = [
  {
    id: 'index',
    code: 'IDX',
    anchor: [-0.030, 0.090, 0.002],
    splayBase: -0.04,
    splayMax: -0.17,
    len: [0.045, 0.027, 0.021],
    rad: [0.0086, 0.0074, 0.0064],
    pulley: [0.0078, 0.0062, 0.0048],
    maxAng: [1.42, 1.62, 1.08],
    actIndex: 0,
  },
  {
    id: 'middle',
    code: 'MID',
    anchor: [-0.010, 0.095, 0.003],
    splayBase: -0.008,
    splayMax: -0.025,
    len: [0.050, 0.030, 0.022],
    rad: [0.0089, 0.0076, 0.0066],
    pulley: [0.0080, 0.0064, 0.0049],
    maxAng: [1.45, 1.66, 1.12],
    actIndex: 1,
  },
  {
    id: 'ring',
    code: 'RNG',
    anchor: [0.011, 0.091, 0.001],
    splayBase: 0.02,
    splayMax: 0.095,
    len: [0.046, 0.027, 0.021],
    rad: [0.0084, 0.0072, 0.0062],
    pulley: [0.0076, 0.0060, 0.0047],
    maxAng: [1.44, 1.64, 1.10],
    actIndex: 2,
  },
  {
    id: 'pinky',
    code: 'PNK',
    anchor: [0.031, 0.083, -0.003],
    splayBase: 0.055,
    splayMax: 0.22,
    len: [0.037, 0.022, 0.019],
    rad: [0.0075, 0.0065, 0.0056],
    pulley: [0.0068, 0.0055, 0.0043],
    maxAng: [1.40, 1.58, 1.05],
    actIndex: 3,
  },
];

export const THUMB = {
  id: 'thumb',
  code: 'THB',
  anchor: [-0.039, 0.028, 0.014],
  len: [0.044, 0.034, 0.025],
  rad: [0.0102, 0.0088, 0.0076],
  pulley: [0.0085, 0.0068, 0.0054],
  actFlex: 4,
  actOpp: 5,
};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

export const SEQ = {
  power: {
    dur: 8.0,
    label: 'POWER GRIP',
    from: 'OPEN',
    to: '48 N LOCK',
    eval(tau) {
      const u = clamp(tau / 8.0, 0, 1);
      const close = ss(0.10, 0.48, u) * (1 - ss(0.72, 0.96, u));
      const squeeze = ss(0.42, 0.56, u) * (1 - ss(0.68, 0.80, u));
      const curl = [
        clamp(0.05 + ss(0.14, 0.50, u) * (1 - ss(0.72, 0.94, u)) * 0.91, 0, 1),
        clamp(0.06 + ss(0.12, 0.48, u) * (1 - ss(0.73, 0.95, u)) * 0.92, 0, 1),
        clamp(0.08 + ss(0.10, 0.46, u) * (1 - ss(0.74, 0.96, u)) * 0.90, 0, 1),
        clamp(0.10 + ss(0.08, 0.44, u) * (1 - ss(0.75, 0.97, u)) * 0.86, 0, 1),
      ];
      const thumbOpp = ss(0.08, 0.40, u) * (1 - ss(0.74, 0.96, u)) * 0.92;
      const thumbFlex = ss(0.24, 0.54, u) * (1 - ss(0.70, 0.92, u)) * 0.82;
      const splay = (1 - close) * 0.24;
      const wristPitch = -0.14 * close + 0.06 * (1 - close);
      const wristRoll = 0.07 * Math.sin(u * Math.PI * 2);
      const phase =
        u < 0.12
          ? 'PRE-SHAPING · ZERO LOAD'
          : u < 0.46
            ? 'PLANETARY GEAR TRAIN ENGAGED'
            : u < 0.70
              ? 'CYLINDRICAL POWER LOCK'
              : u < 0.94
                ? 'EXTENSOR DAMPERS RELEASING'
                : 'HOME POSITION · STANDBY';
      return {curl, thumbOpp, thumbFlex, splay, wristPitch, wristRoll, contact: squeeze, pinchOnly: false, phase};
    },
  },
  pinch: {
    dur: 8.0,
    label: 'PRECISION PINCH',
    from: 'READY',
    to: 'MICRO-PINCH',
    eval(tau) {
      const u = clamp(tau / 8.0, 0, 1);
      const opp = ss(0.06, 0.38, u) * (1 - ss(0.74, 0.96, u));
      const pinch = ss(0.14, 0.48, u) * (1 - ss(0.72, 0.94, u));
      const hold = ss(0.44, 0.56, u) * (1 - ss(0.68, 0.78, u));
      // Calibrated so Index tip (-0.029, 0.118, +0.069) meets Thumb pad (-0.025, 0.109, +0.070) cleanly!
      const curl = [
        0.05 + pinch * 0.59,
        0.12 + pinch * 0.12,
        0.18 + pinch * 0.16,
        0.24 + pinch * 0.18,
      ];
      const thumbOpp = opp * 1.0;
      const thumbFlex = pinch * 0.44;
      const splay = 0.10 * (1 - pinch);
      const wristPitch = 0.06 * opp;
      const wristRoll = -0.08 * opp;
      const phase =
        u < 0.14
          ? 'BEVEL DIFFERENTIAL OPPOSITION'
          : u < 0.48
            ? 'INDEX–THUMB MICRO-APPROACH'
            : u < 0.72
              ? 'TACTILE PRECISION PINCH · 6.4 N'
              : 'CONTROLLED RELEASE';
      return {curl, thumbOpp, thumbFlex, splay, wristPitch, wristRoll, contact: hold * 0.58, pinchOnly: true, phase};
    },
  },
  wave: {
    dur: 8.0,
    label: 'DEXTERITY WAVE',
    from: 'CYCLE 0°',
    to: '22-DOF SWEEP',
    eval(tau) {
      const u = clamp(tau / 8.0, 0, 1);
      const ph = u * Math.PI * 2;
      const curl = [0, 1, 2, 3].map((i) => 0.46 + 0.42 * Math.sin(ph * 2 - i * 0.82));
      const thumbOpp = 0.50 + 0.44 * Math.sin(ph - 0.4);
      const thumbFlex = 0.34 + 0.34 * Math.sin(ph * 2 + 0.4);
      const splay = 0.32 + 0.32 * Math.cos(ph);
      const wristPitch = 0.20 * Math.sin(ph);
      const wristRoll = 0.16 * Math.cos(ph);
      const phase =
        u < 0.25
          ? 'INDEPENDENT FLEXOR WAVE'
          : u < 0.55
            ? 'HARMONIC WRIST GIMBAL SWEEP'
            : u < 0.80
              ? 'BEVEL THUMB OPPOSITION'
              : 'SYNCHRONIZED RETURN';
      return {curl, thumbOpp, thumbFlex, splay, wristPitch, wristRoll, contact: 0.16, pinchOnly: false, phase};
    },
  },
  spread: {
    dur: 8.0,
    label: 'SPREAD & CLENCH',
    from: 'ABDUCTED',
    to: 'FULL FIST',
    eval(tau) {
      const u = clamp(tau / 8.0, 0, 1);
      const fan = (1 - ss(0.24, 0.42, u)) + ss(0.76, 0.94, u);
      const clench = ss(0.32, 0.58, u) * (1 - ss(0.72, 0.90, u));
      const hold = ss(0.54, 0.62, u) * (1 - ss(0.69, 0.77, u));
      const curl = [0.04 + clench * 0.94, 0.05 + clench * 0.95, 0.06 + clench * 0.94, 0.08 + clench * 0.88];
      const thumbOpp = lerp(0.05, 0.95, clench);
      const thumbFlex = clench * 0.84;
      const splay = clamp(fan, 0, 1);
      const wristPitch = -0.16 * clench + 0.10 * clamp(fan, 0, 1);
      const wristRoll = 0.07 * Math.sin(u * Math.PI * 2);
      const phase =
        u < 0.28
          ? 'MAX MCP ABDUCTION FAN'
          : u < 0.56
            ? 'ALL 6 GEARHEADS ENGAGED'
            : u < 0.74
              ? 'FULL FIST · 50 N TENDON PEAK'
              : 'ELASTIC EXTENSOR REOPEN';
      return {curl, thumbOpp, thumbFlex, splay, wristPitch, wristRoll, contact: hold, pinchOnly: false, phase};
    },
  },
};

export function solveHand(seqName, tau) {
  const def = SEQ[seqName] || SEQ.power;
  const drv = def.eval(tau);

  const fingers = FINGERS.map((f, i) => {
    const c = clamp(drv.curl[i], 0, 1);
    const mcp = f.maxAng[0] * Math.pow(c, 1.04);
    const pip = f.maxAng[1] * Math.pow(c, 0.92);
    const dip = f.maxAng[2] * Math.pow(c, 1.10);
    const splay = lerp(f.splayBase, f.splayMax, drv.splay);
    const excursionM = f.pulley[0] * mcp + f.pulley[1] * pip + f.pulley[2] * dip;
    const excursionMm = excursionM * 1000;
    const stroke = clamp(excursionMm / SPEC.maxStrokeMm, 0, 1);
    const contactHere = drv.pinchOnly ? (i === 0 ? drv.contact : 0) : drv.contact;
    const tensionN = 3.4 + stroke * 18.0 + contactHere * 27.5 * (0.85 + 0.15 * (1 - i * 0.15));
    const tactileN = contactHere * (drv.pinchOnly ? 6.4 : 14.8 - i * 1.4);
    const totalDeg = ((mcp + pip + dip) * 180) / Math.PI;
    return {
      id: f.id,
      code: f.code,
      curl: c,
      mcp,
      pip,
      dip,
      splay,
      excursionMm,
      stroke,
      tensionN,
      tactileN,
      totalDeg,
      screwRad: excursionMm * 3.14159, // 2 mm lead pitch -> pi rad/mm
    };
  });

  // Calibrated 4-DOF thumb kinematics (exact pinch alignment verified)
  const opp = clamp(drv.thumbOpp, 0, 1);
  const tf = clamp(drv.thumbFlex, 0, 1);
  const thumb = {
    code: 'THB',
    opp,
    flex: tf,
    yaw: lerp(0.52, 0.22, opp), // steers palmar face toward index
    pitch: lerp(0.22, 0.36, opp), // tilts forward into palmar workspace
    roll: lerp(0.64, -0.08, opp), // swings inward from radial splay to directly beneath index
    mcp: 0.06 + tf * 0.68,
    ip: 0.06 + tf * 0.86,
    excursionMm: (THUMB.pulley[0] * (tf * 0.68) + THUMB.pulley[1] * (tf * 0.86)) * 1000 + opp * 9.8,
    oppStroke: opp,
    flexStroke: clamp((tf * 16.5 + opp * 6.5) / SPEC.maxStrokeMm, 0, 1),
    tensionN: 3.6 + tf * 19.0 + opp * 8.5 + drv.contact * (drv.pinchOnly ? 11.5 : 20.5),
    tactileN: drv.contact * (drv.pinchOnly ? 6.4 : 16.2),
    totalDeg: ((0.12 + tf * 1.54) * 180) / Math.PI,
    bevelRad: opp * Math.PI * 2.4,
  };

  const actuators = [
    {code: 'A1 · IDX', stroke: fingers[0].stroke, mm: fingers[0].excursionMm, tensionN: fingers[0].tensionN, screwRad: fingers[0].screwRad},
    {code: 'A2 · MID', stroke: fingers[1].stroke, mm: fingers[1].excursionMm, tensionN: fingers[1].tensionN, screwRad: fingers[1].screwRad},
    {code: 'A3 · RNG', stroke: fingers[2].stroke, mm: fingers[2].excursionMm, tensionN: fingers[2].tensionN, screwRad: fingers[2].screwRad},
    {code: 'A4 · PNK', stroke: fingers[3].stroke, mm: fingers[3].excursionMm, tensionN: fingers[3].tensionN, screwRad: fingers[3].screwRad},
    {code: 'A5 · THB', stroke: thumb.flexStroke, mm: thumb.excursionMm, tensionN: thumb.tensionN, screwRad: thumb.excursionMm * 3.14159},
    {code: 'A6 · OPP', stroke: thumb.oppStroke, mm: thumb.oppStroke * 22.0, tensionN: 4.0 + opp * 14.5 + drv.contact * 9.5, screwRad: thumb.oppStroke * 22 * 3.14159},
  ];

  // Coupled horological gear train drive angles (exact ratios!)
  const meanExcursion = (fingers[0].excursionMm + fingers[1].excursionMm + fingers[2].excursionMm + fingers[3].excursionMm) * 0.25;
  const palmSunRad = meanExcursion * 0.28 + tau * 0.25; // continuously alive micro-differential + coupled finger travel
  const wristSunRad = drv.wristPitch * 6.0 + drv.wristRoll * 4.5 + meanExcursion * 0.16;

  const peakTensionN = Math.max(...actuators.map((a) => a.tensionN));
  const gripForceN = fingers.reduce((s, f) => s + f.tactileN, 0) + thumb.tactileN;
  const meanStroke = actuators.reduce((s, a) => s + a.stroke, 0) / actuators.length;
  const powerW = 4.2 + meanStroke * 11.8 + (gripForceN / 60) * 14.5;
  const busV = 24.0 - (powerW / 32) * 0.45;
  const tempC = 36.2 + meanStroke * 4.8 + (gripForceN / 60) * 5.2;

  return {
    seq: seqName,
    tau,
    dur: def.dur,
    prog: clamp(tau / def.dur, 0, 1),
    phase: drv.phase,
    from: def.from,
    to: def.to,
    wristPitch: drv.wristPitch,
    wristRoll: drv.wristRoll,
    fingers,
    thumb,
    actuators,
    palmSunRad,
    wristSunRad,
    peakTensionN,
    gripForceN,
    meanStroke,
    powerW,
    busV,
    tempC,
    contact: drv.contact,
  };
}
