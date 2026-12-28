import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

interface CricketActor {
  group: THREE.Group;
  angle: number;
  targetDist: number;
  speedMul: number;
  phase: number;
  legs: THREE.Mesh[];
  antennae: THREE.Mesh[];
}

function buildCricket(ctx: SceneBuildContext, tintHex: number): {
  group: THREE.Group;
  legs: THREE.Mesh[];
  antennae: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const bodyMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.48, metalness: 0.08 }));
  const wingMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(tintHex).offsetHSL(0.02, 0.05, 0.08), roughness: 0.36 })
  );
  const darkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.5 }));

  // Abdomen + thorax facing +X
  const abdomen = new THREE.Mesh(ctx.registerGeo(new THREE.CapsuleGeometry(0.11, 0.34, 6, 8)), bodyMat);
  abdomen.rotation.z = Math.PI / 2;
  abdomen.position.set(-0.08, 0.19, 0);
  const wingCover = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.32, 0.08, 0.19)), wingMat);
  wingCover.position.set(-0.06, 0.28, 0);
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.115, 8, 8)), bodyMat);
  head.position.set(0.22, 0.21, 0);
  group.add(abdomen, wingCover, head);

  // Glossy eyes
  [-0.075, 0.075].forEach((ez) => {
    const eye = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.032, 6, 6)), darkMat);
    eye.position.set(0.29, 0.24, ez);
    group.add(eye);
  });

  // Sweeping long antennae
  const antennae: THREE.Mesh[] = [];
  const antGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.008, 0.014, 0.48, 5));
  [-0.06, 0.06].forEach((az) => {
    const ant = new THREE.Mesh(antGeo, darkMat);
    ant.position.set(0.42, 0.34, az * 1.6);
    ant.rotation.z = -1.02;
    ant.rotation.y = az > 0 ? -0.35 : 0.35;
    group.add(ant);
    antennae.push(ant);
  });

  // Front/mid legs + signature bent hind jumping legs
  const legs: THREE.Mesh[] = [];
  const smallLegGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.016, 0.014, 0.2, 5));
  [
    [0.12, -0.14],
    [0.12, 0.14],
    [-0.02, -0.15],
    [-0.02, 0.15],
  ].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(smallLegGeo, darkMat);
    l.position.set(lx, 0.11, lz);
    l.rotation.x = lz > 0 ? 0.45 : -0.45;
    group.add(l);
  });

  const hindFemurGeo = ctx.registerGeo(new THREE.CapsuleGeometry(0.032, 0.22, 4, 6));
  [-0.17, 0.17].forEach((hz) => {
    const femur = new THREE.Mesh(hindFemurGeo, bodyMat);
    femur.position.set(-0.22, 0.24, hz);
    femur.rotation.z = 0.72;
    femur.rotation.x = hz > 0 ? 0.25 : -0.25;
    group.add(femur);
    legs.push(femur);
  });

  ctx.enableShadows(group, true, true);
  return { group, legs, antennae };
}

function buildMacroFern(ctx: SceneBuildContext, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x3f8442, roughness: 0.76, side: THREE.DoubleSide })
  );
  const geo = ctx.registerGeo(new THREE.PlaneGeometry(0.38 * scale, 1.85 * scale, 2, 6));
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.925 * scale;
    const t = y / (1.85 * scale);
    p.setX(i, p.getX(i) * (0.25 + Math.sin(Math.min(1, t) * Math.PI * 0.92)));
    p.setY(i, y);
    p.setZ(i, t * t * 0.85 * scale);
  }
  geo.computeVertexNormals();
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(geo, mat);
    f.rotation.y = (i / 6) * Math.PI * 2;
    f.rotation.x = 0.45;
    g.add(f);
  }
  ctx.enableShadows(g, true, true);
  return g;
}

