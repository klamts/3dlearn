import * as THREE from 'three';

export interface SceneBuildContext {
  scene: THREE.Scene;
  isSoftwareGl: boolean;
  textures: import('./textures').ProceduralTexturePack;
  interactiveMeshes: THREE.Object3D[];
  vocabGroups: Map<string, THREE.Object3D[]>;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
  registerGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  registerMat: <T extends THREE.Material>(m: T) => T;
  tagVocab: (obj: THREE.Object3D, vocabId: string) => void;
  enableShadows: (obj: THREE.Object3D, cast?: boolean, receive?: boolean) => void;
}

export interface BuiltScenarioScene {
  root: THREE.Group;
  update: (progress: number, elapsed: number, delta: number) => void;
  dispose: () => void;
}

export function createSceneContext(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  textures: import('./textures').ProceduralTexturePack
): SceneBuildContext {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const interactiveMeshes: THREE.Object3D[] = [];
  const vocabGroups = new Map<string, THREE.Object3D[]>();

  const registerGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const registerMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const tagVocab = (obj: THREE.Object3D, vocabId: string) => {
    if (!vocabGroups.has(vocabId)) {
      vocabGroups.set(vocabId, []);
    }
    vocabGroups.get(vocabId)!.push(obj);
    obj.traverse((child) => {
      child.userData.vocabId = vocabId;
      if ((child as THREE.Mesh).isMesh) {
        interactiveMeshes.push(child);
      }
    });
  };

  const enableShadows = (obj: THREE.Object3D, cast = true, receive = true) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
  };

  return {
    scene,
    isSoftwareGl,
    textures,
    interactiveMeshes,
    vocabGroups,
    disposables: { geometries, materials },
    registerGeo,
    registerMat,
    tagVocab,
    enableShadows,
  };
}

export function disposeSceneContext(ctx: SceneBuildContext) {
  for (const g of ctx.disposables.geometries) g.dispose();
  for (const m of ctx.disposables.materials) m.dispose();
  ctx.interactiveMeshes.length = 0;
  ctx.vocabGroups.clear();
}

export function addContactShadow(
  ctx: SceneBuildContext,
  parent: THREE.Object3D,
  width: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  opacity = 0.42
): THREE.Mesh {
  const geo = ctx.registerGeo(new THREE.PlaneGeometry(width, depth));
  const mat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      map: ctx.textures.contactShadow,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.015, z);
  mesh.renderOrder = 1;
  parent.add(mesh);
  return mesh;
}

/** Composite deciduous tree with bottom-center pivot (y = 0) */
export function buildLeafyTree(
  ctx: SceneBuildContext,
  scale = 1,
  foliageHex = 0x4b7440
): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.92 }));
  const trunkGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 1.5 * scale, 8));
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.75 * scale;
  group.add(trunk);

  const leafMat1 = ctx.registerMat(new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.85 }));
  const leafMat2 = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(foliageHex).offsetHSL(0.015, 0.04, 0.07),
      roughness: 0.8,
    })
  );

  const puffs: [number, number, number, number][] = [
    [0, 1.85, 0, 0.92],
    [-0.45, 1.65, 0.28, 0.62],
    [0.48, 1.72, -0.22, 0.58],
    [0.12, 2.35, 0.14, 0.56],
    [-0.22, 2.1, -0.35, 0.5],
  ];
  const sphereGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  puffs.forEach(([px, py, pz, r], i) => {
    const puff = new THREE.Mesh(sphereGeo, i % 2 === 0 ? leafMat1 : leafMat2);
    puff.scale.setScalar(r * scale);
    puff.position.set(px * scale, py * scale, pz * scale);
    puff.rotation.set(i * 0.7, i * 1.1, 0);
    group.add(puff);
  });

  ctx.enableShadows(group, true, true);
  return group;
}

/** Composite pine tree with bottom-center pivot (y = 0) */
export function buildPineTree(ctx: SceneBuildContext, scale = 1, tint = 0x2f5a3f): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x543c2c, roughness: 0.94 }));
  const trunk = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 1.2 * scale, 7)),
    trunkMat
  );
  trunk.position.y = 0.6 * scale;
  group.add(trunk);

  const tiers: [number, number, number][] = [
    [1.4, 1.05, 1.45],
    [2.2, 0.85, 1.25],
    [2.95, 0.62, 1.05],
  ];
  tiers.forEach(([y, r, h], idx) => {
    const mat = ctx.registerMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(tint).offsetHSL(0, 0.02, idx * 0.03),
        roughness: 0.86,
      })
    );
    const cone = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(r * scale, h * scale, 7)), mat);
    cone.position.y = y * scale;
    cone.rotation.y = idx * 0.45;
    group.add(cone);
  });

  ctx.enableShadows(group, true, true);
  return group;
}

