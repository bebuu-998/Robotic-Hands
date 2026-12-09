// Manus HX-9 Crisp Gallery-White Studio Stage (Mellis HB-7 / Telson SC-8 / Pelagos OC-8 aesthetic).
// Bright warm alabaster backdrop (#f5f3ee), clean studio floor with soft VSM shadow,
// balanced softbox PMREM reflections that keep ceramic-white shells dimensional with crisp dark AO crevices.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {buildHand} from './hand.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#f5f3ee', ground: '#f3f0ea', mark: '#dfd9ce', shadow: '#6d6559'};

const FLOOR_VERT = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const FLOOR_FRAG = /* glsl */ `
  uniform vec3 uG;
  uniform vec3 uM;
  uniform vec3 uBg;
  varying vec3 vW;
  void main() {
    vec2 p = vW.xz;
    float r = length(p);
    // Ultra-subtle concentric studio bench hairlines
    float ring1 = 1.0 - smoothstep(0.0005, 0.0014, abs(r - 0.11));
    float ring2 = 1.0 - smoothstep(0.0005, 0.0014, abs(r - 0.21));
    float ax = (1.0 - smoothstep(0.0004, 0.0012, min(abs(p.x), abs(p.y)))) * step(0.07, r) * (1.0 - smoothstep(0.22, 0.45, r));
    float m = max(max(ring1, ring2) * 0.55, ax * 0.35);
    vec3 col = mix(uG, uM, m);
    float fade = smoothstep(0.28, 1.30, r);
    gl_FragColor = vec4(mix(col, uBg, fade), 1.0);
  }
`;

export function createHandStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  scene.fog = new THREE.Fog(COL.bg, 2.2, 6.2);

  const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.01, 20);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));

  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.82;
  gtao.updateGtaoMaterial({
    radius: 0.022,
    distanceExponent: 1.45,
    thickness: 0.48,
    scale: 1.0,
    samples: 16,
    distanceFallOff: 1.0,
    screenSpaceRadius: false,
  });
  gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16});

  class Toggle extends Pass {
    constructor(fn) {
      super();
      this.needsSwap = false;
      this.fn = fn;
    }
    render() {
      this.fn();
    }
  }

  let hideShellsInAO = false;
  const aoPre = () => {
    floor.visible = false;
    shade.visible = false;
    if (hideShellsInAO) for (const s of hand.shells) s.mesh.visible = false;
  };
  const aoPost = () => {
    floor.visible = true;
    shade.visible = true;
    if (hideShellsInAO) for (const s of hand.shells) s.mesh.visible = true;
  };
  composer.addPass(new Toggle(aoPre));
  composer.addPass(gtao);
  composer.addPass(new Toggle(aoPost));
  composer.addPass(new OutputPass());

  // Gallery studio softbox PMREM (subtle dark side cards give ceramic-white shells razor-sharp sculptural shading!)
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#dad6ce');
    const panel = (w, h, pos, col, k) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide}),
      );
      m.position.copy(pos);
      m.lookAt(0, 0.22, 0);
      env.add(m);
    };
    panel(7, 7, new V3(0, 8, 1.5), '#ffffff', 2.2); // overhead softbox
    panel(2.8, 8, new V3(-7, 2.5, 4), '#fff7ed', 2.4); // warm key left
    panel(2.5, 8, new V3(7, 2.0, -3), '#e8f1ff', 1.8); // cool rim right
    // Negative-fill dark studio flag on far right-front so ceramic-white curves get sculptural roll-off!
    panel(3.5, 7, new V3(6, 1.5, 5), '#3c3a36', 0.45);
    const g = new THREE.Mesh(new THREE.CircleGeometry(20, 32), new THREE.MeshBasicMaterial({color: '#cfc9be', side: THREE.DoubleSide}));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -1;
    env.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.025).texture;
    scene.environmentIntensity = 0.80;
    pm.dispose();
  }

  // Key directional light + crisp rim + soft hemisphere fill
  const SUN_DIR = new V3(-0.46, 0.76, 0.46).normalize();
  const sun = new THREE.DirectionalLight('#fffaf2', 2.05);
  sun.castShadow = true;
  const EXT = 0.42;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 0.1, far: 4.5});
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.0014;
  sun.target.position.set(0, 0.18, 0);
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 2.2);
  scene.add(sun, sun.target);

  const rim = new THREE.DirectionalLight('#e4eeff', 0.82);
  rim.position.set(1.5, 1.1, -1.3);
  scene.add(rim);

  scene.add(new THREE.HemisphereLight('#ffffff', '#d6cfc4', 0.56));

  const floorMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERT,
    fragmentShader: FLOOR_FRAG,
    uniforms: {
      uG: {value: new THREE.Color(COL.ground)},
      uM: {value: new THREE.Color(COL.mark)},
      uBg: {value: new THREE.Color(COL.bg)},
    },
    toneMapped: false,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.ShadowMaterial({
      color: COL.shadow,
      opacity: 0.24,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.receiveShadow = true;
  scene.add(shade);

  const hand = buildHand();
  scene.add(hand.root);

  const size = {w: 1600, h: 900};
  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const frame = (st, cam) => {
    hand.update(st);
    hideShellsInAO = (st.xray ?? 0) > 0.08;
    const tx = cam.tx;
    const ty = cam.ty;
    const tz = cam.tz;
    camera.position.set(
      tx + cam.d * Math.cos(cam.el) * Math.sin(cam.az),
      ty + cam.d * Math.sin(cam.el),
      tz + cam.d * Math.cos(cam.el) * Math.cos(cam.az),
    );
    camera.lookAt(tx, ty, tz);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    composer.render();
  };

  const pv = new V3();
  const project = (x, y, z) => {
    pv.set(x, y, z).project(camera);
    if (pv.z > 1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h];
  };

  const setQuality = ({samples, ao, shadow}) => {
    if (samples !== undefined)
      for (const t of [composer.renderTarget1, composer.renderTarget2]) {
        t.samples = samples;
        t.dispose();
      }
    if (ao !== undefined) gtao.enabled = ao;
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };

  return {renderer, scene, camera, hand, composer, gtao, sun, resize, frame, project, size, setQuality};
}
