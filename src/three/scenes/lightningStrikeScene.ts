import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _baseSky = new THREE.Color('#273345');
const _flashSky = new THREE.Color('#8ab8ea');
const _tempColor = new THREE.Color();

interface SeatedPerson {
  group: THREE.Group;
  baseY: number;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Mesh;
  head: THREE.Mesh;
  faceOffset: number;
}

function buildSeatedDiner(
  ctx: SceneBuildContext,
  shirtColor: number,
  pantsColor: number,
  hairColor: number,
  faceOffset: number
): SeatedPerson {
  const group = new THREE.Group();
  const shirtMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 }));
  const pantsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.88 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6bc96, roughness: 0.72 }));
  const hairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9 }));

  // Seated thighs & lower legs
  [-0.11, 0.11].forEach((lx) => {
    const thigh = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.12, 0.34)), pantsMat);
    thigh.position.set(lx, 0.48, 0.14);
    const shin = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.068, 0.06, 0.44, 8)), pantsMat);
    shin.position.set(lx, 0.24, 0.28);
    group.add(thigh, shin);
  });

  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.17, 0.2, 0.56, 10)), shirtMat);
  torso.position.set(0, 0.78, 0);
  group.add(torso);

  const leftArm = new THREE.Group();
  leftArm.position.set(0.22, 1.0, 0);
  const laMesh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.056, 0.048, 0.44, 8)), shirtMat);
  laMesh.position.y = -0.2;
  const lHand = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.05, 8, 8)), skinMat);
  lHand.position.y = -0.44;
  leftArm.add(laMesh, lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.22, 1.0, 0);
  const raMesh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.056, 0.048, 0.44, 8)), shirtMat);
  raMesh.position.y = -0.2;
  const rHand = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.05, 8, 8)), skinMat);
  rHand.position.y = -0.44;
  rightArm.add(raMesh, rHand);
  group.add(leftArm, rightArm);

  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.165, 12, 10)), skinMat);
  head.position.set(0, 1.24, 0);
  const hair = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.174, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hair.position.set(0, 1.27, -0.02);
  hair.rotation.x = -0.15;
  group.add(head, hair);

  ctx.enableShadows(group, true, true);
  return { group, baseY: 0, leftArm, rightArm, torso, head, faceOffset };
}

function buildPatioTable(ctx: SceneBuildContext, x: number, z: number): { group: THREE.Group; cups: THREE.Mesh[] } {
  const group = new THREE.Group();
  group.position.set(x, 0.14, z);

  const metalMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x262c34, metalness: 0.7, roughness: 0.35 }));
  const topMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0x8f623a, roughness: 0.62 })
  );

  const base = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.05, 16)), metalMat);
  base.position.y = 0.025;
  const pole = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 10)), metalMat);
  pole.position.y = 0.38;
  const top = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 20)), topMat);
  top.position.y = 0.76;
  group.add(base, pole, top);

  const cupMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.25 }));
  const cups: THREE.Mesh[] = [];
  [
    [-0.24, 0.18],
    [0.24, -0.14],
  ].forEach(([cx, cz]) => {
    const cup = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.058, 0.048, 0.11, 10)), cupMat);
    cup.position.set(cx, 0.845, cz);
    group.add(cup);
    cups.push(cup);
  });

  // Two simple patio chairs
  [-0.96, 0.96].forEach((cx) => {
    const seat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.46, 0.06, 0.46)), metalMat);
    seat.position.set(cx, 0.45, 0);
    const back = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.06, 0.44, 0.46)), metalMat);
    back.position.set(cx + Math.sign(cx) * 0.2, 0.69, 0);
    const leg1 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 6)), metalMat);
    leg1.position.set(cx - 0.18, 0.22, -0.18);
    const leg2 = leg1.clone();
    leg2.position.set(cx + 0.18, 0.22, -0.18);
    const leg3 = leg1.clone();
    leg3.position.set(cx - 0.18, 0.22, 0.18);
    const leg4 = leg1.clone();
    leg4.position.set(cx + 0.18, 0.22, 0.18);
    group.add(seat, back, leg1, leg2, leg3, leg4);
  });

  ctx.enableShadows(group, true, true);
  addContactShadow(ctx, group, 2.2, 1.5, 0, 0.005, 0, 0.35);
  return { group, cups };
}