/** Smooth 0..1 Hermite interpolation */
export function smoothRange(value: number, min: number, max: number): number {
  const t = THREE.MathUtils.clamp((value - min) / (max - min), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Composite simple stylized car/sedan with bottom-center pivot facing +X or -X */
export function buildCompositeCar(
  ctx: SceneBuildContext,
  bodyColor: number,
  isTruck = false
): { group: THREE.Group; brakeMat: THREE.MeshStandardMaterial; headMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const bodyMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      metalness: 0.35,
      roughness: 0.32,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    })
  );
  const trimMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.72, metalness: 0.25 }));
  const tireMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.92 }));
  const rimMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 }));
  const glassMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x8fb4d6,
      roughness: 0.1,
      metalness: 0.65,
      transparent: true,
      opacity: 0.82,
    })
  );
  const headMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.4, roughness: 0.2 })
  );
  const brakeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0.1, roughness: 0.25 })
  );

  if (isTruck) {
    // Cab
    const cab = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.1, 1.05, 1.18)), bodyMat);
    cab.position.set(-0.85, 0.78, 0);
    group.add(cab);
    // Cargo box
    const cargoMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const cargo = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.15, 1.48, 1.26)), cargoMat);
    cargo.position.set(0.82, 1.04, 0);
    group.add(cargo);
    // Windshield
    const ws = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.12, 0.5, 1.02)), glassMat);
    ws.position.set(-1.38, 0.98, 0);
    group.add(ws);
    // Chassis
    const chassis = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.35, 0.22, 1.08)), trimMat);
    chassis.position.set(0, 0.34, 0);
    group.add(chassis);
    // Lights facing -X
    [-0.42, 0.42].forEach((lz) => {
      const hl = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.14, 0.2)), headMat);
      hl.position.set(-1.41, 0.52, lz);
      group.add(hl);
      const bl = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.16, 0.22)), brakeMat);
      bl.position.set(1.9, 0.52, lz);
      group.add(bl);
    });
    // Wheels
    const wGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12));
    const rGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 10));
    [
      [-0.9, -0.58],
      [-0.9, 0.58],
      [1.15, -0.58],
      [1.15, 0.58],
    ].forEach(([wx, wz]) => {
      const tire = new THREE.Mesh(wGeo, tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.28, wz);
      group.add(tire);
      const rim = new THREE.Mesh(rGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.28, wz);
      group.add(rim);
    });
  } else {
    // Lower hull
    const lower = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.25, 0.42, 1.08)), bodyMat);
    lower.position.set(0, 0.44, 0);
    group.add(lower);
    // Cabin
    const cabin = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.42, 0.96)), bodyMat);
    cabin.position.set(0.06, 0.82, 0);
    group.add(cabin);
    // Glass wrap
    const glass = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.06, 0.3, 0.99)), glassMat);
    glass.position.set(0.06, 0.81, 0);
    group.add(glass);
    // Front windshield slope facing -X
    const ws = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.4, 0.36, 0.92)), glassMat);
    ws.position.set(-0.46, 0.78, 0);
    ws.rotation.z = -0.52;
    group.add(ws);
    // Bumpers
    const bGeo = ctx.registerGeo(new THREE.BoxGeometry(0.12, 0.16, 1.12));
    const fb = new THREE.Mesh(bGeo, trimMat);
    fb.position.set(-1.12, 0.3, 0);
    group.add(fb);
    const rb = new THREE.Mesh(bGeo, trimMat);
    rb.position.set(1.12, 0.3, 0);
    group.add(rb);
    // Lights facing -X
    [-0.36, 0.36].forEach((lz) => {
      const hl = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.11, 0.19)), headMat);
      hl.position.set(-1.13, 0.47, lz);
      group.add(hl);
      const bl = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.12, 0.21)), brakeMat);
      bl.position.set(1.13, 0.47, lz);
      group.add(bl);
    });
    // Wheels
    const wGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.17, 12));
    const rGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.19, 10));
    [
      [-0.68, -0.52],
      [-0.68, 0.52],
      [0.68, -0.52],
      [0.68, 0.52],
    ].forEach(([wx, wz]) => {
      const tire = new THREE.Mesh(wGeo, tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.22, wz);
      group.add(tire);
      const rim = new THREE.Mesh(rGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.22, wz);
      group.add(rim);
    });
  }

  ctx.enableShadows(group, true, true);
  return { group, brakeMat, headMat };
}
