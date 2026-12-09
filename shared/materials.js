// Shared Material & Hardware Registry for Manus HX-9 (Mellis HB-7 / Telson SC-8 / Pelagos OC-8 aesthetic).
// Pure matte ceramic-white sculpted shells, charcoal-black mechanical core & dense wiring,
// iconic signal-orange anodized rotary servo rings, gunmetal/titanium machined chassis, and champagne brass gears.
import * as THREE from 'three';

export function createMaterials() {
  // Primary sculpted ceramic-white outer shells (pure bright matte ceramic, crisp dark AO crevices)
  const ceramic = new THREE.MeshStandardMaterial({
    color: '#f3f1ec',
    roughness: 0.42,
    metalness: 0.08,
    envMapIntensity: 0.55,
  });
  const ceramicWarm = new THREE.MeshStandardMaterial({
    color: '#e8e4dc',
    roughness: 0.48,
    metalness: 0.12,
    envMapIntensity: 0.52,
  });
  // Translucent X-Ray shell variants
  const ceramicGlass = new THREE.MeshPhysicalMaterial({
    color: '#f4f6fa',
    roughness: 0.16,
    metalness: 0.04,
    transparent: true,
    opacity: 0.20,
    depthWrite: false,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });
  const darkGlass = new THREE.MeshPhysicalMaterial({
    color: '#2b303a',
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });

  // Charcoal-black / obsidian internal mechanical chassis & dense cable brain
  const charcoal = new THREE.MeshStandardMaterial({
    color: '#1b1d22',
    roughness: 0.46,
    metalness: 0.36,
    envMapIntensity: 0.58,
  });
  const gunmetal = new THREE.MeshStandardMaterial({
    color: '#343842',
    roughness: 0.40,
    metalness: 0.72,
    envMapIntensity: 0.65,
  });
  const cableBlack = new THREE.MeshStandardMaterial({
    color: '#16181c',
    roughness: 0.62,
    metalness: 0.18,
    envMapIntensity: 0.40,
  });
  const grip = new THREE.MeshStandardMaterial({
    color: '#24272e',
    roughness: 0.78,
    metalness: 0.08,
    envMapIntensity: 0.30,
  });

  // Machined aerospace metals & watchmaker gears
  const titanium = new THREE.MeshStandardMaterial({
    color: '#aeb4be',
    roughness: 0.36,
    metalness: 0.84,
    envMapIntensity: 0.72,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: '#dfe3ea',
    roughness: 0.26,
    metalness: 0.92,
    envMapIntensity: 0.78,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: '#d4a147',
    roughness: 0.32,
    metalness: 0.88,
    envMapIntensity: 0.78,
  });
  const copper = new THREE.MeshStandardMaterial({
    color: '#c46c3a',
    roughness: 0.38,
    metalness: 0.86,
    envMapIntensity: 0.68,
  });

  // Iconic Signal-Orange anodized harmonic servo rings & actuator cartridges
  const orange = new THREE.MeshStandardMaterial({
    color: '#ee4d24',
    roughness: 0.38,
    metalness: 0.26,
    emissive: new THREE.Color('#ee4d24'),
    emissiveIntensity: 0.08,
    envMapIntensity: 0.60,
  });
  const orangeAccent = new THREE.MeshStandardMaterial({
    color: '#f2542b',
    roughness: 0.34,
    metalness: 0.20,
    emissive: new THREE.Color('#ee4d24'),
    emissiveIntensity: 0.22,
  });

  // Per-channel flexor tendons & fingertip tactile pads
  const tendons = Array.from({length: 6}, () =>
    new THREE.MeshStandardMaterial({
      color: '#ee4d24',
      roughness: 0.36,
      metalness: 0.18,
      emissive: new THREE.Color('#ee4d24'),
      emissiveIntensity: 0.16,
    }),
  );
  const tactile = Array.from({length: 5}, () =>
    new THREE.MeshStandardMaterial({
      color: '#23262d',
      roughness: 0.60,
      metalness: 0.12,
      emissive: new THREE.Color('#ee4d24'),
      emissiveIntensity: 0.06,
    }),
  );

  return {
    ceramic,
    ceramicWarm,
    ceramicGlass,
    darkGlass,
    charcoal,
    gunmetal,
    cableBlack,
    grip,
    titanium,
    chrome,
    gold,
    copper,
    orange,
    orangeAccent,
    tendons,
    tactile,
  };
}