export function buildLightningStrikeScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#273345', 0.024);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#273345');

  const hemi = new THREE.HemisphereLight('#88aad4', '#22262e', 0.62);
  root.add(hemi);

  const moonLight = new THREE.DirectionalLight('#9abbe0', 1.15);
  moonLight.position.set(-10, 14, 9);
  if (!ctx.isSoftwareGl) {
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.camera.left = -14;
    moonLight.shadow.camera.right = 14;
    moonLight.shadow.camera.top = 14;
    moonLight.shadow.camera.bottom = -14;
    moonLight.shadow.bias = -0.0005;
    moonLight.shadow.normalBias = 0.025;
  }
  root.add(moonLight);

  // --- GROUND: PARK LAWN & RAISED PATIO DECK ---
  const lawnGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110));
  lawnGeo.rotateX(-Math.PI / 2);
  const lawn = new THREE.Mesh(
    lawnGeo,
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x354d33, roughness: 0.94 }))
  );
  lawn.receiveShadow = true;
  root.add(lawn);

  // Patio stone deck on left/center where people sit
  const deck = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(8.8, 0.14, 6.2)),
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        map: ctx.textures.asphalt,
        color: 0x5c6068,
        roughness: 0.54,
      })
    )
  );
  deck.position.set(-1.9, 0.07, 0.1);
  deck.receiveShadow = true;
  root.add(deck);

  // --- CAFÉ BUILDING FRONT & WARM AWNING ---
  const awningGroup = new THREE.Group();
  awningGroup.position.set(-2.0, 0.14, -2.9);
  root.add(awningGroup);

  const wall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(8.2, 4.0, 0.45)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.brick, color: 0x7c5042, roughness: 0.88 }))
  );
  wall.position.y = 2.0;
  wall.receiveShadow = true;
  awningGroup.add(wall);

  // Glowing warm café windows
  const winMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4b2,
      emissive: 0xffaa44,
      emissiveIntensity: 1.45,
      roughness: 0.25,
    })
  );
  [-2.2, 2.0].forEach((wx) => {
    const win = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.1, 1.55, 0.08)), winMat);
    win.position.set(wx, 1.75, 0.24);
    awningGroup.add(win);
  });

  // Door
  const door = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.1, 2.25, 0.09)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4b2f20, roughness: 0.72 }))
  );
  door.position.set(-0.05, 1.125, 0.24);
  awningGroup.add(door);

  // Slanted striped fabric awning canopy
  const awning = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(8.1, 0.14, 2.2)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8f2d2b, roughness: 0.8 }))
  );
  awning.position.set(0, 2.95, 1.1);
  awning.rotation.x = 0.26;
  awningGroup.add(awning);

  // Warm café string bulbs under awning edge
  const bulbMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xfff5d4, emissive: 0xffc668, emissiveIntensity: 2.0 })
  );
  for (let bx = -3.4; bx <= 3.4; bx += 1.13) {
    const bulb = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.08, 8, 8)), bulbMat);
    bulb.position.set(bx, 2.66, 2.06);
    awningGroup.add(bulb);
  }
  const cafeWarmLight = new THREE.PointLight('#ffbd68', 5.2, 13, 1.35);
  cafeWarmLight.position.set(0, 2.5, 2.4);
  awningGroup.add(cafeWarmLight);

  ctx.enableShadows(awningGroup, true, true);
  ctx.tagVocab(awningGroup, 'cafe_awning');

  // --- PATIO TABLES ---
  const tablesGroup = new THREE.Group();
  root.add(tablesGroup);
  const t1 = buildPatioTable(ctx, -3.5, 0.65);
  const t2 = buildPatioTable(ctx, -0.35, 0.8);
  tablesGroup.add(t1.group, t2.group);
  const allCups = [...t1.cups, ...t2.cups];
  ctx.tagVocab(tablesGroup, 'patio_table');

  // --- EVERYONE (4 seated diners who jolt up & scream when lightning strikes!) ---
  const everyoneGroup = new THREE.Group();
  root.add(everyoneGroup);
  const dinerSpecs: { x: number; z: number; ry: number; shirt: number; pants: number; hair: number; phase: number }[] = [
    { x: -4.46, z: 0.65, ry: Math.PI / 2, shirt: 0x3b82f6, pants: 0x1f2937, hair: 0x2a1f16, phase: 0.0 },
    { x: -2.54, z: 0.65, ry: -Math.PI / 2, shirt: 0xeab308, pants: 0x334155, hair: 0x452d1c, phase: 0.8 },
    { x: -1.31, z: 0.8, ry: Math.PI / 2, shirt: 0x10b981, pants: 0x262626, hair: 0x1f1916, phase: 1.5 },
    { x: 0.61, z: 0.8, ry: -Math.PI / 2, shirt: 0xe05d4e, pants: 0x334155, hair: 0x5c3a21, phase: 2.2 },
  ];
  const diners: SeatedPerson[] = dinerSpecs.map((sp) => {
    const d = buildSeatedDiner(ctx, sp.shirt, sp.pants, sp.hair, sp.phase);
    d.group.position.set(sp.x, 0.14, sp.z);
    d.baseY = 0.14;
    d.group.rotation.y = sp.ry;
    everyoneGroup.add(d.group);
    return d;
  });
  ctx.tagVocab(everyoneGroup, 'everyone');

  // --- STRUCK TREE (right beside the patio — "It literally hit right over here!") ---
  const strikeX = 3.85;
  const strikeZ = -0.35;

  const struckTreeGroup = new THREE.Group();
  struckTreeGroup.position.set(strikeX + 1.05, 0, strikeZ - 0.85);
  const trunkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x3d2e22, roughness: 0.94 }));
  const trunk = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.24, 0.38, 3.6, 10)), trunkMat);
  trunk.position.y = 1.8;
  const limb = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.18, 1.8, 8)), trunkMat);
  limb.position.set(-0.55, 3.05, 0.15);
  limb.rotation.z = 0.88;
  const foliageMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2f4f2d, roughness: 0.92 }));
  const crown = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(1.45, 1)), foliageMat);
  crown.position.set(0.1, 4.15, 0);
  crown.scale.set(1.15, 0.88, 1.05);
  struckTreeGroup.add(trunk, limb, crown);
  ctx.enableShadows(struckTreeGroup, true, true);
  addContactShadow(ctx, struckTreeGroup, 3.4, 3.4, 0, 0.01, 0, 0.45);
  root.add(struckTreeGroup);
  ctx.tagVocab(struckTreeGroup, 'struck_tree');

  // Distant park trees framing the background
  [
    [-8.4, -3.5, 1.4, 0x29442a],
    [8.2, -3.8, 1.35, 0x263f28],
    [6.8, -6.8, 1.5, 0x223824],
  ].forEach(([tx, tz, sc, col]) => {
    const t = buildLeafyTree(ctx, sc, col);
    t.position.set(tx, 0, tz);
    root.add(t);
  });

  // --- IMPACT SPOT (charred scorch crater, glowing embers, rising smoke!) ---
  const impactGroup = new THREE.Group();
  impactGroup.position.set(strikeX, 0.02, strikeZ);
  const scorchMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x161618,
      roughness: 0.96,
      transparent: true,
      opacity: 0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const scorch = new THREE.Mesh(ctx.registerGeo(new THREE.CircleGeometry(1.18, 20)), scorchMat);
  scorch.rotation.x = -Math.PI / 2;
  impactGroup.add(scorch);

  const emberMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xff8a24, transparent: true, opacity: 0 })
  );
  const emberRing = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(0.18, 0.46, 18)), emberMat);
  emberRing.rotation.x = -Math.PI / 2;
  emberRing.position.y = 0.015;
  impactGroup.add(emberRing);

  // Rising smoke puffs from the hit ground
  const smokeGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(0.32, 0));
  const smokePuffs: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; seed: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const sm = ctx.registerMat(
      new THREE.MeshStandardMaterial({ color: 0x565e68, roughness: 1, transparent: true, opacity: 0 })
    );
    const puff = new THREE.Mesh(smokeGeo, sm);
    impactGroup.add(puff);
    smokePuffs.push({ mesh: puff, mat: sm, seed: i * 0.17 });
  }
  root.add(impactGroup);
  ctx.tagVocab(impactGroup, 'impact_spot');

  // --- THUNDERCLAP SHOCKWAVE RINGS ("Dude, it was so loud!") ---
  const shockGroup = new THREE.Group();
  shockGroup.position.set(strikeX, 0.18, strikeZ);
  const shockRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  [0.14, 0.09].forEach((thick) => {
    const sm = ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: 0xbce6ff, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    const r = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(1 - thick, 1, 32)), sm);
    r.rotation.x = -Math.PI / 2;
    shockGroup.add(r);
    shockRings.push({ mesh: r, mat: sm });
  });
  root.add(shockGroup);
  ctx.tagVocab(shockGroup, 'shockwave');

  // --- GIANT JAGGED LIGHTNING BOLT ---
  const lightningGroup = new THREE.Group();
  const mainPoints = [
    new THREE.Vector3(strikeX - 0.8, 7.6, strikeZ - 0.4),
    new THREE.Vector3(strikeX + 0.45, 6.2, strikeZ - 0.1),
    new THREE.Vector3(strikeX - 0.52, 4.9, strikeZ + 0.2),
    new THREE.Vector3(strikeX + 0.38, 3.6, strikeZ - 0.18),
    new THREE.Vector3(strikeX - 0.28, 2.35, strikeZ + 0.12),
    new THREE.Vector3(strikeX + 0.14, 1.15, strikeZ - 0.05),
    new THREE.Vector3(strikeX, 0.0, strikeZ),
  ];
  const branchPoints = [
    new THREE.Vector3(strikeX - 0.52, 4.9, strikeZ + 0.2),
    new THREE.Vector3(strikeX - 1.35, 3.9, strikeZ + 0.55),
    new THREE.Vector3(strikeX - 1.85, 2.85, strikeZ + 0.72),
  ];
  const branchPoints2 = [
    new THREE.Vector3(strikeX + 0.38, 3.6, strikeZ - 0.18),
    new THREE.Vector3(strikeX + 1.25, 2.95, strikeZ - 0.55),
    new THREE.Vector3(strikeX + 1.05, 2.15, strikeZ - 0.85),
  ];

  const boltCoreMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.96 })
  );
  const boltGlowMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x56c8ff, transparent: true, opacity: 0.42 })
  );

  [mainPoints, branchPoints, branchPoints2].forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.08);
    const coreRad = idx === 0 ? 0.14 : 0.065;
    const glowRad = idx === 0 ? 0.34 : 0.16;
    lightningGroup.add(new THREE.Mesh(ctx.registerGeo(new THREE.TubeGeometry(curve, 18, coreRad, 6, false)), boltCoreMat));
    lightningGroup.add(new THREE.Mesh(ctx.registerGeo(new THREE.TubeGeometry(curve, 18, glowRad, 6, false)), boltGlowMat));
  });

  const boltFlashLight = new THREE.PointLight('#90dcff', 0, 26, 1.1);
  boltFlashLight.position.set(strikeX, 2.4, strikeZ + 0.4);
  lightningGroup.add(boltFlashLight);

  root.add(lightningGroup);
  ctx.tagVocab(lightningGroup, 'lightning');

  // --- THUNDERCLOUDS ---
  const cloudsGroup = new THREE.Group();
  root.add(cloudsGroup);
  const cloudGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const cloudMats: THREE.MeshStandardMaterial[] = [];
  [
    [-4.2, 7.6, -2.5, 2.3],
    [1.8, 7.8, -1.6, 2.7],
    [5.6, 7.5, -2.2, 2.2],
    [-0.5, 8.2, 0.8, 2.1],
  ].forEach(([cx, cy, cz, sc]) => {
    const cg = new THREE.Group();
    const cm = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.96 }));
    cloudMats.push(cm);
    [
      [0, 0, 0, 1.25],
      [-1.02, -0.15, 0.15, 0.92],
      [1.06, -0.12, -0.14, 0.95],
      [0.25, 0.36, 0.12, 0.72],
    ].forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(cloudGeo, cm);
      m.position.set(px, py, pz);
      m.scale.set(r * 1.24, r * 0.54, r * 0.95);
      cg.add(m);
    });
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    cloudsGroup.add(cg);
  });
  ctx.tagVocab(cloudsGroup, 'storm_clouds');

  // --- EVENING RAIN STREAKS ---
  const rainCount = 260;
  const rainPos = new Float32Array(rainCount * 6);
  const rainSeeds: { x: number; z: number; speed: number }[] = [];
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 20;
    const ry = Math.random() * 9.5;
    const rz = (Math.random() - 0.5) * 14;
    rainSeeds.push({ x: rx, z: rz, speed: 12 + Math.random() * 5 });
    rainPos[i * 6] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.14;
    rainPos[i * 6 + 4] = ry - 0.62;
    rainPos[i * 6 + 5] = rz;
  }
  const rainGeo = ctx.registerGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = ctx.registerMat(new THREE.LineBasicMaterial({ color: 0xbfd8f5, transparent: true, opacity: 0.45 }));
  root.add(new THREE.LineSegments(rainGeo, rainMat));

  const update = (progress: number, elapsed: number, delta: number) => {
    // 0.0 -> 0.28: just sat down | 0.28 -> 0.58: GIANT STRIKE + SHOCKWAVE | 0.58 -> 1.0: aftermath smoke & shock
    const strikeEnv = Math.exp(-Math.pow((progress - 0.44) / 0.11, 2));
    const afterT = smoothRange(progress, 0.36, 0.92);
    const waveT = smoothRange(progress, 0.36, 0.72);
    const screamT = smoothRange(progress, 0.34, 0.56);

    // Subtle shimmer while visible so scrubbing stays dramatic even when paused around 0.44
    const pulse = 0.78 + Math.sin(elapsed * 26) * 0.22;
    const boltVis = Math.max(strikeEnv * pulse, progress >= 0.34 && progress <= 0.58 ? 0.35 : 0);

    lightningGroup.visible = boltVis > 0.02;
    boltCoreMat.opacity = Math.min(1, boltVis * 1.15);
    boltGlowMat.opacity = Math.min(0.6, boltVis * 0.6);
    boltFlashLight.intensity = boltVis * 28;

    // Sky flashes icy blue-white at the strike!
    _tempColor.copy(_baseSky).lerp(_flashSky, strikeEnv * 0.78);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
    moonLight.intensity = 1.15 + strikeEnv * 2.2;
    cloudMats.forEach((cm) => {
      cm.emissive.setHex(0x63a6e6);
      cm.emissiveIntensity = strikeEnv * 0.55;
    });

    // Café awning lights flicker briefly during the thunderclap
    const flicker = strikeEnv > 0.35 ? (Math.sin(elapsed * 32) > 0 ? 0.38 : 1.0) : 1.0;
    cafeWarmLight.intensity = 5.2 * flicker;

    // Shockwave rings blast outward from strike spot ("Dude, it was so loud!")
    shockGroup.visible = waveT > 0.01 && waveT < 0.98;
    shockRings.forEach((r, i) => {
      const t = Math.min(1, Math.max(0, waveT * (i === 0 ? 1 : 0.78)));
      r.mesh.scale.setScalar(0.4 + t * 8.2);
      r.mat.opacity = (1 - t) * (i === 0 ? 0.72 : 0.45);
    });

    // Cups rattle slightly during the loud thunderclap
    allCups.forEach((cup, i) => {
      cup.position.y = 0.845 + Math.abs(Math.sin(elapsed * 34 + i)) * strikeEnv * 0.08;
    });

    // Everyone jolts up & throws arms in the air screaming!
    diners.forEach((d, i) => {
      const jump = Math.sin(screamT * Math.PI) * 0.24 + (afterT > 0.2 ? Math.abs(Math.sin(elapsed * 4.5 + d.faceOffset)) * 0.025 : 0);
      d.group.position.y = d.baseY + jump * Math.min(1, screamT * 2.2);

      // Arms lift high in panic when lightning strikes, stay slightly raised in aftermath
      const armRaise = Math.max(screamT * 2.2, afterT * 0.65);
      const jitter = afterT > 0.1 ? Math.sin(elapsed * 9 + i * 1.4) * 0.12 : 0;
      d.leftArm.rotation.z = Math.min(2.6, 0.2 + armRaise * 2.35 + jitter);
      d.rightArm.rotation.z = -Math.min(2.6, 0.2 + armRaise * 2.35 - jitter);

      // Slight lean back in shock
      d.torso.rotation.x = -Math.min(0.28, strikeEnv * 0.35 + afterT * 0.08);
      d.head.position.z = -Math.min(0.08, strikeEnv * 0.1);
    });

    // Scorched crater, glowing ember ring & rising smoke appear after impact
    scorchMat.opacity = afterT * 0.92;
    emberMat.opacity = afterT * (0.45 + Math.sin(elapsed * 6) * 0.15) * (1 - smoothRange(progress, 0.82, 1.0) * 0.45);
    foliageMat.color.setHex(afterT > 0.15 ? 0x262f24 : 0x2f4f2d);
    struckTreeGroup.rotation.z = strikeEnv * Math.sin(elapsed * 30) * 0.06;

    smokePuffs.forEach((p) => {
      if (afterT <= 0.05) {
        p.mat.opacity = 0;
        return;
      }
      const cycle = (elapsed * 0.38 + p.seed) % 1;
      p.mesh.position.set(
        Math.sin(cycle * 5 + p.seed * 10) * 0.38,
        0.15 + cycle * 2.8,
        Math.cos(cycle * 4 + p.seed * 8) * 0.28
      );
      p.mesh.scale.setScalar(0.55 + cycle * 1.45);
      p.mat.opacity = (1 - cycle) * 0.58 * afterT;
    });

    // Animate falling rain
    const rAttr = rainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rainCount; i++) {
      const s = rainSeeds[i];
      let yTop = rAttr.getY(i * 2) - delta * s.speed;
      if (yTop < 0.06) yTop = 8.8 + Math.random() * 1.2;
      rAttr.setY(i * 2, yTop);
      rAttr.setY(i * 2 + 1, yTop - 0.62);
    }
    rAttr.needsUpdate = true;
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
