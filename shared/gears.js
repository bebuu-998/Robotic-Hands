// Procedural CNC Mechanical Hardware Library for DEX-22 / KINETIC-X9:
// Real toothed spur gears (with web cutouts & hubs), internal ring gears,
// conical bevel gears, 3D helical ball-screws, knurled bearing races, and faceted exo-plates.
import * as THREE from 'three';

const V3 = THREE.Vector3;

/**
 * Generates an extruded toothed spur gear Geometry centered on Z axis (extruded along Z).
 * Pitch radius = (teeth * mod) / 2.
 */
export function makeSpurGearGeo({
  teeth = 16,
  mod = 0.0012,
  thickness = 0.0032,
  bore = 0.0022,
  holes = 4,
  bevel = 0.00025,
} = {}) {
  const rp = (teeth * mod) / 2;
  const ra = rp + mod * 0.88; // addendum (tip)
  const rd = Math.max(bore + 0.0012, rp - mod * 1.12); // dedendum (root)
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.28;
    const a3 = a0 + step * 0.50;
    const a4 = a0 + step * 0.62;
    const a5 = a0 + step * 0.84;
    const p0 = [Math.cos(a0) * rd, Math.sin(a0) * rd];
    const p1 = [Math.cos(a1) * rd, Math.sin(a1) * rd];
    const p2 = [Math.cos(a2) * ra, Math.sin(a2) * ra];
    const p3 = [Math.cos(a3) * ra, Math.sin(a3) * ra];
    const p4 = [Math.cos(a4) * rd, Math.sin(a4) * rd];
    const p5 = [Math.cos(a5) * rd, Math.sin(a5) * rd];
    if (i === 0) s.moveTo(p0[0], p0[1]);
    else s.lineTo(p0[0], p0[1]);
    s.lineTo(p1[0], p1[1]);
    s.lineTo(p2[0], p2[1]);
    s.lineTo(p3[0], p3[1]);
    s.lineTo(p4[0], p4[1]);
    s.lineTo(p5[0], p5[1]);
  }
  s.closePath();

  // Central bore hole
  if (bore > 0.0004) {
    const h = new THREE.Path();
    h.absarc(0, 0, bore, 0, Math.PI * 2, true);
    s.holes.push(h);
  }

  // Swiss-watchmaker circular lightening cutouts if gear web is wide enough
  const webMid = (rd + bore) * 0.52;
  const webSpan = rd - bore;
  if (holes > 0 && webSpan > 0.0042) {
    const hr = Math.min(webSpan * 0.24, (Math.PI * webMid) / (holes * 2.4));
    if (hr > 0.0009) {
      for (let i = 0; i < holes; i++) {
        const a = (i / holes) * Math.PI * 2;
        const lh = new THREE.Path();
        lh.absarc(Math.cos(a) * webMid, Math.sin(a) * webMid, hr, 0, Math.PI * 2, true);
        s.holes.push(lh);
      }
    }
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.75,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

/**
 * Generates an internal ring gear (teeth pointing inward, outer circular machined housing).
 */
export function makeRingGearGeo({
  teeth = 28,
  mod = 0.0012,
  thickness = 0.0055,
  outerExtra = 0.0042,
  bevel = 0.0003,
} = {}) {
  const rp = (teeth * mod) / 2;
  const ri = rp - mod * 0.82; // inner tooth tips
  const rr = rp + mod * 1.05; // inner tooth roots
  const ro = rr + outerExtra;

  const s = new THREE.Shape();
  s.absarc(0, 0, ro, 0, Math.PI * 2, false);

  const hole = new THREE.Path();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.52;
    const a4 = a0 + step * 0.64;
    const a5 = a0 + step * 0.86;
    const pts = [
      [Math.cos(a0) * rr, Math.sin(a0) * rr],
      [Math.cos(a1) * rr, Math.sin(a1) * rr],
      [Math.cos(a2) * ri, Math.sin(a2) * ri],
      [Math.cos(a3) * ri, Math.sin(a3) * ri],
      [Math.cos(a4) * rr, Math.sin(a4) * rr],
      [Math.cos(a5) * rr, Math.sin(a5) * rr],
    ];
    if (i === 0) hole.moveTo(pts[0][0], pts[0][1]);
    else hole.lineTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) hole.lineTo(pts[k][0], pts[k][1]);
  }
  hole.closePath();
  s.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.7,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

