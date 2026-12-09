// Manus HX-9 Bionic Hand — Hyper-Detailed Forearm & 2-DOF Wrist Harmonic Mecha Assembly.
// Aesthetic: Mellis HB-7 / Telson SC-8 / Pelagos OC-8 — sculpted matte ceramic-white curved shells,
// dense charcoal-black wiring loom & internal chassis, signal-orange harmonic servo drums & BLDC
// actuator cartridges, and real toothed gold/gunmetal planetary & drive gears.
import * as THREE from 'three';
import {
  alignStrut,
  buildSpurGear,
  extrudeZ,
  facetedPlate,
  makeHelixScrewGeo,
  makeRingGearGeo,
  makeSpurGearGeo,
} from './gears.js';
import {buildServoDrum} from './materials.js';
import {SPEC} from './kin.js';

const V3 = THREE.Vector3;

/**
 * Evaluates a point & outward unit normal on the anatomical tapered forearm shell surface.
 */
function evalForearmSurface(u, v, {yBot, yTop, rBot, rTop, zScale, thetaStart, thetaLen, radialOffset = 0}) {
  // Subtle corner inset near top/bottom edges for an aerospace chamfered ceramic petal silhouette
  const topCorner = Math.max(0, (v - 0.86) / 0.14);
  const botCorner = Math.max(0, (0.12 - v) / 0.12);
  const inset = (topCorner * topCorner * 0.055 + botCorner * botCorner * 0.045) * thetaLen;
  const theta = thetaStart + inset + u * (thetaLen - inset * 2);

  // Anatomical forearm belly curve (fuller lower muscle belly, sleek taper into wrist)
  const belly = 0.0024 * Math.sin(v * Math.PI) * (1 - 0.30 * v);
  const r = rBot + (rTop - rBot) * v + belly + radialOffset;
  const y = yBot + (yTop - yBot) * v;

  const st = Math.sin(theta);
  const ct = Math.cos(theta);
  const x = r * st;
  const z = r * ct * zScale;

  // Approximate outward normal of the oval tapered profile
  const nx = st * zScale;
  const nz = ct;
  const ny = (rBot - rTop) / (yTop - yBot) * 0.5;
  const invLen = 1 / Math.hypot(nx, ny, nz);

  return {
    x,
    y,
    z,
    nx: nx * invLen,
    ny: ny * invLen,
    nz: nz * invLen,
    theta,
  };
}

/**
 * Generates a solid, closed, thick-walled sculpted ceramic curved petal BufferGeometry
 * with separate vertex normals per face (smooth curved walls + crisp machined rim edges),
 * shifted so local origin (0,0,0) sits at its lower hinge pivot (hingeX, hingeY, hingeZ).
 */
