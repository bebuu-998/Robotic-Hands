// Manus HX-9 Unified Robotic Hand Assembly.
// Combines Forearm/Wrist Mecha (`forearm.js`) + Palm/Fingers Assembly (`fingers.js`)
// through shared materials (`materials.js`) and unified explode / coreOpen / xray registry.
import * as THREE from 'three';
import {buildPalmAndFingers} from './fingers.js';
import {buildForearmAssembly} from './forearm.js';
import {createMaterials, createPartRegistry} from './materials.js';

const V3 = THREE.Vector3;

export function buildHand() {
  const root = new THREE.Group();
  const mats = createMaterials();
  const reg = createPartRegistry(mats);

  const f = buildForearmAssembly({mats, reg, root});
  const p = buildPalmAndFingers({
    mats,
    reg,
    palm: f.palm,
    actParts: f.actParts,
    wristGuides: f.wristGuides,
    root,
  });

  const anchorNodes = {
    actuators: f.anchorActuators,
    wrist: f.anchorWrist,
    tendons: p.anchorTendons,
    thumb: p.anchorThumb,
    knuckle: p.anchorKnuckle,
    tactile: p.anchorTactile,
  };

  const tmpV = new V3();
  const anchorWorld = (key) => {
    const n = anchorNodes[key];
    if (!n) return [0, 0.2, 0];
    n.getWorldPosition(tmpV);
    return [tmpV.x, tmpV.y, tmpV.z];
  };

  const invRoot = new THREE.Matrix4();

  const update = (st) => {
    const m = st.mech;
    const explode = st.explode ?? 0;
    const coreOpen = st.coreOpen ?? 0;
    const xray = st.xray ?? 0;
    const focusTendons = st.tendons ?? 0;

    // 1. Apply part explode, hinged coreOpen bloom, and X-ray glass transitions
    reg.apply({explode, coreOpen, xray});

    // 2. Pose wrist/forearm actuators & dampers, then palm/finger joints & tendons
    root.updateMatrixWorld(true);
    invRoot.copy(root.matrixWorld).invert();
    f.updateForearm(m, focusTendons, invRoot);
    p.updatePalmAndFingers(m, focusTendons, invRoot);
  };

  // Expose shell list for stage.js GTAO pass handling
  const shells = reg.parts.filter((x) => x.isShell);

  return {root, update, anchorWorld, shells, mats};
}