/**
 * Shared registry for animated parts that support:
 *  - explode(0..1): radial/axial CAD teardown explosion
 *  - coreOpen(0..1): hinged clamshell armor opening (like Pelagos OC-8 mantle open!)
 *  - xray(0..1): translucent glass swap on shell parts
 */
export function createPartRegistry(mats) {
  const parts = []; // {mesh, homePos, homeRot, explodePos, explodeRot, openPos, openRot, isShell, solidMat, glassMat}
  const add = (
    mesh,
    {
      explodePos = [0, 0, 0],
      explodeRot = [0, 0, 0],
      openPos = [0, 0, 0],
      openRot = [0, 0, 0],
      isShell = false,
      glassKind = 'ceramic',
    } = {},
  ) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const solidMat = mesh.material;
    const glassMat = glassKind === 'dark' ? mats.darkGlass : mats.ceramicGlass;
    parts.push({
      mesh,
      homePos: mesh.position.clone(),
      homeRot: mesh.rotation.clone(),
      explodePos: new THREE.Vector3(...explodePos),
      explodeRot: new THREE.Vector3(...explodeRot),
      openPos: new THREE.Vector3(...openPos),
      openRot: new THREE.Vector3(...openRot),
      isShell,
      solidMat,
      glassMat,
    });
    return mesh;
  };

  const apply = ({explode = 0, coreOpen = 0, xray = 0} = {}) => {
    const useGlass = xray > 0.08;
    mats.ceramicGlass.opacity = 0.18 + (1 - xray) * 0.78;
    mats.darkGlass.opacity = 0.20 + (1 - xray) * 0.76;
    for (const p of parts) {
      p.mesh.position.copy(p.homePos).addScaledVector(p.openPos, coreOpen).addScaledVector(p.explodePos, explode);
      p.mesh.rotation.set(
        p.homeRot.x + p.openRot.x * coreOpen + p.explodeRot.x * explode,
        p.homeRot.y + p.openRot.y * coreOpen + p.explodeRot.y * explode,
        p.homeRot.z + p.openRot.z * coreOpen + p.explodeRot.z * explode,
      );
      if (p.isShell && p.solidMat) {
        p.mesh.material = useGlass ? p.glassMat : p.solidMat;
        p.mesh.castShadow = !useGlass;
      }
    }
  };

  return {add, apply, parts};
}

/**
 * Iconic Telson SC-8 / Pelagos OC-8 Orange-Ring Rotary Harmonic Servo Drum!
 * Axis along X (for finger knuckles & wrist pitch) or rotate as needed.
 */
export function buildServoDrum({radius = 0.0095, width = 0.015, teeth = 12, mats, gearGeo = null}) {
  const g = new THREE.Group();
  const cr = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  // Charcoal main drum housing
  const body = cr(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width * 0.78, 22), mats.charcoal));
  body.rotation.z = Math.PI / 2;
  g.add(body);

  // Twin signature Signal-Orange anodized stator rings on both faces!
  for (const sx of [-1, 1]) {
    const ring = cr(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, radius * 0.16, 10, 24), mats.orange));
    ring.rotation.y = Math.PI / 2;
    ring.position.x = sx * width * 0.40;
    g.add(ring);

    // Dark recessed rotor hub inside orange ring
    const rotor = cr(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 0.16, 16), mats.gunmetal));
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = sx * width * 0.42;
    g.add(rotor);

    // Central chrome hex axle bolt
    const cap = cr(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width * 0.22, 6), mats.chrome));
    cap.rotation.z = Math.PI / 2;
    cap.position.x = sx * width * 0.46;
    g.add(cap);
  }

  // Optional visible toothed gear ring peeking at center seam
  if (gearGeo) {
    const gear = cr(new THREE.Mesh(gearGeo, mats.gold));
    gear.rotation.y = Math.PI / 2;
    g.add(gear);
    g.userData.gear = gear;
  }
  return g;
}