function makeCurvedPetalGeo(params, hinge) {
  const {thick = 0.0032, segU = 18, segV = 14} = params;
  const positions = [];
  const indices = [];

  const sampleGrid = (radOff) => {
    const grid = [];
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      const row = [];
      for (let i = 0; i <= segU; i++) {
        const u = i / segU;
        const p = evalForearmSurface(u, v, {...params, radialOffset: radOff});
        row.push([p.x - hinge.x, p.y - hinge.y, p.z - hinge.z]);
      }
      grid.push(row);
    }
    return grid;
  };

  const outGrid = sampleGrid(thick * 0.5);
  const inGrid = sampleGrid(-thick * 0.5);

  const pushVert = (p) => {
    const idx = positions.length / 3;
    positions.push(p[0], p[1], p[2]);
    return idx;
  };

  // 1. Outer smooth curved surface (outward winding: a, b, c / a, c, d)
  const outIdx = [];
  for (let j = 0; j <= segV; j++) {
    const row = [];
    for (let i = 0; i <= segU; i++) row.push(pushVert(outGrid[j][i]));
    outIdx.push(row);
  }
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = outIdx[j][i];
      const b = outIdx[j][i + 1];
      const c = outIdx[j + 1][i + 1];
      const d = outIdx[j + 1][i];
      indices.push(a, b, c, a, c, d);
    }
  }

  // 2. Inner smooth curved surface (inward winding: a, c, b / a, d, c)
  const inIdx = [];
  for (let j = 0; j <= segV; j++) {
    const row = [];
    for (let i = 0; i <= segU; i++) row.push(pushVert(inGrid[j][i]));
    inIdx.push(row);
  }
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = inIdx[j][i];
      const b = inIdx[j][i + 1];
      const c = inIdx[j + 1][i + 1];
      const d = inIdx[j + 1][i];
      indices.push(a, c, b, a, d, c);
    }
  }

  // Helper for sharp perimeter rim strips
  const addRimStrip = (ptsA, ptsB, flip = false) => {
    const n = ptsA.length;
    const idxA = [];
    const idxB = [];
    for (let k = 0; k < n; k++) {
      idxA.push(pushVert(ptsA[k]));
      idxB.push(pushVert(ptsB[k]));
    }
    for (let k = 0; k < n - 1; k++) {
      if (!flip) {
        indices.push(idxA[k], idxA[k + 1], idxB[k + 1], idxA[k], idxB[k + 1], idxB[k]);
      } else {
        indices.push(idxA[k], idxB[k + 1], idxA[k + 1], idxA[k], idxB[k], idxB[k + 1]);
      }
    }
  };

  // 3. Top cap (j = segV, +Y normal)
  addRimStrip(outGrid[segV], inGrid[segV], false);
  // 4. Bottom cap (j = 0, -Y normal)
  addRimStrip(outGrid[0], inGrid[0], true);

  // 5. Right edge cap (i = segU, +du normal) & 6. Left edge cap (i = 0, -du normal)
  const outRight = [];
  const inRight = [];
  const outLeft = [];
  const inLeft = [];
  for (let j = 0; j <= segV; j++) {
    outRight.push(outGrid[j][segU]);
    inRight.push(inGrid[j][segU]);
    outLeft.push(outGrid[j][0]);
    inLeft.push(inGrid[j][0]);
  }
  addRimStrip(outRight, inRight, true);
  addRimStrip(outLeft, inLeft, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildForearmAssembly({mats, reg, root}) {
  const cr = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // Shared micro-hardware geometries
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 12);
  const boltGeo = new THREE.CylinderGeometry(0.0019, 0.0019, 0.0028, 6);
  const microBoltGeo = new THREE.CylinderGeometry(0.0013, 0.0013, 0.0020, 6);
  const ballGeo = new THREE.SphereGeometry(0.0020, 10, 8);
  const helixGeo = makeHelixScrewGeo({radius: 0.0023, tube: 0.00052, length: 0.076, turns: 15, steps: 96});
  const actSpurGeo = makeSpurGearGeo({teeth: 12, mod: 0.0009, thickness: 0.0028, bore: 0.0018, holes: 0, bevel: 0.00018});
  const wristDrumGearGeo = makeSpurGearGeo({teeth: 14, mod: 0.0011, thickness: 0.0026, bore: 0.0038, holes: 0, bevel: 0.0002});

  // ============================================================
  // 1. FOREARM ROOT GROUP (Y = 0.000 .. SPEC.wristY = 0.194)
  // ============================================================
  const forearm = new THREE.Group();
  root.add(forearm);

  // ============================================================
  // 2. MULTI-TIER MACHINED PEDESTAL (Y = 0.000 .. 0.028)
  // ============================================================
  // Rubberized floor contact foot ring
  const floorFoot = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0645, 0.0655, 0.0024, 48), mats.grip));
  floorFoot.position.y = 0.0012;
  forearm.add(floorFoot);

  // Lower machined charcoal plinth
  const basePlate = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.064, 0.0085, 48), mats.charcoal));
  basePlate.position.y = 0.0062;
  forearm.add(basePlate);

  // Mid machined titanium flange ring
  const baseFlange = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0525, 0.0555, 0.0052, 48), mats.titanium));
  baseFlange.position.y = 0.0115;
  forearm.add(baseFlange);

  // 36T gunmetal outer azimuth ring gear
  const baseGearRing = new THREE.Mesh(
    makeSpurGearGeo({teeth: 36, mod: 0.0028, thickness: 0.0062, bore: 0.041, holes: 0, bevel: 0.0003}),
    mats.gunmetal,
  );
  baseGearRing.rotation.x = Math.PI / 2;
  baseGearRing.position.y = 0.0148;
  reg.add(baseGearRing, {explodePos: [0, -0.014, 0]});
  forearm.add(baseGearRing);

  // Recessed signal-orange anodized index collar
  const orangeCollarBand = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0442, 0.0452, 0.0036, 44), mats.orange));
  orangeCollarBand.position.y = 0.0188;
  forearm.add(orangeCollarBand);

  const orangeIndexRing = cr(new THREE.Mesh(new THREE.TorusGeometry(0.0448, 0.0013, 10, 48), mats.orangeAccent));
  orangeIndexRing.rotation.x = Math.PI / 2;
  orangeIndexRing.position.y = 0.0188;
  forearm.add(orangeIndexRing);

  // Upper stepped charcoal collar (reaches Y = 0.028)
  const baseUpperCollar = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0405, 0.0448, 0.0076, 40), mats.charcoal));
  baseUpperCollar.position.y = 0.0242;
  forearm.add(baseUpperCollar);

  // 12 perimeter micro-bolts around the pedestal flange (registered to explode radially outward!)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const bolt = new THREE.Mesh(boltGeo, i % 2 === 0 ? mats.gold : mats.chrome);
    bolt.position.set(ca * 0.0565, 0.0112, sa * 0.0565);
    reg.add(bolt, {explodePos: [ca * 0.048, 0.012, sa * 0.048]});
    forearm.add(bolt);
  }

  // 4 sculpted matte ceramic-white pedestal skirt blocks tying the chassis aesthetic to the base
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const lug = new THREE.Mesh(extrudeZ(facetedPlate(0.022, 0.0095, 0.0028), 0.0075, 0.0012), mats.ceramicWarm);
    lug.position.set(ca * 0.047, 0.0235, sa * 0.047);
    lug.rotation.y = -a + Math.PI / 2;
    reg.add(lug, {
      explodePos: [ca * 0.058, -0.006, sa * 0.058],
      openPos: [ca * 0.008, -0.002, sa * 0.008],
      isShell: true,
      glassKind: 'ceramic',
    });
    forearm.add(lug);
  }

  // ============================================================
  // 3. INTERNAL FOREARM SKELETON, 6 BLDC CARTRIDGES & WIRING LOOM
  // ============================================================
  // 3 chamfered titanium/charcoal structural bulkheads
  const lowerBulk = cr(new THREE.Mesh(extrudeZ(facetedPlate(0.058, 0.038, 0.009), 0.0072, 0.0012), mats.titanium));
  lowerBulk.rotation.x = Math.PI / 2;
  lowerBulk.position.y = 0.030;
  forearm.add(lowerBulk);

  const midBulk = cr(new THREE.Mesh(extrudeZ(facetedPlate(0.054, 0.035, 0.008), 0.0065, 0.0011), mats.charcoal));
  midBulk.rotation.x = Math.PI / 2;
  midBulk.position.y = 0.090;
  forearm.add(midBulk);

  const midBulkTrim = cr(new THREE.Mesh(extrudeZ(facetedPlate(0.056, 0.0365, 0.0085), 0.0022, 0.0005), mats.titanium));
  midBulkTrim.rotation.x = Math.PI / 2;
  midBulkTrim.position.y = 0.090;
  forearm.add(midBulkTrim);

  const upperBulk = cr(new THREE.Mesh(extrudeZ(facetedPlate(0.048, 0.032, 0.007), 0.0072, 0.0011), mats.titanium));
  upperBulk.rotation.x = Math.PI / 2;
  upperBulk.position.y = 0.166;
  forearm.add(upperBulk);

  // Lower forearm embedded controller core (MCU + copper heat-sink block for cable loom origin)
  const ctrlCore = cr(new THREE.Mesh(extrudeZ(facetedPlate(0.022, 0.016, 0.003), 0.024, 0.001), mats.charcoal));
  ctrlCore.position.set(0, 0.046, 0);
  forearm.add(ctrlCore);
  for (let k = -1; k <= 1; k++) {
    const fin = cr(new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0016, 0.015), mats.copper));
    fin.position.set(0, 0.044 + k * 0.0042, 0);
    forearm.add(fin);
  }
  const ctrlLed = cr(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.0022, 0.0168), mats.orangeAccent));
  ctrlLed.position.set(0, 0.054, 0);
  forearm.add(ctrlLed);

  // Twin vertical machined titanium side trusses (left & right flanks)
  for (const sx of [-1, 1]) {
    const trussGrp = new THREE.Group();
    trussGrp.position.set(sx * 0.030, 0.098, 0);
    trussGrp.rotation.z = sx * 0.038;
    forearm.add(trussGrp);

    // Primary CNC titanium spar rail
    const mainRail = cr(new THREE.Mesh(new THREE.BoxGeometry(0.0056, 0.142, 0.0155), mats.titanium));
    trussGrp.add(mainRail);

    // Recessed charcoal stiffening web channel
    const web = cr(new THREE.Mesh(new THREE.BoxGeometry(0.0066, 0.126, 0.0086), mats.charcoal));
    trussGrp.add(web);

    // Diagonal machined truss struts & signal-orange index stripe
    for (let k = 0; k < 3; k++) {
      const diag = cr(new THREE.Mesh(new THREE.BoxGeometry(0.0072, 0.0032, 0.0168), mats.gunmetal));
      diag.position.y = -0.042 + k * 0.042;
      trussGrp.add(diag);
    }
    const accentStripe = cr(new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.098, 0.0022), mats.orange));
    accentStripe.position.set(sx * 0.0034, 0.004, 0);
    trussGrp.add(accentStripe);

    // 4 flanking truss bolts registered in reg for radial burst
    for (let k = 0; k < 4; k++) {
      const tb = new THREE.Mesh(microBoltGeo, mats.chrome);
      tb.rotation.z = Math.PI / 2;
      tb.position.set(sx * 0.0036, -0.052 + k * 0.034, 0.0052);
      reg.add(tb, {explodePos: [sx * 0.044, 0, 0.012]});
      trussGrp.add(tb);
    }
  }

  // 6 Orange-Capped Cylindrical BLDC Actuator Cartridges (Mellis HB-7 inspired!)
  const actSpecs = [
    {x: -0.0205, z: 0.0095},
    {x: -0.0068, z: 0.0108},
    {x: 0.0068, z: 0.0108},
    {x: 0.0205, z: 0.0095},
    {x: -0.0125, z: -0.0095},
    {x: 0.0125, z: -0.0095},
  ];

  const actParts = [];
  for (let i = 0; i < 6; i++) {
    const a = actSpecs[i];
    const g = new THREE.Group();
    g.position.set(a.x, 0.034, a.z);
    forearm.add(g);

    // Radial explosion direction for this actuator cartridge
    const rLen = Math.hypot(a.x, a.z) || 1;
    const rx = a.x / rLen;
    const rz = a.z / rLen;

    // Charcoal cylindrical BLDC motor body
    const motor = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.034, 18), mats.charcoal));
    motor.position.y = 0.017;
    g.add(motor);

    // Exposed copper stator coil slots (3 stacked rings)
    for (let c = 0; c < 3; c++) {
      const coil = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.00585, 0.00585, 0.0026, 18), mats.copper));
      coil.position.y = 0.0085 + c * 0.0046;
      g.add(coil);
    }

    // Bright Signal-Orange Anodized Cartridge Sleeve & Cap Collar (explodes radially/axially!)
    const orangeSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0063, 0.0063, 0.0125, 20), mats.orange);
    orangeSleeve.position.y = 0.028;
    reg.add(orangeSleeve, {
      explodePos: [rx * 0.056, -0.018 - (i % 2) * 0.008, rz * 0.058],
      explodeRot: [rz * 0.22, 0, -rx * 0.22],
    });
    g.add(orangeSleeve);

    const orangeCapCollar = cr(new THREE.Mesh(new THREE.TorusGeometry(0.0059, 0.0011, 8, 20), mats.orangeAccent));
    orangeCapCollar.rotation.x = Math.PI / 2;
    orangeCapCollar.position.y = 0.0058;
    orangeSleeve.add(orangeCapCollar);

    // Meshing 12T gold drive spur gear on motor shaft (rotates with screw!)
    const driveGear = cr(new THREE.Mesh(actSpurGeo, mats.gold));
    driveGear.rotation.x = Math.PI / 2;
    driveGear.position.y = 0.039;
    g.add(driveGear);

    // Top bearing cap seated in mid-bulkhead (explodes outward in CAD burst!)
    const topBearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0047, 0.0052, 0.0068, 16), mats.titanium);
    topBearCap.position.y = 0.056;
    reg.add(topBearCap, {
      explodePos: [rx * 0.044, 0.016, rz * 0.048],
    });
    g.add(topBearCap);

    const capOrangeRing = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0050, 0.0050, 0.0020, 16), mats.orange));
    capOrangeRing.position.y = 0.0032;
    topBearCap.add(capOrangeRing);

    // 2 Cartridge Micro-Bolts per actuator (12 total, registered for 0.05..0.11 m radial/axial burst!)
    for (const bs of [-1, 1]) {
      const mBolt = new THREE.Mesh(microBoltGeo, bs > 0 ? mats.chrome : mats.gold);
      mBolt.position.set(bs * 0.0046, 0.060, rz * 0.0034);
      reg.add(mBolt, {
        explodePos: [rx * 0.072 + bs * 0.014, 0.032 + (i % 3) * 0.010, rz * 0.082],
      });
      g.add(mBolt);
    }

    // Spinning 3D Helical Ball-Screw (core chrome shaft + real spiral thread coil)
    const screw = new THREE.Group();
    screw.position.y = 0.044;
    const shaft = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 0.088, 10), mats.chrome));
    shaft.position.y = 0.044;
    const coilMesh = cr(new THREE.Mesh(helixGeo, mats.chrome));
    coilMesh.position.y = 0.006;
    screw.add(shaft, coilMesh);
    g.add(screw);

    // Precision chrome guide rod
    const guideRod = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0010, 0.0010, 0.084, 8), mats.chrome));
    guideRod.position.set(0.0043, 0.090, 0);
    g.add(guideRod);

    // Sliding vermilion linear nut carriage + gold flange + tendonAnchor
    const carriage = new THREE.Group();
    const nut = cr(new THREE.Mesh(new THREE.BoxGeometry(0.0090, 0.0094, 0.0090), mats.tendons[i]));
    const cFlange = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.0124, 14), mats.gold));
    const eye = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.0042, 10), mats.chrome));
    eye.position.y = 0.007;
    carriage.add(nut, cFlange, eye);
    carriage.position.y = 0.118;
    g.add(carriage);

    // Upper brass guide bushing at upper bulkhead
    const upperBush = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0037, 0.0037, 0.0052, 14), mats.gold));
    upperBush.position.y = 0.132;
    g.add(upperBush);

    const tendonAnchor = new THREE.Object3D();
    tendonAnchor.position.set(0, 0.0085, 0);
    carriage.add(tendonAnchor);

    actParts.push({screw, driveGear, carriage, tendonAnchor, homeY: 0.118});
  }

  // Dense Black Micro-Cable Wiring Loom (12 black braided cables + 4 thin orange braided conduits)
  const addLoomTube = (pts, radius, mat, tubularSegs = 28) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2])));
    const mesh = cr(new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, 6, false), mat));
    forearm.add(mesh);
    return mesh;
  };

  // 6 organic black motor power/encoder cables looping from controller core -> motors -> upper wrist bay
  for (let i = 0; i < 6; i++) {
    const a = actSpecs[i];
    const side = a.z >= 0 ? 1 : -1;
    const xOut = a.x * 1.32;
    addLoomTube(
      [
        [a.x * 0.35, 0.036, side * 0.005],
        [a.x * 0.92, 0.042, a.z + side * 0.0075],
        [xOut, 0.068, a.z + side * 0.0095],
        [xOut * 0.96, 0.108, a.z + side * 0.0088],
        [a.x * 0.85, 0.146, a.z + side * 0.0065],
        [a.x * 0.52, 0.172, side * 0.0062],
      ],
      0.00125,
      mats.cableBlack,
      30,
    );
  }

  // 6 dense structural black umbilical cables snaking along flanks, dorsal spine & palmar cavity
  const extraBlackLooms = [
    // Left flank lower-to-wrist braided trunk A
    [[-0.018, 0.028, 0.012], [-0.029, 0.056, 0.014], [-0.031, 0.098, 0.010], [-0.027, 0.142, 0.009], [-0.017, 0.175, 0.005]],
    // Right flank lower-to-wrist braided trunk B
    [[0.018, 0.028, 0.012], [0.029, 0.056, 0.014], [0.031, 0.098, 0.010], [0.027, 0.142, 0.009], [0.017, 0.175, 0.005]],
    // Left dorsal curving sensor bus
    [[-0.016, 0.028, -0.013], [-0.028, 0.062, -0.015], [-0.029, 0.104, -0.013], [-0.024, 0.148, -0.011], [-0.015, 0.174, -0.007]],
    // Right dorsal curving sensor bus
    [[0.016, 0.028, -0.013], [0.028, 0.062, -0.015], [0.029, 0.104, -0.013], [0.024, 0.148, -0.011], [0.015, 0.174, -0.007]],
    // Central dorsal braided spine bundle
    [[0.002, 0.034, -0.011], [-0.004, 0.066, -0.019], [0.004, 0.105, -0.018], [-0.003, 0.144, -0.016], [0.001, 0.175, -0.009]],
    // Central palmar braided spine bundle
    [[-0.002, 0.034, 0.011], [0.004, 0.066, 0.020], [-0.003, 0.105, 0.019], [0.003, 0.144, 0.017], [-0.001, 0.175, 0.009]],
  ];
  for (const pts of extraBlackLooms) {
    addLoomTube(pts, 0.00145, mats.cableBlack, 28);
  }

  // 4 thin signal-orange braided conduits feeding the wrist harmonic servo drums & core telemetry
  const orangeConduits = [
    [[-0.011, 0.034, 0.006], [-0.026, 0.068, 0.016], [-0.032, 0.114, 0.008], [-0.029, 0.156, 0.005], [-0.023, 0.180, 0.002]],
    [[0.011, 0.034, 0.006], [0.026, 0.068, 0.016], [0.032, 0.114, 0.008], [0.029, 0.156, 0.005], [0.023, 0.180, 0.002]],
    [[-0.010, 0.034, -0.008], [-0.024, 0.072, -0.017], [-0.027, 0.118, -0.014], [-0.024, 0.158, -0.008], [-0.021, 0.180, -0.004]],
    [[0.010, 0.034, -0.008], [0.024, 0.072, -0.017], [0.027, 0.118, -0.014], [0.024, 0.158, -0.008], [0.021, 0.180, -0.004]],
  ];
  for (const pts of orangeConduits) {
    addLoomTube(pts, 0.00095, mats.orange, 26);
  }

  // Gunmetal loom retention rings cinching the internal cables cleanly at two heights
  for (const yClamp of [0.066, 0.136]) {
    const clampRing = cr(new THREE.Mesh(new THREE.TorusGeometry(0.0265, 0.0012, 8, 32), mats.gunmetal));
    clampRing.rotation.x = Math.PI / 2;
    clampRing.scale.set(1.12, 0.78, 1);
    clampRing.position.y = yClamp;
    forearm.add(clampRing);
  }

  // ============================================================
  // 4. FOUR CURVED SCULPTED CERAMIC-WHITE FOREARM SHROUD PETALS
  // ============================================================
  // Front-Left, Front-Right, Back-Left, Back-Right: oval tapered curved shells
  // hinged at lower cuff (coreOpen blooms outward like Pelagos OC-8!) + radial explode!
  const petalConfigs = [
    {name: 'FR', sx: 1, sz: 1, thetaStart: 0.07, thetaLen: Math.PI * 0.5 - 0.24},
    {name: 'FL', sx: -1, sz: 1, thetaStart: -Math.PI * 0.5 + 0.17, thetaLen: Math.PI * 0.5 - 0.24},
    {name: 'BR', sx: 1, sz: -1, thetaStart: Math.PI * 0.5 + 0.17, thetaLen: Math.PI * 0.5 - 0.24},
    {name: 'BL', sx: -1, sz: -1, thetaStart: -Math.PI + 0.07, thetaLen: Math.PI * 0.5 - 0.24},
  ];

  const shellCommon = {
    yBot: 0.032,
    yTop: 0.166,
    rBot: 0.0432,
    rTop: 0.0342,
    zScale: 0.78,
    thick: 0.0032,
    segU: 18,
    segV: 14,
  };

  const _upY = new V3(0, 1, 0);
  const _nrm = new V3();

  for (const cfg of petalConfigs) {
    const params = {...shellCommon, thetaStart: cfg.thetaStart, thetaLen: cfg.thetaLen};

    // Lower hinge pivot located at center of bottom rim (u = 0.5, v = 0)
    const hPt = evalForearmSurface(0.5, 0, params);
    const hinge = new V3(hPt.x, hPt.y, hPt.z);

    const petalGeo = makeCurvedPetalGeo(params, hinge);
    const petalMesh = new THREE.Mesh(petalGeo, mats.ceramic);
    petalMesh.position.copy(hinge);

    // Register petal with BOTH blooming hinge (coreOpen) and dramatic radial CAD burst (explode)
    reg.add(petalMesh, {
      openPos: [cfg.sx * 0.011, -0.003, cfg.sz * 0.012],
      openRot: [cfg.sz * 0.44, 0, -cfg.sx * 0.34],
      explodePos: [cfg.sx * 0.074, 0.008, cfg.sz * 0.068],
      explodeRot: [cfg.sz * 0.14, cfg.sx * cfg.sz * 0.06, -cfg.sx * 0.12],
      isShell: true,
      glassKind: 'ceramic',
    });
    forearm.add(petalMesh);

    // Helper: place curved dark seam trim ribs flush onto the outer petal surface
    const addSeamRib = (curvePts, radius) => {
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 6, false), mats.charcoal);
      reg.add(rib, {isShell: true, glassKind: 'dark'});
      petalMesh.add(rib);
    };

    // Vertical dark panel-seam trim ribs along both curved edges of the petal
    for (const uEdge of [0.025, 0.975]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const v = 0.04 + (k / 8) * 0.92;
        const p = evalForearmSurface(uEdge, v, {...params, radialOffset: params.thick * 0.5 + 0.0005});
        pts.push(new V3(p.x - hinge.x, p.y - hinge.y, p.z - hinge.z));
      }
      addSeamRib(pts, 0.00085);
    }

    // Subtle mid-forearm curved dark contour crease rib across the ceramic shell
    {
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const u = 0.05 + (k / 10) * 0.90;
        const v = 0.44 + Math.sin(u * Math.PI) * 0.04;
        const p = evalForearmSurface(u, v, {...params, radialOffset: params.thick * 0.5 + 0.0004});
        pts.push(new V3(p.x - hinge.x, p.y - hinge.y, p.z - hinge.z));
      }
      addSeamRib(pts, 0.00072);
    }

    // Sculpted signal-orange accent tabs near upper wrist edge & lower hinge lock
    for (const [uTab, vTab, wTab, hTab] of [
      [0.50, 0.86, 0.011, 0.0036],
      [0.50, 0.11, 0.0085, 0.0030],
    ]) {
      const p = evalForearmSurface(uTab, vTab, {...params, radialOffset: params.thick * 0.5 + 0.0008});
      const tab = cr(new THREE.Mesh(new THREE.BoxGeometry(wTab, hTab, 0.0018), mats.orange));
      tab.position.set(p.x - hinge.x, p.y - hinge.y, p.z - hinge.z);
      _nrm.set(p.nx, p.ny, p.nz).normalize();
      tab.lookAt(tab.position.x + _nrm.x, tab.position.y + _nrm.y, tab.position.z + _nrm.z);
      petalMesh.add(tab);
    }

    // 4 tiny black perimeter micro-bolts per petal (pop outward off the ceramic shell in EXPLODED!)
    for (const [ub, vb] of [
      [0.10, 0.16],
      [0.90, 0.16],
      [0.10, 0.84],
      [0.90, 0.84],
    ]) {
      const p = evalForearmSurface(ub, vb, {...params, radialOffset: params.thick * 0.5 + 0.0007});
      const pb = new THREE.Mesh(microBoltGeo, mats.charcoal);
      pb.position.set(p.x - hinge.x, p.y - hinge.y, p.z - hinge.z);
      _nrm.set(p.nx, p.ny, p.nz).normalize();
      pb.quaternion.setFromUnitVectors(_upY, _nrm);
      reg.add(pb, {
        explodePos: [_nrm.x * 0.022, _nrm.y * 0.022, _nrm.z * 0.022],
      });
      petalMesh.add(pb);
    }
  }

  // ============================================================
  // 5. 2-DOF WRIST HARMONIC PLANETARY STAGE (Y = SPEC.wristY)
  // ============================================================
  const wristBase = new THREE.Group();
  wristBase.position.y = SPEC.wristY;
  root.add(wristBase);

  // Open-cage 3-planet epicyclic gearbox seated right below the wrist gimbal (y = -0.014)
  // Exact planetary pitch math: zSun = 12, zPlanet = 10, zRing = 32 -> 12 + 2 * 10 = 32!
  const wMod = 0.00115;
  const wRingGeo = makeRingGearGeo({teeth: 32, mod: wMod, thickness: 0.0068, outerExtra: 0.0040, bevel: 0.00028});
  const wRing = cr(new THREE.Mesh(wRingGeo, mats.gunmetal));
  wRing.rotation.x = Math.PI / 2;
  wRing.position.y = -0.014;
  wristBase.add(wRing);

  // Subtle signal-orange harmonic witness ring framing the bottom of the 32T internal ring gear
  const wRingAccent = cr(new THREE.Mesh(new THREE.TorusGeometry(0.0232, 0.0011, 8, 36), mats.orange));
  wRingAccent.rotation.x = Math.PI / 2;
  wRingAccent.position.y = -0.0182;
  wristBase.add(wRingAccent);

  // 12T gold sun gear at center
  const wSun = buildSpurGear({teeth: 12, mod: wMod, thickness: 0.0072, bore: 0.0044, holes: 0}, mats.gold, mats.chrome);
  wSun.rotation.x = Math.PI / 2;
  wSun.position.y = -0.014;
  wristBase.add(wSun);

  // 3 orbiting 10T gold planet gears at exact pitch radius ((12 + 10) * wMod) / 2 = 0.01265 m
  const wCarrier = new THREE.Group();
  wCarrier.position.y = -0.014;
  wristBase.add(wCarrier);

  const wOrbR = ((12 + 10) * wMod) / 2;
  const wPlanets = [];
  const wPlanetGeo = makeSpurGearGeo({teeth: 10, mod: wMod, thickness: 0.0064, bore: 0.0018, holes: 0, bevel: 0.0002});
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const pg = new THREE.Group();
    pg.position.set(Math.cos(a) * wOrbR, 0, Math.sin(a) * wOrbR);
    const pm = cr(new THREE.Mesh(wPlanetGeo, mats.gold));
    pm.rotation.x = Math.PI / 2;
    const pin = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.0108, 10), mats.chrome));
    pg.add(pm, pin);
    wCarrier.add(pg);
    wPlanets.push(pg);

    // Open-cage carrier spoke bar tying each planet pin to central hub underneath
    const spoke = cr(new THREE.Mesh(new THREE.BoxGeometry(wOrbR, 0.0018, 0.0032), mats.titanium));
    spoke.position.set(Math.cos(a) * wOrbR * 0.5, -0.0046, Math.sin(a) * wOrbR * 0.5);
    spoke.rotation.y = -a;
    wCarrier.add(spoke);
  }

  // Lower titanium gimbal yoke forks + Twin Iconic Signal-Orange Rotary Harmonic Servo Drums!
  const wristServoDrums = [];
  for (const sx of [-1, 1]) {
    const fork = cr(new THREE.Mesh(new THREE.BoxGeometry(0.0056, 0.023, 0.0145), mats.titanium));
    fork.position.set(sx * 0.022, -0.006, 0);
    wristBase.add(fork);

    // Signal-orange rotary harmonic servo drum flanking left & right wrist pitch axis!
    const drum = buildServoDrum({
      radius: 0.0108,
      width: 0.0125,
      teeth: 14,
      mats,
      gearGeo: wristDrumGearGeo,
    });
    drum.position.set(sx * 0.0278, 0, 0);
    reg.add(drum, {explodePos: [sx * 0.050, 0.004, 0]});
    wristBase.add(drum);
    wristServoDrums.push(drum);
  }

  // Pitch pivot node (rotates X by m.wristPitch)
  const wristPitchNode = new THREE.Group();
  wristBase.add(wristPitchNode);

  // Gimbal spider ring + 12 visible chrome bearing balls + brass central tendon fairlead
  const gimbalRing = cr(new THREE.Mesh(new THREE.TorusGeometry(0.0204, 0.0034, 12, 34), mats.charcoal));
  gimbalRing.rotation.x = Math.PI / 2;
  wristPitchNode.add(gimbalRing);

  const gimbalInnerRace = cr(new THREE.Mesh(new THREE.TorusGeometry(0.0172, 0.0012, 8, 32), mats.titanium));
  gimbalInnerRace.rotation.x = Math.PI / 2;
  wristPitchNode.add(gimbalInnerRace);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ball = cr(new THREE.Mesh(ballGeo, mats.chrome));
    ball.position.set(Math.cos(a) * 0.0204, 0.0033, Math.sin(a) * 0.0204);
    wristPitchNode.add(ball);
  }

  const fairlead = cr(new THREE.Mesh(new THREE.TorusGeometry(0.0122, 0.0023, 10, 26), mats.gold));
  fairlead.rotation.x = Math.PI / 2;
  wristPitchNode.add(fairlead);

  // 6 wristGuides Object3Ds attached to wristPitchNode for flexor tendon routing
  const wristGuides = actSpecs.map((a) => {
    const o = new THREE.Object3D();
    o.position.set(a.x * 0.44, 0, a.z * 0.44);
    wristPitchNode.add(o);
    return o;
  });

  // Palm pivot node (rotates Z by m.wristRoll)
  const palm = new THREE.Group();
  wristPitchNode.add(palm);

  // Upper titanium gimbal roll yoke connecting spider ring to palm base
  for (const sz of [-1, 1]) {
    const ufork = cr(new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.020, 0.0054), mats.titanium));
    ufork.position.set(0, 0.010, sz * 0.0175);
    palm.add(ufork);

    const ucap = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.0046, 16), mats.gold));
    ucap.rotation.x = Math.PI / 2;
    ucap.position.set(0, 0, sz * 0.0206);
    palm.add(ucap);

    const upin = cr(new THREE.Mesh(boltGeo, mats.chrome));
    upin.rotation.x = Math.PI / 2;
    upin.position.set(0, 0, sz * 0.0232);
    palm.add(upin);
  }

  // Twin external telescoping hydraulic wrist dampers (forearm flanks -> palm flanks)
  const damperPairs = [];
  for (const sx of [-1, 1]) {
    const fAnchor = new THREE.Object3D();
    fAnchor.position.set(sx * 0.0375, 0.116, -0.003);
    forearm.add(fAnchor);

    // Lower machined clevis mount on forearm flank
    const fBracket = cr(new THREE.Mesh(new THREE.BoxGeometry(0.0075, 0.0095, 0.0085), mats.titanium));
    fBracket.position.set(sx * 0.0355, 0.116, -0.003);
    forearm.add(fBracket);
    const fPin = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0020, 0.0020, 0.011, 10), mats.chrome));
    fPin.rotation.x = Math.PI / 2;
    fPin.position.set(sx * 0.0375, 0.116, -0.003);
    forearm.add(fPin);

    const pAnchor = new THREE.Object3D();
    pAnchor.position.set(sx * 0.0325, 0.018, -0.003);
    palm.add(pAnchor);

    // Upper machined eyelet mount on palm flank
    const pEye = cr(new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.0075, 12), mats.titanium));
    pEye.rotation.x = Math.PI / 2;
    pEye.position.set(sx * 0.0325, 0.018, -0.003);
    palm.add(pEye);

    const barrel = cr(new THREE.Mesh(unitCyl, mats.charcoal));
    const piston = cr(new THREE.Mesh(unitCyl, mats.chrome));
    const sealCollar = cr(new THREE.Mesh(unitCyl, mats.orange));
    const endNut = cr(new THREE.Mesh(unitCyl, mats.gold));
    root.add(barrel, piston, sealCollar, endNut);

    damperPairs.push({fAnchor, pAnchor, barrel, piston, sealCollar, endNut});
  }

  // ============================================================
  // 6. 3D CALLOUT ANCHORS
  // ============================================================
  const anchorActuators = new THREE.Object3D();
  anchorActuators.position.set(-0.022, 0.112, 0.018);
  forearm.add(anchorActuators);

  const anchorWrist = new THREE.Object3D();
  anchorWrist.position.set(0.028, -0.008, 0.010);
  wristBase.add(anchorWrist);

  // ============================================================
  // 7. ZERO-GC PER-FRAME UPDATE
  // ============================================================
  const _pA = new V3();
  const _pB = new V3();
  const _pM = new V3();
  const _pC1 = new V3();
  const _pN1 = new V3();
  const _invFallback = new THREE.Matrix4();

  const updateForearm = (m, focusTendons = 0, invRoot = null) => {
    // 1. 2-DOF wrist gimbal & open-cage 3-planet epicyclic kinematics
    // Fixed ring (32T), sun (12T), planets (10T):
    //   carrier = sun * 12 / (12 + 32)
    //   planetSelf = -sun * (12 / 10) * (32 / 44)
    wristPitchNode.rotation.x = m.wristPitch;
    palm.rotation.z = m.wristRoll;

    wSun.rotation.y = m.wristSunRad;
    wCarrier.rotation.y = m.wristSunRad * (12 / 44);
    const pSelf = -m.wristSunRad * (12 / 10) * (32 / 44);
    for (let i = 0; i < wPlanets.length; i++) {
      wPlanets[i].rotation.y = pSelf;
    }

    // Rotate exposed gold gear seams inside twin wrist harmonic servo drums
    for (let i = 0; i < wristServoDrums.length; i++) {
      const g = wristServoDrums[i].userData.gear;
      if (g) g.rotation.x = m.wristPitch * 3.5;
    }

    // 2. 6 BLDC actuator cartridges: spinning helical screws, drive gears & sliding carriages
    for (let i = 0; i < 6; i++) {
      const a = m.actuators[i];
      const p = actParts[i];
      p.screw.rotation.y = a.screwRad;
      p.driveGear.rotation.y = -a.screwRad;
      p.carriage.position.y = p.homeY - a.mm * 0.001;

      const loadK = Math.min(1, Math.max(0, (a.tensionN - 3.4) / 40));
      mats.tendons[i].emissiveIntensity = 0.16 + loadK * 0.54 + focusTendons * 0.45;
    }

    // 3. Align twin telescoping hydraulic wrist dampers (zero per-frame allocations)
    forearm.updateMatrixWorld(true);
    wristBase.updateMatrixWorld(true);
    const inv = invRoot || _invFallback.copy(root.matrixWorld).invert();

    for (let i = 0; i < damperPairs.length; i++) {
      const d = damperPairs[i];
      d.fAnchor.getWorldPosition(_pA).applyMatrix4(inv);
      d.pAnchor.getWorldPosition(_pB).applyMatrix4(inv);
      _pM.lerpVectors(_pA, _pB, 0.56);
      _pC1.lerpVectors(_pM, _pA, 0.14);
      _pN1.lerpVectors(_pA, _pM, 0.14);

      alignStrut(d.barrel, _pA, _pM, 0.0036);
      alignStrut(d.piston, _pM, _pB, 0.0019);
      alignStrut(d.sealCollar, _pC1, _pM, 0.0044);
      alignStrut(d.endNut, _pA, _pN1, 0.0041);
    }
  };

  return {
    forearm,
    wristBase,
    wristPitchNode,
    palm,
    actParts,
    wristGuides,
    anchorActuators,
    anchorWrist,
    updateForearm,
  };
}
