// Manus HX-9 Bionic Hand — Palm Core, Clamshell Ceramic Carapace, 4 Articulated Fingers & 4-DOF Thumb.
// Aesthetic: Mellis HB-7 / Telson SC-8 / Pelagos OC-8
//   - Pure matte ceramic-white curved armor shells with dark recessed seams, micro-bolts & orange dashes
//   - Dense charcoal-black mechanical core, 5-gear horological coaxial transmission, 20 braided neural cables,
//     copper micro-toroids & signal-orange capacitor canisters revealed on coreOpen / explode / xray
//   - Iconic signal-orange rotary harmonic servo drums + exposed gold spur gears at every finger & thumb joint
//   - Dynamic zero-GC vermilion flexor tendons + dorsal braided flex-hoses + capacitive tactile pads
import * as THREE from 'three';
import {alignStrut, buildBevelGear, buildSpurGear, extrudeZ, facetedPlate, makeSpurGearGeo} from './gears.js';
import {FINGERS, THUMB} from './kin.js';
import {buildServoDrum} from './materials.js';

const V3 = THREE.Vector3;

function castRecv(m) {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function palmWindowPlate(sx = 1, sy = 1, holeR = 0.0235, holeY = 0.054) {
  const s = new THREE.Shape();
  const p = (x, y) => [x * sx, y * sy];
  const pts = [
    p(-0.027, 0.009),
    p(0.027, 0.009),
    p(0.041, 0.028),
    p(0.043, 0.074),
    p(0.035, 0.088),
    p(0.012, 0.093),
    p(-0.012, 0.094),
    p(-0.035, 0.090),
    p(-0.043, 0.073),
    p(-0.041, 0.038),
  ];
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, holeY, holeR, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

/**
 * Builds a closed thick-walled curved cylindrical-arc armor shell centered at Y=0.
 * Smooth dorsal/lateral curvature with crisp machined chamfered rim walls (separate normal groups).
 * Angle theta = 0 lies on -Z (dorsal); positive theta wraps toward +X.
 */
function makeCurvedShellGeo({
  r0 = 0.0085,
  r1 = 0.0076,
  len = 0.032,
  thick = 0.0022,
  arcStart = -Math.PI * 0.62,
  arcSpan = Math.PI * 1.24,
  radSegs = 14,
  lenSegs = 6,
  bulge = 0.07,
  zScale = 1.0,
} = {}) {
  const pos = [];
  const idx = [];
  const pushV = (x, y, z) => {
    pos.push(x, y, z);
    return pos.length / 3 - 1;
  };

  // Evaluate inner & outer rings for each (i, j)
  const outGrid = [];
  const inGrid = [];
  for (let i = 0; i <= lenSegs; i++) {
    const u = i / lenSegs;
    const y = (u - 0.5) * len;
    const rBase = r0 + (r1 - r0) * u;
    const arch = Math.sin(u * Math.PI);
    const rIn = rBase * (1 + arch * bulge * 0.45);
    const tLocal = thick * (0.42 + 0.58 * Math.pow(arch, 0.28));
    const rOut = rIn + tLocal;

    const oRow = [];
    const iRow = [];
    for (let j = 0; j <= radSegs; j++) {
      const v = j / radSegs;
      const th = arcStart + v * arcSpan;
      const sx = Math.sin(th);
      const cz = -Math.cos(th) * zScale;
      // Soft edge bevel at lateral borders
      const sideArch = Math.sin(v * Math.PI);
      const rO = rIn + (rOut - rIn) * (0.55 + 0.45 * Math.pow(sideArch, 0.25));
      oRow.push([sx * rO, y, cz * rO]);
      iRow.push([sx * rIn, y, cz * rIn]);
    }
    outGrid.push(oRow);
    inGrid.push(iRow);
  }

  // 1. Outer smooth surface (outward normal: +e_i x +e_j)
  const oBase = [];
  for (let i = 0; i <= lenSegs; i++) {
    const row = [];
    for (let j = 0; j <= radSegs; j++) row.push(pushV(...outGrid[i][j]));
    oBase.push(row);
  }
  for (let i = 0; i < lenSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = oBase[i][j];
      const b = oBase[i + 1][j];
      const c = oBase[i + 1][j + 1];
      const d = oBase[i][j + 1];
      idx.push(a, b, c, a, c, d);
    }
  }

  // 2. Inner smooth surface (inward normal)
  const iBase = [];
  for (let i = 0; i <= lenSegs; i++) {
    const row = [];
    for (let j = 0; j <= radSegs; j++) row.push(pushV(...inGrid[i][j]));
    iBase.push(row);
  }
  for (let i = 0; i < lenSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = iBase[i][j];
      const b = iBase[i + 1][j];
      const c = iBase[i + 1][j + 1];
      const d = iBase[i][j + 1];
      idx.push(a, c, b, a, d, c);
    }
  }

  // 3. Bottom rim (i = 0, normal -Y)
  const bOut = [];
  const bIn = [];
  for (let j = 0; j <= radSegs; j++) {
    bOut.push(pushV(...outGrid[0][j]));
    bIn.push(pushV(...inGrid[0][j]));
  }
  for (let j = 0; j < radSegs; j++) {
    idx.push(bOut[j], bOut[j + 1], bIn[j + 1], bOut[j], bIn[j + 1], bIn[j]);
  }

  // 4. Top rim (i = lenSegs, normal +Y)
  const tOut = [];
  const tIn = [];
  for (let j = 0; j <= radSegs; j++) {
    tOut.push(pushV(...outGrid[lenSegs][j]));
    tIn.push(pushV(...inGrid[lenSegs][j]));
  }
  for (let j = 0; j < radSegs; j++) {
    idx.push(tOut[j], tIn[j + 1], tOut[j + 1], tOut[j], tIn[j], tIn[j + 1]);
  }

  // 5. Left side wall (j = 0, normal -theta)
  const lOut = [];
  const lIn = [];
  for (let i = 0; i <= lenSegs; i++) {
    lOut.push(pushV(...outGrid[i][0]));
    lIn.push(pushV(...inGrid[i][0]));
  }
  for (let i = 0; i < lenSegs; i++) {
    idx.push(lOut[i], lIn[i], lIn[i + 1], lOut[i], lIn[i + 1], lOut[i + 1]);
  }

  // 6. Right side wall (j = radSegs, normal +theta)
  const rOutArr = [];
  const rInArr = [];
  for (let i = 0; i <= lenSegs; i++) {
    rOutArr.push(pushV(...outGrid[i][radSegs]));
    rInArr.push(pushV(...inGrid[i][radSegs]));
  }
  for (let i = 0; i < lenSegs; i++) {
    idx.push(rOutArr[i], rInArr[i + 1], rInArr[i], rOutArr[i], rOutArr[i + 1], rInArr[i + 1]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a thick double-curved ceramic shell patch from an evaluator fn(u, v) -> [x, y, z, nx, ny, nz]
 * where u in [0..1], v in [0..1]. Automatically orients triangles along outward normal.
 */
function makeThickPatchGeo({uSegs = 10, vSegs = 12, thick = 0.0028, evalPt}) {
  const pos = [];
  const idx = [];
  const pushV = (p) => {
    pos.push(p[0], p[1], p[2]);
    return pos.length / 3 - 1;
  };

  const outG = [];
  const inG = [];
  let sampleN = [0, 0, -1];
  for (let i = 0; i <= vSegs; i++) {
    const v = i / vSegs;
    const oRow = [];
    const iRow = [];
    for (let j = 0; j <= uSegs; j++) {
      const u = j / uSegs;
      const [x, y, z, nx, ny, nz] = evalPt(u, v);
      const nl = Math.hypot(nx, ny, nz) || 1;
      const ux = nx / nl;
      const uy = ny / nl;
      const uz = nz / nl;
      if (i === Math.floor(vSegs / 2) && j === Math.floor(uSegs / 2)) sampleN = [ux, uy, uz];
      const edgeU = Math.sin(u * Math.PI);
      const edgeV = Math.sin(v * Math.PI);
      const t = thick * (0.48 + 0.52 * Math.pow(Math.min(edgeU, edgeV), 0.25));
      oRow.push([x, y, z]);
      iRow.push([x - ux * t, y - uy * t, z - uz * t]);
    }
    outG.push(oRow);
    inG.push(iRow);
  }

  // Detect winding sign at patch center: compare (dv x du) against sampleN
  const mi = Math.floor(vSegs / 2);
  const mj = Math.floor(uSegs / 2);
  const p0 = outG[mi][mj];
  const pV = outG[mi + 1][mj];
  const pU = outG[mi][mj + 1];
  const dv = [pV[0] - p0[0], pV[1] - p0[1], pV[2] - p0[2]];
  const du = [pU[0] - p0[0], pU[1] - p0[1], pU[2] - p0[2]];
  const cx = dv[1] * du[2] - dv[2] * du[1];
  const cy = dv[2] * du[0] - dv[0] * du[2];
  const cz = dv[0] * du[1] - dv[1] * du[0];
  const flip = cx * sampleN[0] + cy * sampleN[1] + cz * sampleN[2] < 0;

  const emitQuad = (a, b, c, d, invert) => {
    if (!invert) idx.push(a, b, c, a, c, d);
    else idx.push(a, c, b, a, d, c);
  };

  // Outer surface
  const oIdx = [];
  for (let i = 0; i <= vSegs; i++) {
    const row = [];
    for (let j = 0; j <= uSegs; j++) row.push(pushV(outG[i][j]));
    oIdx.push(row);
  }
  for (let i = 0; i < vSegs; i++) {
    for (let j = 0; j < uSegs; j++) {
      emitQuad(oIdx[i][j], oIdx[i + 1][j], oIdx[i + 1][j + 1], oIdx[i][j + 1], flip);
    }
  }

  // Inner surface
  const iIdx = [];
  for (let i = 0; i <= vSegs; i++) {
    const row = [];
    for (let j = 0; j <= uSegs; j++) row.push(pushV(inG[i][j]));
    iIdx.push(row);
  }
  for (let i = 0; i < vSegs; i++) {
    for (let j = 0; j < uSegs; j++) {
      emitQuad(iIdx[i][j], iIdx[i + 1][j], iIdx[i + 1][j + 1], iIdx[i][j + 1], !flip);
    }
  }

  // 4 Sidewalls
  const addWall = (ptsOut, ptsIn, invert) => {
    const vo = ptsOut.map(pushV);
    const vi = ptsIn.map(pushV);
    for (let k = 0; k < vo.length - 1; k++) {
      emitQuad(vo[k], vo[k + 1], vi[k + 1], vi[k], invert);
    }
  };
  // v = 0 edge
  addWall(outG[0], inG[0], flip);
  // v = vSegs edge
  addWall(outG[vSegs], inG[vSegs], !flip);
  // u = 0 edge
  addWall(
    outG.map((r) => r[0]),
    inG.map((r) => r[0]),
    !flip,
  );
  // u = uSegs edge
  addWall(
    outG.map((r) => r[uSegs]),
    inG.map((r) => r[uSegs]),
    flip,
  );

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function buildPalmAndFingers({mats, reg, palm, actParts, wristGuides, root}) {
  // Shared reusable primitives (zero bloat, crisp detail)
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 12);
  const microBoltGeo = new THREE.CylinderGeometry(0.00115, 0.00115, 0.0018, 6);
  const palmBoltGeo = new THREE.CylinderGeometry(0.0015, 0.0015, 0.0022, 6);

  // Exposed gold spur gears mounted inside MCP & PIP orange harmonic servo drums
  const mcpGearGeo = makeSpurGearGeo({teeth: 14, mod: 0.00124, thickness: 0.0024, bore: 0.0026, holes: 0, bevel: 0.00018});
  const pipGearGeo = makeSpurGearGeo({teeth: 12, mod: 0.00120, thickness: 0.0020, bore: 0.0022, holes: 0, bevel: 0.00016});
  const thumbMcpGearGeo = makeSpurGearGeo({teeth: 14, mod: 0.00136, thickness: 0.0026, bore: 0.0028, holes: 0, bevel: 0.00018});
  const thumbIpGearGeo = makeSpurGearGeo({teeth: 12, mod: 0.00128, thickness: 0.0022, bore: 0.0024, holes: 0, bevel: 0.00016});

  const makePulley = (r, w) => {
    const g = new THREE.Group();
    const body = castRecv(new THREE.Mesh(unitCyl, mats.gold));
    body.scale.set(r, w, r);
    body.rotation.z = Math.PI / 2;
    const fA = castRecv(new THREE.Mesh(unitCyl, mats.gold));
    fA.scale.set(r * 1.24, w * 0.22, r * 1.24);
    fA.rotation.z = Math.PI / 2;
    fA.position.x = w * 0.42;
    const fB = fA.clone();
    fB.position.x = -w * 0.42;
    const hub = castRecv(new THREE.Mesh(unitCyl, mats.chrome));
    hub.scale.set(r * 0.40, w * 1.38, r * 0.40);
    hub.rotation.z = Math.PI / 2;
    g.add(body, fA, fB, hub);
    return g;
  };

  // ============================================================
  // 1. DENSE PELAGOS OC-8 MECHANICAL NEURAL & GEARBOX CORE INSIDE PALM
  // ============================================================
  // Sculpted open-frame charcoal/titanium palm chassis with circular center bay (y = 0.054)
  const palmCoreFrame = castRecv(
    new THREE.Mesh(extrudeZ(palmWindowPlate(0.92, 0.94, 0.0235, 0.054), 0.0068, 0.0010), mats.charcoal),
  );
  palmCoreFrame.position.set(0, 0, -0.0020);
  palm.add(palmCoreFrame);

  // Machined titanium outer structural rim truss flanking the charcoal core
  const palmTiRim = castRecv(
    new THREE.Mesh(extrudeZ(palmWindowPlate(0.95, 0.95, 0.0252, 0.054), 0.0032, 0.0008), mats.titanium),
  );
  palmTiRim.position.set(0, 0, 0.0012);
  palm.add(palmTiRim);

  // Machined gunmetal ring bezel lining the central gear aperture
  const bayBezel = castRecv(new THREE.Mesh(new THREE.TorusGeometry(0.0238, 0.0016, 10, 40), mats.gunmetal));
  bayBezel.position.set(0, 0.054, -0.0005);
  palm.add(bayBezel);

  // Horizontal horological bridge bar behind the 5-gear train
  const gearBridge = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.0052, 0.0026), mats.gunmetal));
  gearBridge.position.set(0, 0.054, -0.0052);
  palm.add(gearBridge);

  const gearBridgeVert = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.0044, 0.050, 0.0024), mats.titanium));
  gearBridgeVert.position.set(0, 0.054, -0.0056);
  palm.add(gearBridgeVert);

  // 5-Gear Horological Coaxial Transmission at exact pitch distances (y = 0.054)
  const pMod = 0.00120;
  const pCenterY = 0.054;
  const palmGearCenter = buildSpurGear(
    {teeth: 18, mod: pMod, thickness: 0.0044, bore: 0.0028, holes: 5},
    mats.gold,
    mats.chrome,
  );
  palmGearCenter.position.set(0, pCenterY, 0.0006);
  palm.add(palmGearCenter);

  // Raised signal-orange jewel ring + chrome coaxial axle capping both faces of center main wheel
  for (const sz of [-1, 1]) {
    const jewelRing = castRecv(new THREE.Mesh(new THREE.TorusGeometry(0.0046, 0.0012, 10, 24), mats.orange));
    jewelRing.position.set(0, pCenterY, 0.0006 + sz * 0.0032);
    palm.add(jewelRing);

    const jewelCollar = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.0018, 16), mats.charcoal));
    jewelCollar.rotation.x = Math.PI / 2;
    jewelCollar.position.set(0, pCenterY, 0.0006 + sz * 0.0035);
    palm.add(jewelCollar);
  }
  const centerAxle = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(0.0020, 0.0020, 0.0115, 6), mats.chrome));
  centerAxle.rotation.x = Math.PI / 2;
  centerAxle.position.set(0, pCenterY, 0.0006);
  palm.add(centerAxle);

  // 4 Satellite gears: 2x 12T bronze/copper lower transfer + 2x 10T gold upper drive
  const satDefs = [
    {z: 12, angDeg: 205, mat: mats.copper, holes: 4},
    {z: 12, angDeg: -25, mat: mats.copper, holes: 4},
    {z: 10, angDeg: 124, mat: mats.gold, holes: 0},
    {z: 10, angDeg: 56, mat: mats.gold, holes: 0},
  ];
  const palmSatGears = satDefs.map((d) => {
    const dist = ((18 + d.z) * pMod) / 2;
    const a = (d.angDeg * Math.PI) / 180;
    const g = buildSpurGear(
      {teeth: d.z, mod: pMod, thickness: 0.0038, bore: 0.0020, holes: d.holes},
      d.mat,
      mats.chrome,
    );
    g.position.set(Math.cos(a) * dist, pCenterY + Math.sin(a) * dist, 0.0006);
    palm.add(g);
    return {g, ratio: -18 / d.z, phase: Math.PI / d.z + a * (1 + 18 / d.z)};
  });

  // Dense Tangled Black Micro-Cable Neural Core (20 tight looping curved TubeGeometry cables!)
  const neuralCables = [
    // Inner orbital loop bundles weaving tightly behind the 5-gear core
    [[-0.016, 0.014, -0.0042], [-0.028, 0.028, -0.0068], [-0.032, 0.052, -0.0074], [-0.026, 0.074, -0.0062], [-0.016, 0.084, -0.0036]],
    [[0.016, 0.014, -0.0042], [0.028, 0.028, -0.0068], [0.032, 0.052, -0.0074], [0.026, 0.074, -0.0062], [0.016, 0.084, -0.0036]],
    [[-0.010, 0.012, -0.0056], [-0.022, 0.030, -0.0082], [-0.018, 0.054, -0.0086], [-0.022, 0.072, -0.0078], [-0.028, 0.086, -0.0040]],
    [[0.010, 0.012, -0.0056], [0.022, 0.030, -0.0082], [0.018, 0.054, -0.0086], [0.022, 0.072, -0.0078], [0.028, 0.080, -0.0040]],
    // Cross-weaving dorsal neural spaghetti behind the central wheel
    [[-0.030, 0.036, -0.0058], [-0.014, 0.044, -0.0084], [0.002, 0.050, -0.0078], [0.018, 0.062, -0.0082], [0.032, 0.070, -0.0052]],
    [[0.030, 0.036, -0.0058], [0.014, 0.044, -0.0084], [-0.002, 0.058, -0.0078], [-0.018, 0.064, -0.0082], [-0.032, 0.072, -0.0052]],
    [[-0.024, 0.024, -0.0065], [-0.008, 0.034, -0.0086], [0.010, 0.036, -0.0082], [0.026, 0.046, -0.0068]],
    [[0.024, 0.024, -0.0065], [0.006, 0.032, -0.0076], [-0.012, 0.038, -0.0085], [-0.028, 0.048, -0.0068]],
    // Tight helical perimeter coils around left & right flanks
    [[-0.035, 0.032, -0.0020], [-0.039, 0.046, -0.0055], [-0.036, 0.062, -0.0072], [-0.034, 0.078, -0.0035]],
    [[0.035, 0.032, -0.0020], [0.039, 0.046, -0.0055], [0.036, 0.062, -0.0072], [0.034, 0.078, -0.0035]],
    [[-0.034, 0.042, 0.0022], [-0.038, 0.054, -0.0028], [-0.033, 0.068, -0.0065], [-0.020, 0.082, -0.0050]],
    [[0.034, 0.042, 0.0022], [0.038, 0.054, -0.0028], [0.033, 0.068, -0.0065], [0.020, 0.082, -0.0050]],
    // Upper knuckle bus loops feeding the 4 finger bays
    [[-0.029, 0.078, -0.0058], [-0.018, 0.086, -0.0078], [-0.006, 0.082, -0.0070], [0.008, 0.087, -0.0078], [0.022, 0.081, -0.0062]],
    [[-0.024, 0.068, -0.0074], [-0.010, 0.078, -0.0088], [0.004, 0.076, -0.0086], [0.020, 0.072, -0.0074]],
    // Lower wrist-to-core conduit looms
    [[-0.006, 0.010, -0.0052], [-0.012, 0.026, -0.0076], [-0.004, 0.040, -0.0084], [-0.010, 0.058, -0.0078], [-0.008, 0.084, -0.0048]],
    [[0.006, 0.010, -0.0052], [0.012, 0.026, -0.0076], [0.004, 0.040, -0.0084], [0.010, 0.058, -0.0078], [0.008, 0.084, -0.0048]],
    // S-curve tight loops around the 4 copper micro-toroids
    [[-0.032, 0.028, -0.0048], [-0.026, 0.038, -0.0088], [-0.019, 0.030, -0.0068], [-0.026, 0.022, -0.0045]],
    [[0.032, 0.028, -0.0048], [0.026, 0.038, -0.0088], [0.019, 0.030, -0.0068], [0.026, 0.022, -0.0045]],
    [[-0.033, 0.066, -0.0046], [-0.026, 0.074, -0.0086], [-0.018, 0.068, -0.0066], [-0.025, 0.060, -0.0044]],
    [[0.033, 0.066, -0.0046], [0.026, 0.074, -0.0086], [0.018, 0.068, -0.0066], [0.025, 0.060, -0.0044]],
  ];

  neuralCables.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2])));
    const r = 0.00095 + (idx % 3) * 0.00022;
    const mesh = castRecv(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, r, 6, false), mats.cableBlack));
    palm.add(mesh);
  });

  // 4 Copper Micro-Toroids tucked around the palm neural core
  const toroidSpecs = [
    {pos: [-0.025, 0.032, -0.0056], rot: [0.35, 0.40, 0.15], exp: [-0.018, -0.006, -0.020]},
    {pos: [0.025, 0.032, -0.0056], rot: [0.35, -0.40, -0.15], exp: [0.018, -0.006, -0.020]},
    {pos: [-0.026, 0.069, -0.0054], rot: [-0.30, 0.35, -0.12], exp: [-0.018, 0.008, -0.022]},
    {pos: [0.026, 0.069, -0.0054], rot: [-0.30, -0.35, 0.12], exp: [0.018, 0.008, -0.022]},
  ];
  for (const t of toroidSpecs) {
    const tg = new THREE.Group();
    tg.position.set(...t.pos);
    tg.rotation.set(...t.rot);
    const coil = castRecv(new THREE.Mesh(new THREE.TorusGeometry(0.0044, 0.0017, 10, 20), mats.copper));
    const core = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0038, 12), mats.charcoal));
    core.rotation.x = Math.PI / 2;
    tg.add(coil, core);
    reg.add(tg, {explodePos: t.exp, explodeRot: [0.3, 0.4, 0]});
    palm.add(tg);
  }

  // 4 Signal-Orange Micro-Capacitor Canisters (registered with radial explodePos!)
  const capSpecs = [
    {pos: [-0.031, 0.050, -0.0052], rot: [0, 0, 0.14], exp: [-0.028, 0.002, -0.026]},
    {pos: [0.031, 0.050, -0.0052], rot: [0, 0, -0.14], exp: [0.028, 0.002, -0.026]},
    {pos: [-0.016, 0.022, -0.0058], rot: [0, 0, -0.52], exp: [-0.016, -0.014, -0.028]},
    {pos: [0.016, 0.022, -0.0058], rot: [0, 0, 0.52], exp: [0.016, -0.014, -0.028]},
  ];
  for (const c of capSpecs) {
    const cg = new THREE.Group();
    cg.position.set(...c.pos);
    cg.rotation.set(...c.rot);
    const body = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(0.0030, 0.0030, 0.0115, 14), mats.orange));
    const collar = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.0024, 14), mats.charcoal));
    const capTop = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0018, 12), mats.chrome));
    capTop.position.y = 0.0064;
    const capBot = capTop.clone();
    capBot.position.y = -0.0064;
    cg.add(body, collar, capTop, capBot);
    reg.add(cg, {explodePos: c.exp, explodeRot: [0.2, 0, c.rot[2] * 1.4]});
    palm.add(cg);
  }

  // 8 Floating Machined Micro-Bolts around the palm chassis for rich CAD explode density
  const boltSpecs = [
    {pos: [-0.034, 0.076, -0.0072], exp: [-0.030, 0.012, -0.044]},
    {pos: [0.034, 0.076, -0.0072], exp: [0.030, 0.012, -0.044]},
    {pos: [-0.032, 0.026, -0.0072], exp: [-0.028, -0.008, -0.042]},
    {pos: [0.032, 0.026, -0.0072], exp: [0.028, -0.008, -0.042]},
    {pos: [-0.018, 0.084, 0.0046], exp: [-0.014, 0.014, 0.036]},
    {pos: [0.018, 0.084, 0.0046], exp: [0.014, 0.014, 0.036]},
    {pos: [-0.022, 0.018, 0.0046], exp: [-0.018, -0.010, 0.034]},
    {pos: [0.022, 0.018, 0.0046], exp: [0.018, -0.010, 0.034]},
  ];
  for (const b of boltSpecs) {
    const bm = castRecv(new THREE.Mesh(palmBoltGeo, mats.chrome));
    bm.rotation.x = Math.PI / 2;
    bm.position.set(...b.pos);
    reg.add(bm, {explodePos: b.exp});
    palm.add(bm);
  }

  // ============================================================
  // 2. HINGED CURVED CERAMIC-WHITE PALM CARAPACE PETALS (isShell: true)
  // ============================================================
  // Half-width anatomical profile of palm along v in [0..1] (y from 0.012 to 0.090)
  const palmHalfWidth = (v) => {
    if (v < 0.30) return 0.027 + (0.041 - 0.027) * (v / 0.30);
    if (v < 0.78) return 0.041 + (0.0435 - 0.041) * ((v - 0.30) / 0.48);
    return 0.0435 - 0.0075 * ((v - 0.78) / 0.22);
  };

  // Split Dorsal Ceramic Carapace: Left (side = -1) & Right (side = +1) hinged gull-wing petals!
  for (const side of [-1, 1]) {
    const hingeX = side * 0.0415;
    const hingeY = 0.051;
    const hingeZ = -0.0065;
    const petalPivot = new THREE.Group();
    petalPivot.position.set(hingeX, hingeY, hingeZ);
    palm.add(petalPivot);

    const petalGeo = makeThickPatchGeo({
      uSegs: 10,
      vSegs: 14,
      thick: 0.0030,
      evalPt: (u, v) => {
        // u = 0 at outer lateral hinge edge, u = 1 near centerline seam
        const yPalm = 0.013 + v * 0.077;
        const hw = palmHalfWidth(v);
        // Circular watchmaker peek notch around central orange jewel (y = 0.054, r = 0.0085)
        const dyJewel = yPalm - pCenterY;
        const notchR = 0.0088;
        const notch = Math.abs(dyJewel) < notchR ? Math.sqrt(notchR * notchR - dyJewel * dyJewel) : 0;
        const innerGap = Math.max(0.0014, notch + 0.0010);

        const xPalm = side * (hw * (1 - u) + innerGap * u);
        // Smooth compound dome curving outward toward -Z and wrapping cleanly around flanks
        const domeU = Math.sin(u * Math.PI * 0.52);
        const domeV = Math.sin(v * Math.PI);
        const zPalm = -0.0045 - domeU * 0.0092 - domeV * 0.0028;

        const nx = side * (1 - domeU) * 0.65;
        const ny = (v - 0.5) * 0.14;
        const nz = -1.0;
        return [xPalm - hingeX, yPalm - hingeY, zPalm - hingeZ, nx, ny, nz];
      },
    });
    const petalMesh = new THREE.Mesh(petalGeo, mats.ceramic);
    reg.add(petalMesh, {isShell: true, glassKind: 'ceramic'});
    petalPivot.add(petalMesh);

    // 3 Dark recessed aerodynamic cooling louver vents on dorsal petal
    for (let k = 0; k < 3; k++) {
      const vent = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.0105, 0.0022, 0.0014), mats.charcoal));
      vent.position.set(-side * (0.013 + k * 0.0032), -0.018 + k * 0.0068, -0.0082 - k * 0.0005);
      vent.rotation.z = side * 0.24;
      vent.rotation.y = side * 0.20;
      petalPivot.add(vent);
    }

    // Signal-orange micro-stripe near the knuckle brow of each dorsal petal
    const stripe = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0020, 0.0015), mats.orangeAccent));
    stripe.position.set(-side * 0.016, 0.029, -0.0096);
    stripe.rotation.z = -side * 0.08;
    stripe.rotation.y = side * 0.16;
    petalPivot.add(stripe);

    // 4 Perimeter tiny black micro-bolts seated on each ceramic petal
    const boltOffsets = [
      [-side * 0.008, 0.026, -0.0056],
      [-side * 0.028, 0.032, -0.0106],
      [-side * 0.006, -0.024, -0.0048],
      [-side * 0.022, -0.030, -0.0088],
    ];
    for (const bo of boltOffsets) {
      const mb = castRecv(new THREE.Mesh(microBoltGeo, mats.charcoal));
      mb.rotation.x = Math.PI / 2;
      mb.position.set(bo[0], bo[1], bo[2]);
      petalPivot.add(mb);
    }

    // Register hinged petal group: swings dramatically open like Pelagos OC-8 mantle on coreOpen!
    // Right-hand rule verified: side=-1 (left) swings +x_local toward -Z via +openRot.y; side=+1 via -openRot.y!
    reg.add(petalPivot, {
      openPos: [side * 0.010, 0.004, -0.010],
      openRot: [0.05, -side * 1.18, -side * 0.08],
      explodePos: [side * 0.042, 0.010, -0.052],
      explodeRot: [0.08, -side * 0.42, -side * 0.14],
    });
  }

  // Sculpted Palmar Ceramic Carapace (clean +Z clearance z >= 0.0145 so flexor tendons at z ~ 0.010 NEVER clip!)
  // 2a. Central Hinged Palmar Cover Plate (hinged at wrist heel, swings outward +Z on coreOpen!)
  const palmarCoverPivot = new THREE.Group();
  palmarCoverPivot.position.set(0, 0.018, 0.0148);
  palm.add(palmarCoverPivot);

  const palmarCoverGeo = makeThickPatchGeo({
    uSegs: 10,
    vSegs: 10,
    thick: 0.0026,
    evalPt: (u, v) => {
      const s = u * 2 - 1; // -1..+1
      const yLocal = v * 0.050;
      const halfW = 0.020 + Math.sin(v * Math.PI) * 0.007;
      const x = s * halfW;
      const dome = Math.cos(s * Math.PI * 0.46) * 0.0038 + Math.sin(v * Math.PI) * 0.0022;
      const z = 0.0008 + dome;
      return [x, yLocal, z, s * 0.28, (v - 0.5) * 0.10, 1.0];
    },
  });
  const palmarCoverMesh = new THREE.Mesh(palmarCoverGeo, mats.ceramic);
  reg.add(palmarCoverMesh, {isShell: true, glassKind: 'ceramic'});
  palmarCoverPivot.add(palmarCoverMesh);

  // Dark tactile elastomer grip chevron inserts on palmar cover
  for (let k = 0; k < 3; k++) {
    const gripBar = new THREE.Mesh(extrudeZ(facetedPlate(0.026 - k * 0.002, 0.0056, 0.0018), 0.0016, 0.0005), mats.grip);
    gripBar.position.set(0, 0.012 + k * 0.013, 0.0068 + (k === 1 ? 0.0006 : 0));
    reg.add(gripBar, {isShell: true, glassKind: 'dark'});
    palmarCoverPivot.add(gripBar);
  }
  for (const sx of [-1, 1]) {
    const pb = castRecv(new THREE.Mesh(microBoltGeo, mats.charcoal));
    pb.rotation.x = Math.PI / 2;
    pb.position.set(sx * 0.018, 0.040, 0.0048);
    palmarCoverPivot.add(pb);
  }
  reg.add(palmarCoverPivot, {
    openPos: [0, -0.004, 0.014],
    openRot: [1.05, 0, 0],
    explodePos: [0, -0.006, 0.048],
    explodeRot: [0.32, 0, 0],
  });

  // 2b. Upper Palmar Metacarpal Ceramic Brow + Dark Tactile Grip Pad (bridges cleanly over tendons at z = 0.016)
  const upperPalmarGrp = new THREE.Group();
  upperPalmarGrp.position.set(0, 0.078, 0.0156);
  palm.add(upperPalmarGrp);

  const upperPalmarGeo = makeThickPatchGeo({
    uSegs: 12,
    vSegs: 6,
    thick: 0.0026,
    evalPt: (u, v) => {
      const s = u * 2 - 1;
      const t = v * 2 - 1;
      const x = s * 0.036;
      const y = t * 0.0085 - s * s * 0.0022;
      const z = 0.0024 * Math.cos(s * Math.PI * 0.45) + 0.0012 * Math.cos(t * Math.PI * 0.48);
      return [x, y, z, s * 0.35, t * 0.15, 1.0];
    },
  });
  const upperPalmarMesh = new THREE.Mesh(upperPalmarGeo, mats.ceramic);
  reg.add(upperPalmarMesh, {isShell: true, glassKind: 'ceramic'});
  upperPalmarGrp.add(upperPalmarMesh);

  const upperGripPad = new THREE.Mesh(extrudeZ(facetedPlate(0.056, 0.0095, 0.0028), 0.0022, 0.0007), mats.grip);
  upperGripPad.position.set(0, 0, 0.0026);
  reg.add(upperGripPad, {isShell: true, glassKind: 'dark'});
  upperPalmarGrp.add(upperGripPad);

  reg.add(upperPalmarGrp, {
    openPos: [0, 0.012, 0.018],
    openRot: [-0.45, 0, 0],
    explodePos: [0, 0.018, 0.054],
    explodeRot: [-0.22, 0, 0],
  });

  // 2c. Ulnar (Pinky-Side) Curved Ceramic Side Flank & Hypothenar Pad
  const ulnarGrp = new THREE.Group();
  ulnarGrp.position.set(0.036, 0.044, 0.008);
  palm.add(ulnarGrp);
  const ulnarGeo = makeCurvedShellGeo({
    r0: 0.0115,
    r1: 0.0125,
    len: 0.054,
    thick: 0.0026,
    arcStart: Math.PI * 0.28,
    arcSpan: Math.PI * 0.58,
    radSegs: 10,
    lenSegs: 6,
    bulge: 0.08,
  });
  const ulnarShell = new THREE.Mesh(ulnarGeo, mats.ceramicWarm);
  reg.add(ulnarShell, {isShell: true, glassKind: 'ceramic'});
  ulnarGrp.add(ulnarShell);

  const ulnarGrip = new THREE.Mesh(extrudeZ(facetedPlate(0.010, 0.032, 0.0026), 0.0024, 0.0006), mats.grip);
  ulnarGrip.position.set(0.002, -0.002, 0.0108);
  ulnarGrip.rotation.y = 0.55;
  reg.add(ulnarGrip, {isShell: true, glassKind: 'dark'});
  ulnarGrp.add(ulnarGrip);

  reg.add(ulnarGrp, {
    openPos: [0.014, 0, 0.012],
    openRot: [0, 0.68, -0.08],
    explodePos: [0.044, 0.002, 0.034],
    explodeRot: [0, 0.35, -0.14],
  });

  // 2d. Curved Ceramic Wrist-Palm Collar Cuffs (Left & Right)
  for (const side of [-1, 1]) {
    const cuffGrp = new THREE.Group();
    cuffGrp.position.set(side * 0.022, 0.012, 0);
    palm.add(cuffGrp);
    const cuffGeo = makeCurvedShellGeo({
      r0: 0.0145,
      r1: 0.0165,
      len: 0.016,
      thick: 0.0026,
      arcStart: side > 0 ? Math.PI * 0.14 : -Math.PI * 0.86,
      arcSpan: Math.PI * 0.72,
      radSegs: 10,
      lenSegs: 4,
      bulge: 0.06,
      zScale: 0.88,
    });
    const cuffMesh = new THREE.Mesh(cuffGeo, mats.ceramicWarm);
    reg.add(cuffMesh, {isShell: true, glassKind: 'ceramic'});
    cuffGrp.add(cuffMesh);

    const cuffDash = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0058, 0.0022), mats.orangeAccent));
    cuffDash.position.set(side * 0.0176, 0, -0.001);
    cuffGrp.add(cuffDash);

    reg.add(cuffGrp, {
      openPos: [side * 0.012, -0.004, 0],
      openRot: [0, 0, -side * 0.22],
      explodePos: [side * 0.036, -0.012, 0],
      explodeRot: [0, 0, -side * 0.28],
    });
  }

  // 4 Carpal Brass Routing Pulleys at lower palm entry (aligned cleanly at z = 0.0072, guide at z = 0.0104)
  const carpalPulleys = [];
  const carpalGuides = [];
  for (let i = 0; i < 4; i++) {
    const f = FINGERS[i];
    const p = makePulley(0.0050, 0.0038);
    p.position.set(f.anchor[0] * 0.76, 0.026, 0.0072);
    palm.add(p);
    carpalPulleys.push(p);

    const guide = new THREE.Object3D();
    guide.position.set(f.anchor[0] * 0.76, 0.026, 0.0104);
    palm.add(guide);
    carpalGuides.push(guide);
  }

  // ============================================================
  // 3. FOUR ARTICULATED FINGERS (ORANGE HARMONIC SERVOS + CURVED CERAMIC SLEEVES)
  // ============================================================
  const addPt = (parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };

  // Helper: twin arched dorsal black braided flex-hoses hugging a knuckle servo
  const addDorsalFlexHoses = (parent, r, yOffset = 0) => {
    for (const sx of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new V3(sx * r * 0.56, yOffset - r * 1.05, -r * 0.72),
        new V3(sx * r * 0.64, yOffset - r * 0.25, -r * 1.24),
        new V3(sx * r * 0.60, yOffset + r * 0.42, -r * 1.20),
        new V3(sx * r * 0.46, yOffset + r * 0.96, -r * 0.78),
      ]);
      const hose = castRecv(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, r * 0.135, 6, false), mats.cableBlack));
      parent.add(hose);

      // Tiny brass crimp ferrule at dorsal arch entry
      const crimp = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.19, r * 0.19, r * 0.34, 8), mats.gold));
      crimp.position.set(sx * r * 0.56, yOffset - r * 0.96, -r * 0.76);
      parent.add(crimp);
    }
  };

  // Helper: sculpted curved ceramic-white phalanx sleeve + internal titanium rails + grip pad / fingertip dome
  const buildPhalanx = (parent, L, r0, r1, isTip, segIdx, tactileMat, radialDir = 0) => {
    // Twin internal titanium skeleton bone rails + charcoal cross-bridge
    const rMid = (r0 + r1) * 0.5;
    for (const sx of [-1, 1]) {
      const rail = castRecv(new THREE.Mesh(new THREE.BoxGeometry(rMid * 0.32, L * 0.86, rMid * 0.66), mats.titanium));
      rail.position.set(sx * rMid * 0.44, L * 0.50, 0);
      parent.add(rail);
    }
    const bridge = castRecv(new THREE.Mesh(new THREE.BoxGeometry(rMid * 1.10, L * 0.16, rMid * 0.58), mats.charcoal));
    bridge.position.set(0, L * 0.50, -rMid * 0.08);
    parent.add(bridge);

    if (!isTip) {
      // Sculpted Curved Ceramic-White Phalanx Sleeve (NOT boxy!)
      const sleeveGrp = new THREE.Group();
      sleeveGrp.position.set(0, L * 0.50, 0);
      parent.add(sleeveGrp);

      const sleeveGeo = makeCurvedShellGeo({
        r0: r0 * 0.86,
        r1: r1 * 0.86,
        len: L * 0.68,
        thick: rMid * 0.24,
        arcStart: -Math.PI * 0.62,
        arcSpan: Math.PI * 1.24,
        radSegs: 14,
        lenSegs: 6,
        bulge: 0.08,
        zScale: 0.96,
      });
      const sleeveMesh = new THREE.Mesh(sleeveGeo, mats.ceramic);
      reg.add(sleeveMesh, {isShell: true, glassKind: 'ceramic'});
      sleeveGrp.add(sleeveMesh);

      // Dark recessed seam band wrapping across the dorsal sleeve
      const seamGeo = makeCurvedShellGeo({
        r0: rMid * 0.98,
        r1: rMid * 0.98,
        len: L * 0.075,
        thick: rMid * 0.14,
        arcStart: -Math.PI * 0.56,
        arcSpan: Math.PI * 1.12,
        radSegs: 12,
        lenSegs: 2,
        bulge: 0.0,
        zScale: 0.96,
      });
      const seamMesh = castRecv(new THREE.Mesh(seamGeo, mats.charcoal));
      seamMesh.position.y = -L * 0.12;
      sleeveGrp.add(seamMesh);

      // Subtle signal-orange dorsal alignment dash
      const dash = castRecv(new THREE.Mesh(new THREE.BoxGeometry(rMid * 0.24, L * 0.15, rMid * 0.16), mats.orangeAccent));
      dash.position.set(0, L * 0.10, -rMid * 1.08);
      sleeveGrp.add(dash);

      // Tiny black micro-bolts on lateral flanks
      for (const sx of [-1, 1]) {
        const bolt = castRecv(new THREE.Mesh(microBoltGeo, mats.charcoal));
        bolt.rotation.z = Math.PI / 2;
        bolt.position.set(sx * rMid * 1.06, -L * 0.18, -rMid * 0.10);
        sleeveGrp.add(bolt);
      }

      reg.add(sleeveGrp, {
        explodePos: [radialDir * 0.004, 0, -0.022 - segIdx * 0.005],
      });

      // Sculpted dark palmar elastomer grip pad (sits cleanly behind flexor tendon path!)
      const padGeo = makeCurvedShellGeo({
        r0: r0 * 0.72,
        r1: r1 * 0.72,
        len: L * 0.54,
        thick: rMid * 0.20,
        arcStart: Math.PI * 0.72,
        arcSpan: Math.PI * 0.56,
        radSegs: 10,
        lenSegs: 4,
        bulge: 0.05,
        zScale: 0.92,
      });
      const pad = new THREE.Mesh(padGeo, mats.grip);
      pad.position.set(0, L * 0.50, 0);
      reg.add(pad, {explodePos: [0, 0, 0.015], isShell: true, glassKind: 'dark'});
      parent.add(pad);
    } else {
      // Distal Fingertip: Rounded ceramic-white fingertip dome + recessed glowing capacitive tactile pad!
      const tipGrp = new THREE.Group();
      tipGrp.position.set(0, L * 0.66, -r0 * 0.08);
      parent.add(tipGrp);

      // Curved ceramic proximal collar + rounded tip dome
      const tipShell = new THREE.Mesh(new THREE.SphereGeometry(r0 * 1.04, 20, 14), mats.ceramic);
      tipShell.scale.set(0.94, 1.38, 0.90);
      reg.add(tipShell, {isShell: true, glassKind: 'ceramic'});
      tipGrp.add(tipShell);

      // Dark dorsal nail seam accent + tiny orange micro-dot
      const nailSeam = castRecv(new THREE.Mesh(new THREE.BoxGeometry(r0 * 0.96, L * 0.08, r0 * 0.18), mats.charcoal));
      nailSeam.position.set(0, -L * 0.10, -r0 * 0.88);
      tipGrp.add(nailSeam);
      const tipDot = castRecv(new THREE.Mesh(new THREE.BoxGeometry(r0 * 0.26, L * 0.12, r0 * 0.14), mats.orangeAccent));
      tipDot.position.set(0, L * 0.06, -r0 * 0.92);
      tipGrp.add(tipDot);

      reg.add(tipGrp, {explodePos: [radialDir * 0.004, 0.014, -0.014]});

      // Recessed glowing capacitive tactile sensor pad + machined gold sensing rim
      const pad = castRecv(new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.90, 18, 12), tactileMat));
      pad.scale.set(0.86, 1.24, 0.58);
      pad.position.set(0, L * 0.68, r0 * 0.48);
      parent.add(pad);

      const senseRim = castRecv(new THREE.Mesh(new THREE.TorusGeometry(r0 * 0.66, r0 * 0.08, 8, 20), mats.gold));
      senseRim.scale.set(0.86, 1.22, 1.0);
      senseRim.position.set(0, L * 0.68, r0 * 0.68);
      parent.add(senseRim);
    }
  };

  const fingerRigs = [];
  for (let i = 0; i < 4; i++) {
    const f = FINGERS[i];
    const radialDir = i - 1.5;

    const splayNode = new THREE.Group();
    splayNode.position.set(f.anchor[0], f.anchor[1], f.anchor[2]);
    palm.add(splayNode);

    // CNC titanium clevis knuckle yoke on palm rim
    for (const sx of [-1, 1]) {
      const ear = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.011, f.rad[0] * 1.40), mats.titanium));
      ear.position.set(sx * f.rad[0] * 0.90, -0.0025, 0);
      splayNode.add(ear);
    }

    // MCP Joint: Iconic Telson SC-8 Signal-Orange Rotary Harmonic Servo Drum + exposed gold spur gear!
    const mcpServo = buildServoDrum({
      radius: f.rad[0] * 1.02,
      width: f.rad[0] * 1.80,
      mats,
      gearGeo: mcpGearGeo,
    });
    splayNode.add(mcpServo);
    addDorsalFlexHoses(splayNode, f.rad[0], 0);

    const mcpNode = new THREE.Group();
    splayNode.add(mcpNode);
    const mcpPulley = makePulley(f.pulley[0] * 0.84, 0.0032);
    mcpNode.add(mcpPulley);

    buildPhalanx(mcpNode, f.len[0], f.rad[0], f.rad[1] * 1.04, false, 0, mats.tactile[i], radialDir);

    // PIP Joint: Signal-Orange Harmonic Servo Drum + exposed gold spur gear!
    const pipServo = buildServoDrum({
      radius: f.rad[1] * 1.02,
      width: f.rad[1] * 1.80,
      mats,
      gearGeo: pipGearGeo,
    });
    pipServo.position.y = f.len[0];
    mcpNode.add(pipServo);
    addDorsalFlexHoses(mcpNode, f.rad[1], f.len[0]);

    const pipNode = new THREE.Group();
    pipNode.position.y = f.len[0];
    mcpNode.add(pipNode);
    const pipPulley = makePulley(f.pulley[1] * 0.84, 0.0028);
    pipNode.add(pipPulley);

    buildPhalanx(pipNode, f.len[1], f.rad[1], f.rad[2] * 1.04, false, 1, mats.tactile[i], radialDir);

    // DIP Joint: Signal-Orange Harmonic Servo Drum
    const dipServo = buildServoDrum({
      radius: f.rad[2] * 0.98,
      width: f.rad[2] * 1.76,
      mats,
    });
    dipServo.position.y = f.len[1];
    pipNode.add(dipServo);

    const dipNode = new THREE.Group();
    dipNode.position.y = f.len[1];
    pipNode.add(dipNode);
    const dipPulley = makePulley(f.pulley[2] * 0.82, 0.0024);
    dipNode.add(dipPulley);

    buildPhalanx(dipNode, f.len[2], f.rad[2], f.rad[2] * 0.82, true, 2, mats.tactile[i], radialDir);

    // Dynamic vermilion flexor cable waypoints (clean palmar channel clearance!)
    const flexPts = [
      actParts[i].tendonAnchor,
      wristGuides[i],
      carpalGuides[i],
      addPt(splayNode, 0, 0.001, f.pulley[0] + 0.0012),
      addPt(mcpNode, 0, f.len[0] * 0.50, f.rad[0] * 0.94),
      addPt(pipNode, 0, 0.001, f.pulley[1] + 0.0012),
      addPt(pipNode, 0, f.len[1] * 0.50, f.rad[1] * 0.94),
      addPt(dipNode, 0, 0.001, f.pulley[2] + 0.0010),
      addPt(dipNode, 0, f.len[2] * 0.45, f.rad[2] * 0.62),
    ];

    // Dynamic dorsal braided extensor conduit bridging across the finger knuckles
    const extPts = [
      addPt(palm, f.anchor[0] * 0.88, 0.072, -0.0085),
      addPt(splayNode, 0, 0.002, -f.rad[0] * 1.12),
      addPt(pipNode, 0, 0.002, -f.rad[1] * 1.12),
      addPt(dipNode, 0, 0.002, -f.rad[2] * 1.06),
      addPt(dipNode, 0, f.len[2] * 0.42, -f.rad[2] * 0.78),
    ];

    const tipNode = addPt(dipNode, 0, f.len[2] * 0.72, f.rad[2] * 0.56);

    fingerRigs.push({
      splayNode,
      mcpNode,
      pipNode,
      dipNode,
      mcpServo,
      pipServo,
      mcpPulley,
      pipPulley,
      dipPulley,
      flexPts,
      extPts,
      tipNode,
    });
  }

  // ============================================================
  // 4. 4-DOF OPPOSABLE THUMB (EXPOSED 90° BEVEL GEARS + ORANGE SERVOS)
  // ============================================================
  const thumbBase = new THREE.Group();
  thumbBase.position.set(THUMB.anchor[0], THUMB.anchor[1], THUMB.anchor[2]);
  palm.add(thumbBase);

  // Exposed 90° Interlocking 16T Conical Gold/Copper Bevel Gears at Thumb CMC!
  const bevelDrive = buildBevelGear({radius: 0.0115, height: 0.0055, teeth: 16}, mats.gold, mats.chrome);
  bevelDrive.position.set(0.008, -0.002, -0.004);
  bevelDrive.rotation.z = Math.PI / 2;
  thumbBase.add(bevelDrive);

  const bevelDriven = buildBevelGear({radius: 0.0115, height: 0.0055, teeth: 16}, mats.copper, mats.chrome);
  bevelDriven.position.set(-0.002, 0.007, -0.004);
  bevelDriven.rotation.x = Math.PI;
  thumbBase.add(bevelDriven);

  // Iconic Orange-Ring CMC Rotary Harmonic Servo Drum flanking the bevel differential
  const cmcServo = buildServoDrum({radius: 0.0108, width: 0.0165, mats});
  cmcServo.position.set(-0.004, -0.002, -0.001);
  cmcServo.rotation.y = 0.52;
  thumbBase.add(cmcServo);

  // Machined charcoal/titanium open clevis collar framing the CMC bevel stage
  const cmcFrame = castRecv(new THREE.Mesh(new THREE.TorusGeometry(0.0142, 0.0020, 10, 24), mats.gunmetal));
  cmcFrame.rotation.y = Math.PI / 3;
  thumbBase.add(cmcFrame);

  // Sculpted Ceramic-White Thenar Armor Petal (hinges open on coreOpen, explodes radially on explode!)
  const thenarPivot = new THREE.Group();
  thenarPivot.position.set(-0.011, 0.002, 0.001);
  thumbBase.add(thenarPivot);

  const thenarGeo = makeThickPatchGeo({
    uSegs: 10,
    vSegs: 10,
    thick: 0.0028,
    evalPt: (u, v) => {
      const s = u; // 0 at outer radial hinge -> 1 inward across thenar eminence
      const t = v * 2 - 1; // -1..+1 vertically
      const x = s * 0.025;
      const y = t * 0.017 + s * 0.004;
      const dome = Math.sin(s * Math.PI) * 0.0072 + Math.cos(t * Math.PI * 0.45) * 0.0035;
      const z = 0.0025 + dome - s * 0.004;
      return [x, y, z, -(1 - s) * 0.65, t * 0.16, 0.85];
    },
  });
  const thenarMesh = new THREE.Mesh(thenarGeo, mats.ceramic);
  reg.add(thenarMesh, {isShell: true, glassKind: 'ceramic'});
  thenarPivot.add(thenarMesh);

  const thenarGrip = new THREE.Mesh(extrudeZ(facetedPlate(0.012, 0.018, 0.0032), 0.0020, 0.0006), mats.grip);
  thenarGrip.position.set(0.012, 0.001, 0.0108);
  thenarGrip.rotation.y = -0.32;
  reg.add(thenarGrip, {isShell: true, glassKind: 'dark'});
  thenarPivot.add(thenarGrip);

  const thenarDash = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.0018, 0.0014), mats.orangeAccent));
  thenarDash.position.set(0.008, 0.013, 0.0095);
  thenarDash.rotation.y = -0.36;
  thenarPivot.add(thenarDash);

  for (const sy of [-1, 1]) {
    const tb = castRecv(new THREE.Mesh(microBoltGeo, mats.charcoal));
    tb.rotation.x = Math.PI / 2;
    tb.position.set(0.005, sy * 0.011, 0.0086);
    thenarPivot.add(tb);
  }

  reg.add(thenarPivot, {
    openPos: [-0.015, -0.003, 0.012],
    openRot: [0.08, -0.95, 0.20],
    explodePos: [-0.044, -0.006, 0.036],
    explodeRot: [0.08, -0.38, 0.16],
  });

  // Strict 4-DOF Thumb Kinematic Chain matching kin.js:
  //   thumbYawNode (rotY) -> thumbPitchNode (rotX) -> thumbRollNode (rotZ) -> thumbMcpNode (rotX) -> thumbIpNode (rotX)
  const thumbYawNode = new THREE.Group();
  thumbBase.add(thumbYawNode);
  const thumbPitchNode = new THREE.Group();
  thumbYawNode.add(thumbPitchNode);
  const thumbRollNode = new THREE.Group();
  thumbPitchNode.add(thumbRollNode);

  // Thumb Metacarpal (THUMB.len[0] = 0.044)
  buildPhalanx(thumbRollNode, THUMB.len[0], THUMB.rad[0], THUMB.rad[1] * 1.05, false, 0, mats.tactile[4], -1.8);

  // Thumb MCP Joint (y = THUMB.len[0]): Orange Harmonic Servo Drum + exposed gold gear
  const tMcpServo = buildServoDrum({
    radius: THUMB.rad[0] * 0.96,
    width: THUMB.rad[0] * 1.82,
    mats,
    gearGeo: thumbMcpGearGeo,
  });
  tMcpServo.position.y = THUMB.len[0];
  thumbRollNode.add(tMcpServo);
  addDorsalFlexHoses(thumbRollNode, THUMB.rad[0] * 0.94, THUMB.len[0]);

  const thumbMcpNode = new THREE.Group();
  thumbMcpNode.position.y = THUMB.len[0];
  thumbRollNode.add(thumbMcpNode);
  const tMcpPulley = makePulley(THUMB.pulley[0] * 0.85, 0.0036);
  thumbMcpNode.add(tMcpPulley);

  // Thumb Proximal Phalanx (THUMB.len[1] = 0.034)
  buildPhalanx(thumbMcpNode, THUMB.len[1], THUMB.rad[1], THUMB.rad[2] * 1.05, false, 1, mats.tactile[4], -1.8);

  // Thumb IP Joint (y = THUMB.len[1]): Orange Harmonic Servo Drum + exposed gold gear
  const tIpServo = buildServoDrum({
    radius: THUMB.rad[1] * 0.96,
    width: THUMB.rad[1] * 1.78,
    mats,
    gearGeo: thumbIpGearGeo,
  });
  tIpServo.position.y = THUMB.len[1];
  thumbMcpNode.add(tIpServo);
  addDorsalFlexHoses(thumbMcpNode, THUMB.rad[1] * 0.92, THUMB.len[1]);

  const thumbIpNode = new THREE.Group();
  thumbIpNode.position.y = THUMB.len[1];
  thumbMcpNode.add(thumbIpNode);
  const tIpPulley = makePulley(THUMB.pulley[1] * 0.84, 0.0030);
  thumbIpNode.add(tIpPulley);

  // Thumb Distal Phalanx + Glowing Tactile Pad (aligned cleanly for PRECISION PINCH with index pad!)
  // Internal titanium bone + rounded ceramic tip dome + glowing tactile pad at exact calibrated pinch coords
  const tDistBone = castRecv(new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0058, THUMB.len[2] * 0.74, 14), mats.titanium));
  tDistBone.position.y = THUMB.len[2] * 0.42;
  thumbIpNode.add(tDistBone);

  const tTipGrp = new THREE.Group();
  tTipGrp.position.set(0, THUMB.len[2] * 0.70, -0.0010);
  thumbIpNode.add(tTipGrp);
  const tDistShell = new THREE.Mesh(new THREE.SphereGeometry(0.0086, 20, 14), mats.ceramic);
  tDistShell.scale.set(0.95, 1.28, 0.88);
  reg.add(tDistShell, {isShell: true, glassKind: 'ceramic'});
  tTipGrp.add(tDistShell);

  const tNailSeam = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.0076, 0.0018, 0.0015), mats.charcoal));
  tNailSeam.position.set(0, -0.0022, -0.0072);
  tTipGrp.add(tNailSeam);
  const tTipDot = castRecv(new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0028, 0.0014), mats.orangeAccent));
  tTipDot.position.set(0, 0.0018, -0.0074);
  tTipGrp.add(tTipDot);
  reg.add(tTipGrp, {explodePos: [-0.010, 0.014, -0.014]});

  const tDistPad = castRecv(new THREE.Mesh(new THREE.SphereGeometry(0.0078, 18, 12), mats.tactile[4]));
  tDistPad.scale.set(0.90, 1.24, 0.62);
  tDistPad.position.set(0, THUMB.len[2] * 0.66, 0.0044);
  thumbIpNode.add(tDistPad);

  const tSenseRim = castRecv(new THREE.Mesh(new THREE.TorusGeometry(0.0056, 0.00065, 8, 20), mats.gold));
  tSenseRim.scale.set(0.90, 1.22, 1.0);
  tSenseRim.position.set(0, THUMB.len[2] * 0.66, 0.0068);
  thumbIpNode.add(tSenseRim);

  // Thumb flexor & opposition tendon waypoints (actParts[4] & actParts[5])
  const thumbFlexPts = [
    actParts[4].tendonAnchor,
    wristGuides[4],
    addPt(thumbBase, 0.003, 0.002, 0.0072),
    addPt(thumbRollNode, 0, THUMB.len[0] * 0.50, 0.0094),
    addPt(thumbMcpNode, 0, 0.001, THUMB.pulley[0] + 0.0014),
    addPt(thumbIpNode, 0, 0.001, THUMB.pulley[1] + 0.0012),
    addPt(thumbIpNode, 0, THUMB.len[2] * 0.50, 0.0056),
  ];
  const thumbOppPts = [
    actParts[5].tendonAnchor,
    wristGuides[5],
    addPt(palm, -0.018, 0.022, -0.0042),
    addPt(thumbBase, 0.008, 0.002, -0.0052),
  ];

  // ============================================================
  // 5. DYNAMIC ZERO-GC TENDON & DORSAL FLEX-CONDUIT CABLES
  // ============================================================
  const tendonGroup = new THREE.Group();
  root.add(tendonGroup);

  const makeCable = (pts, mat, radius) => {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const m = new THREE.Mesh(unitCyl, mat);
      tendonGroup.add(m);
      segs.push(m);
    }
    return {pts, segs, radius};
  };

  const flexCables = [
    ...fingerRigs.map((r, i) => makeCable(r.flexPts, mats.tendons[i], 0.00118)),
    makeCable(thumbFlexPts, mats.tendons[4], 0.00122),
    makeCable(thumbOppPts, mats.tendons[5], 0.00112),
  ];
  const extCables = fingerRigs.map((r) => makeCable(r.extPts, mats.cableBlack, 0.00086));

  // Pre-allocated zero-GC scratch math objects
  const _pA = new V3();
  const _pB = new V3();
  const _fallbackInvRoot = new THREE.Matrix4();

  const updateCable = (cable, radiusScale, inv) => {
    const r = cable.radius * radiusScale;
    const segs = cable.segs;
    const pts = cable.pts;
    for (let i = 0; i < segs.length; i++) {
      pts[i].getWorldPosition(_pA).applyMatrix4(inv);
      pts[i + 1].getWorldPosition(_pB).applyMatrix4(inv);
      alignStrut(segs[i], _pA, _pB, r);
    }
  };

  // ============================================================
  // 6. 3D CALLOUT ANCHORS
  // ============================================================
  const anchorTendons = new THREE.Object3D();
  anchorTendons.position.set(0.014, 0.054, 0.010);
  palm.add(anchorTendons);

  const anchorThumb = new THREE.Object3D();
  anchorThumb.position.set(-0.006, 0.004, 0.008);
  thumbBase.add(anchorThumb);

  const anchorKnuckle = new THREE.Object3D();
  anchorKnuckle.position.set(-0.008, 0.002, 0.004);
  fingerRigs[0].pipNode.add(anchorKnuckle);

  const anchorTactile = new THREE.Object3D();
  anchorTactile.position.set(0, 0, 0);
  fingerRigs[0].tipNode.add(anchorTactile);

  // ============================================================
  // 7. ZERO-GC PER-FRAME UPDATE
  // ============================================================
  const updatePalmAndFingers = (m, focusTendons = 0, invRoot = null) => {
    // 1. Central 5-Gear Palm Horological Coaxial Transmission (exact opposite meshing ratios!)
    palmGearCenter.rotation.z = m.palmSunRad;
    for (let i = 0; i < palmSatGears.length; i++) {
      const sat = palmSatGears[i];
      sat.g.rotation.z = m.palmSunRad * sat.ratio + sat.phase;
    }

    // 2. Four Articulated Fingers: splay, MCP/PIP/DIP flexion, exposed knuckle gears & pulleys
    for (let i = 0; i < 4; i++) {
      const f = m.fingers[i];
      const r = fingerRigs[i];
      r.splayNode.rotation.z = -f.splay;
      r.mcpNode.rotation.x = f.mcp;
      r.pipNode.rotation.x = f.pip;
      r.dipNode.rotation.x = f.dip;
      carpalPulleys[i].rotation.x = (f.excursionMm * 0.001) / 0.0050;
      r.mcpPulley.rotation.x = f.mcp;
      r.pipPulley.rotation.x = f.pip;
      r.dipPulley.rotation.x = f.dip;
      if (r.mcpServo.userData.gear) r.mcpServo.userData.gear.rotation.x = f.mcp * 1.4;
      if (r.pipServo.userData.gear) r.pipServo.userData.gear.rotation.x = f.pip * 1.4;
      mats.tactile[i].emissiveIntensity = 0.06 + Math.min(1, f.tactileN / 14) * 0.90 + focusTendons * 0.20;
    }

    // 3. 4-DOF Opposable Thumb + 90° Interlocking Conical Bevel Gears
    bevelDrive.rotation.x = m.thumb.bevelRad;
    bevelDriven.rotation.y = -m.thumb.bevelRad;
    thumbYawNode.rotation.y = m.thumb.yaw;
    thumbPitchNode.rotation.x = m.thumb.pitch;
    thumbRollNode.rotation.z = m.thumb.roll;
    thumbMcpNode.rotation.x = m.thumb.mcp;
    thumbIpNode.rotation.x = m.thumb.ip;
    tMcpPulley.rotation.x = m.thumb.mcp;
    tIpPulley.rotation.x = m.thumb.ip;
    if (tMcpServo.userData.gear) tMcpServo.userData.gear.rotation.x = m.thumb.mcp * 1.4;
    if (tIpServo.userData.gear) tIpServo.userData.gear.rotation.x = m.thumb.ip * 1.4;
    mats.tactile[4].emissiveIntensity = 0.06 + Math.min(1, m.thumb.tactileN / 15) * 0.90 + focusTendons * 0.20;

    // 4. Sync world transforms and align dynamic flexor & dorsal braided conduits (zero-GC)
    root.updateMatrixWorld(true);
    const inv = invRoot
      ? invRoot.copy(root.matrixWorld).invert()
      : _fallbackInvRoot.copy(root.matrixWorld).invert();
    const rScale = 1 + focusTendons * 0.42;
    for (let i = 0; i < flexCables.length; i++) updateCable(flexCables[i], rScale, inv);
    for (let i = 0; i < extCables.length; i++) updateCable(extCables[i], 1, inv);
  };

  return {
    anchorTendons,
    anchorThumb,
    anchorKnuckle,
    anchorTactile,
    updatePalmAndFingers,
  };
}