/**
 * Builds a complete Spur Gear Group (gear body + raised machined hub + steel axle cap).
 * Axis is Z by default.
 */
export function buildSpurGear(opts, gearMat, hubMat) {
  const g = new THREE.Group();
  const geo = makeSpurGearGeo(opts);
  const body = new THREE.Mesh(geo, gearMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const bore = opts.bore ?? 0.0022;
  const thick = opts.thickness ?? 0.0032;
  if (hubMat) {
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(bore * 1.45, bore * 1.45, thick * 1.45, 14),
      hubMat,
    );
    hub.rotation.x = Math.PI / 2;
    hub.castShadow = true;
    hub.receiveShadow = true;
    g.add(hub);
  }
  return g;
}

/**
 * Builds a conical Bevel Gear (axis along Y, teeth tapered upward like a differential crown gear).
 */
export function buildBevelGear({radius = 0.011, height = 0.0055, teeth = 16}, gearMat, hubMat) {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.96, height, 24), gearMat);
  cone.castShadow = true;
  cone.receiveShadow = true;
  g.add(cone);

  const toothGeo = new THREE.BoxGeometry(radius * 0.16, height * 0.85, radius * 0.34);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, gearMat);
    const rm = radius * 0.80;
    t.position.set(Math.sin(a) * rm, height * 0.06, Math.cos(a) * rm);
    t.rotation.y = a;
    t.rotation.x = -0.34;
    t.castShadow = true;
    g.add(t);
  }

  if (hubMat) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.38, radius * 0.42, height * 1.45, 16), hubMat);
    hub.castShadow = true;
    g.add(hub);
  }
  return g;
}

/**
 * Builds a 3D Helical Ball-Screw Thread Geometry along Y axis (0 .. length).
 * Looks visibly alive and corkscrews when rotated around Y!
 */
export function makeHelixScrewGeo({radius = 0.0022, tube = 0.00055, length = 0.080, turns = 14, steps = 110} = {}) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * turns * Math.PI * 2;
    pts.push(new V3(Math.cos(a) * radius, u * length, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, steps, tube, 5, false);
}

/**
 * Faceted hexagonal/octagonal sci-fi exo-plate shape (chamfered corners, non-generic silhouette).
 */
export function facetedPlate(w, h, cut = 0.004) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const c = Math.min(cut, hw * 0.48, hh * 0.48);
  s.moveTo(-hw + c, -hh);
  s.lineTo(hw - c, -hh);
  s.lineTo(hw, -hh + c);
  s.lineTo(hw, hh - c);
  s.lineTo(hw - c, hh);
  s.lineTo(-hw + c, hh);
  s.lineTo(-hw, hh - c);
  s.lineTo(-hw, -hh + c);
  s.closePath();
  return s;
}

/**
 * Extrude helper centered on Z.
 */
export function extrudeZ(shape, depth, bevel = 0.0014, seg = 2) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: seg,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Aligns a cylinder mesh (unit length along Y) between two local points pA -> pB with radius r.
 */
const _dir = new V3();
const _mid = new V3();
const _UP = new V3(0, 1, 0);
export function alignStrut(mesh, pA, pB, r) {
  _dir.subVectors(pB, pA);
  const len = _dir.length();
  if (len < 1e-5) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  _mid.addVectors(pA, pB).multiplyScalar(0.5);
  mesh.position.copy(_mid);
  mesh.quaternion.setFromUnitVectors(_UP, _dir.multiplyScalar(1 / len));
  mesh.scale.set(r, len, r);
}