export function buildCricketsScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#638266', 0.019);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#638266');

  const hemi = new THREE.HemisphereLight('#c8ebc8', '#3c3123', 0.95);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#fff0c8', 2.2);
  sunLight.position.set(10, 16, 9);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -12;
    sunLight.shadow.camera.right = 12;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 40;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#9be0b5', 0.65);
  rimLight.position.set(-9, 6, -10);
  root.add(rimLight);

  // Extended mossy rainforest floor
  const floorGeo = ctx.registerGeo(new THREE.PlaneGeometry(100, 100, 32, 32));
  floorGeo.rotateX(-Math.PI / 2);
  const fAttr = floorGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fAttr.count; i++) {
    const x = fAttr.getX(i);
    const z = fAttr.getZ(i);
    const dist = Math.hypot(x, z);
    const h = dist > 7.5 ? smoothRange(dist, 7.5, 28) * (1.8 + Math.sin(x * 0.2) * 0.8) : 0;
    fAttr.setY(i, h);
  }
  floorGeo.computeVertexNormals();
  const floor = new THREE.Mesh(
    floorGeo,
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x5c7848, roughness: 0.94 }))
  );
  floor.receiveShadow = true;
  root.add(floor);

  // --- CENTRAL HOLLOW LOG (origin point where crickets cluster) ---
  const logGroup = new THREE.Group();
  const barkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5a402c, roughness: 0.92 }));
  const hollowOuter = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.68, 0.72, 1.9, 14, 1, true)), barkMat);
  hollowOuter.rotation.z = Math.PI / 2;
  hollowOuter.position.y = 0.56;
  const innerMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.95, side: THREE.BackSide }));
  const hollowInner = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.6, 0.64, 1.92, 14, 1, true)), innerMat);
  hollowInner.rotation.z = Math.PI / 2;
  hollowInner.position.y = 0.56;
  logGroup.add(hollowOuter, hollowInner);
  ctx.enableShadows(logGroup, true, true);
  addContactShadow(ctx, logGroup, 2.5, 1.8, 0, 0, 0, 0.45);
  root.add(logGroup);
  ctx.tagVocab(logGroup, 'hollow_log');

  // --- EXPLORATION LANDMARKS ---
  // Giant tropical ferns
  const fernGroup = new THREE.Group();
  [
    [-3.4, -1.6, 1.15],
    [3.8, 0.8, 1.0],
    [-1.2, -4.2, 1.25],
    [0.8, 4.4, 0.95],
  ].forEach(([fx, fz, sc]) => {
    const f = buildMacroFern(ctx, sc);
    f.position.set(fx, 0, fz);
    fernGroup.add(f);
  });
  root.add(fernGroup);
  ctx.tagVocab(fernGroup, 'fern');

  // Red-capped forest mushrooms
  const mushGroup = new THREE.Group();
  mushGroup.position.set(2.8, 0, -2.0);
  const stemMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xebe3d2, roughness: 0.85 }));
  const capMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc93b32, roughness: 0.55 }));
  [
    [0, 0, 1.0],
    [0.52, 0.34, 0.72],
    [-0.45, 0.25, 0.62],
  ].forEach(([mx, mz, sc]) => {
    const stem = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08 * sc, 0.11 * sc, 0.48 * sc, 10)), stemMat);
    stem.position.set(mx, 0.24 * sc, mz);
    const cap = new THREE.Mesh(
      ctx.registerGeo(new THREE.SphereGeometry(0.28 * sc, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      capMat
    );
    cap.position.set(mx, 0.45 * sc, mz);
    mushGroup.add(stem, cap);
  });
  ctx.enableShadows(mushGroup, true, true);
  addContactShadow(ctx, mushGroup, 1.8, 1.5, 0.05, 0, 0.15, 0.36);
  root.add(mushGroup);
  ctx.tagVocab(mushGroup, 'mushrooms');

  // Mossy stone
  const stoneGroup = new THREE.Group();
  stoneGroup.position.set(-2.4, 0, 2.6);
  const stone = new THREE.Mesh(
    ctx.registerGeo(new THREE.DodecahedronGeometry(0.75, 1)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x767a78, roughness: 0.9 }))
  );
  stone.scale.set(1.35, 0.62, 1.05);
  stone.position.y = 0.24;
  const mossCap = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.55, 10, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x558c44, roughness: 0.94 }))
  );
  mossCap.scale.set(1.15, 0.25, 0.85);
  mossCap.position.set(0.1, 0.58, -0.05);
  stoneGroup.add(stone, mossCap);
  ctx.enableShadows(stoneGroup, true, true);
  addContactShadow(ctx, stoneGroup, 2.2, 1.8, 0, 0, 0, 0.4);
  root.add(stoneGroup);
  ctx.tagVocab(stoneGroup, 'mossy_stone');

  // Glossy shallow rainforest puddle
  const puddle = new THREE.Mesh(
    ctx.registerGeo(new THREE.CircleGeometry(1.15, 22)).rotateX(-Math.PI / 2),
    ctx.registerMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x456b7d,
        roughness: 0.06,
        metalness: 0.35,
        clearcoat: 1.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  puddle.scale.set(1.25, 1, 0.88);
  puddle.position.set(2.2, 0.02, 2.4);
  root.add(puddle);
  ctx.tagVocab(puddle, 'puddle');

  // Surrounding distant rainforest trees for natural perimeter depth
  [
    [-7.8, -5.2, 1.35, 0x3b6938],
    [7.2, -5.8, 1.45, 0x345f32],
    [-8.5, 4.2, 1.25, 0x467640],
    [8.2, 4.6, 1.2, 0x3e6c3b],
  ].forEach(([tx, tz, sc, col]) => {
    const t = buildLeafyTree(ctx, sc, col);
    t.position.set(tx, 0, tz);
    root.add(t);
  });

  // --- 10 DISPERSING COMPOSITE CRICKETS ---
  const cricketsParent = new THREE.Group();
  root.add(cricketsParent);
  const crickets: CricketActor[] = [];
  const tints = [0x8b6036, 0x9c6e3e, 0x76502d, 0xa87643];

  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + ((i % 2) * 0.18 - 0.09);
    const built = buildCricket(ctx, tints[i % tints.length]);
    cricketsParent.add(built.group);
    crickets.push({
      group: built.group,
      legs: built.legs,
      antennae: built.antennae,
      angle,
      targetDist: 3.1 + (i % 3) * 0.95,
      speedMul: 0.85 + (i % 4) * 0.12,
      phase: i * 0.9,
    });
  }
  ctx.tagVocab(cricketsParent, 'crickets');

  const update = (progress: number, elapsed: number) => {
    const disperseT = smoothRange(progress, 0.16, 0.72);
    const wanderT = smoothRange(progress, 0.56, 1.0);

    crickets.forEach((c) => {
      // Cluster close near log mouth at 0 -> radial jump scatter -> organic wandering paths!
      const startR = 0.65 + (c.phase % 0.5) * 0.35;
      const dist = THREE.MathUtils.lerp(startR, c.targetDist * c.speedMul, disperseT);
      const curveAng = c.angle + Math.sin(elapsed * 0.85 + c.phase) * 0.28 * wanderT + wanderT * 0.45 * (c.phase % 2 === 0 ? 1 : -1);

      const x = Math.cos(curveAng) * dist;
      const z = Math.sin(curveAng) * dist;

      // Energetic hopping arc during initial dispersal phase
      const isScattering = progress > 0.18 && progress < 0.72;
      const hopHeight = isScattering ? Math.abs(Math.sin(elapsed * 7.5 + c.phase)) * 0.55 : Math.abs(Math.sin(elapsed * 3.2 + c.phase)) * 0.08 * wanderT;

      c.group.position.set(x, hopHeight, z);
      c.group.rotation.y = -curveAng;

      // Twitch antennae eagerly
      c.antennae.forEach((ant, ai) => {
        ant.rotation.x = Math.sin(elapsed * 8 + c.phase + ai * 2) * 0.18;
      });
    });
  };

  return {
    root,
    update,
    dispose: () => {
      ctx.scene.remove(root);
      ctx.scene.fog = null;
    },
  };
}
