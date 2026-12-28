import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _drizzleSky = new THREE.Color('#6b7f96');
const _stormSky = new THREE.Color('#2d3c4f');
const _flashSky = new THREE.Color('#6e89a8');
const _tempColor = new THREE.Color();
const _dryCoat = new THREE.Color('#d9534f');
const _soakedCoat = new THREE.Color('#7a2826');
const _cloudMid = new THREE.Color('#627285');
const _cloudDark = new THREE.Color('#2c3642');

/** Builds a clean stylized low-poly character standing on y = 0 */
function buildPerson(
  ctx: SceneBuildContext,
  coatColor: number,
  pantsColor: number,
  hairColor: number
): { group: THREE.Group; coatMat: THREE.MeshStandardMaterial; rightArm: THREE.Group; leftArm: THREE.Group } {
  const group = new THREE.Group();

  const shoeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.85 }));
  const pantsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.88 }));
  const coatMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe8be9b, roughness: 0.72 }));
  const hairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9 }));

  // Shoes & legs
  [-0.12, 0.12].forEach((lx) => {
    const shoe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.16, 0.1, 0.28)), shoeMat);
    shoe.position.set(lx, 0.05, 0.04);
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.72, 10)), pantsMat);
    leg.position.set(lx, 0.44, 0);
    group.add(shoe, leg);
  });

  // Torso / raincoat
  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.21, 0.26, 0.72, 12)), coatMat);
  torso.position.y = 1.12;
  group.add(torso);

  // Arms (pivoted at shoulders)
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.27, 1.4, 0);
  const rMesh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.56, 8)), coatMat);
  rMesh.position.y = -0.26;
  const rHand = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.062, 8, 8)), skinMat);
  rHand.position.y = -0.56;
  rightArm.add(rMesh, rHand);

  const leftArm = new THREE.Group();
  leftArm.position.set(0.27, 1.4, 0);
  const lMesh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.56, 8)), coatMat);
  lMesh.position.y = -0.26;
  const lHand = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.062, 8, 8)), skinMat);
  lHand.position.y = -0.56;
  leftArm.add(lMesh, lHand);

  group.add(rightArm, leftArm);

  // Head & hair
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.19, 14, 12)), skinMat);
  head.position.y = 1.69;
  const hair = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hair.position.set(0, 1.72, -0.02);
  hair.rotation.x = -0.18;
  group.add(head, hair);

  ctx.enableShadows(group, true, true);
  return { group, coatMat, rightArm, leftArm };
}

export function buildWaitInRainScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#4b5d73', 0.022);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#4b5d73');

  const hemi = new THREE.HemisphereLight('#a8c4e0', '#2b323b', 0.72);
  root.add(hemi);

  const skyLight = new THREE.DirectionalLight('#b7d0ec', 1.35);
  skyLight.position.set(-8, 14, 8);
  if (!ctx.isSoftwareGl) {
    skyLight.castShadow = true;
    skyLight.shadow.mapSize.set(2048, 2048);
    skyLight.shadow.camera.left = -14;
    skyLight.shadow.camera.right = 14;
    skyLight.shadow.camera.top = 14;
    skyLight.shadow.camera.bottom = -14;
    skyLight.shadow.bias = -0.0005;
    skyLight.shadow.normalBias = 0.025;
  }
  root.add(skyLight);

  const rimLight = new THREE.DirectionalLight('#8ab2db', 0.55);
  rimLight.position.set(10, 8, -10);
  root.add(rimLight);

  // --- GROUND: PARK LAWN, WET ROAD & RAISED SIDEWALK ---
  const lawnGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110));
  lawnGeo.rotateX(-Math.PI / 2);
  const lawn = new THREE.Mesh(
    lawnGeo,
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x3b5836, roughness: 0.92 }))
  );
  lawn.position.y = -0.04;
  lawn.receiveShadow = true;
  root.add(lawn);

  // Wet dark asphalt road in front of the bus stop
  const roadMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      map: ctx.textures.asphalt,
      color: 0x262b33,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.65,
      clearcoatRoughness: 0.25,
    })
  );
  const roadGeo = ctx.registerGeo(new THREE.PlaneGeometry(46, 8.2));
  roadGeo.rotateX(-Math.PI / 2);
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.position.set(0, 0, 3.6);
  road.receiveShadow = true;
  root.add(road);

  // Dashed lane marking
  const dashMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xbac4cf, roughness: 0.7 }));
  for (let x = -18; x <= 18; x += 3.2) {
    const dash = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.5, 0.015, 0.16)), dashMat);
    dash.position.set(x, 0.008, 4.1);
    root.add(dash);
  }

  // Raised concrete sidewalk behind road
  const sidewalkMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.plaster,
      color: 0x6f7782,
      roughness: 0.56,
    })
  );
  const sidewalk = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(46, 0.22, 5.2)), sidewalkMat);
  sidewalk.position.set(0, 0.11, -2.5);
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  // Curb strip
  const curb = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(46, 0.24, 0.24)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8b939e, roughness: 0.75 }))
  );
  curb.position.set(0, 0.12, 0.08);
  curb.receiveShadow = true;
  root.add(curb);

  // --- BUS STOP SHELTER (keeps Friend A dry!) ---
  const shelterGroup = new THREE.Group();
  shelterGroup.position.set(-1.5, 0.22, -2.2);
  root.add(shelterGroup);

  const frameMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x2f3b4a, metalness: 0.65, roughness: 0.32 })
  );
  const glassMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xaad4eb,
      transparent: true,
      opacity: 0.36,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    })
  );

  // 4 steel pillars
  [
    [-2.0, -0.95],
    [2.0, -0.95],
    [-2.0, 0.85],
    [2.0, 0.85],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 2.75, 0.14)), frameMat);
    col.position.set(px, 1.375, pz);
    shelterGroup.add(col);
  });

  // Roof frame + slightly sloped tinted glass roof
  const roofFrame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.48, 0.14, 2.35)), frameMat);
  roofFrame.position.set(0, 2.78, -0.05);
  roofFrame.rotation.x = 0.05;
  const roofGlass = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.2, 0.06, 2.1)), glassMat);
  roofGlass.position.set(0, 2.86, -0.05);
  roofGlass.rotation.x = 0.05;
  shelterGroup.add(roofFrame, roofGlass);

  // Back & left glass windbreak panels
  const backPanel = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.9, 2.2, 0.06)), glassMat);
  backPanel.position.set(0, 1.4, -0.95);
  const sidePanel = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.06, 2.2, 1.65)), glassMat);
  sidePanel.position.set(-2.0, 1.4, -0.05);
  shelterGroup.add(backPanel, sidePanel);

  // Subtle dry concrete highlight directly underneath the roof
  const dryPatch = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(4.0, 1.9)),
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x9aa2ab,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  dryPatch.rotation.x = -Math.PI / 2;
  dryPatch.position.set(0, 0.012, -0.05);
  dryPatch.receiveShadow = true;
  shelterGroup.add(dryPatch);

  // Wooden bench inside shelter
  const woodMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0x966840, roughness: 0.78 })
  );
  const seat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.8, 0.09, 0.56)), woodMat);
  seat.position.set(-0.2, 0.52, -0.45);
  const backRest = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.8, 0.34, 0.07)), woodMat);
  backRest.position.set(-0.2, 0.88, -0.71);
  backRest.rotation.x = -0.14;
  [-1.2, 0.8].forEach((lx) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.09, 0.52, 0.44)), frameMat);
    leg.position.set(lx, 0.26, -0.45);
    shelterGroup.add(leg);
  });
  shelterGroup.add(seat, backRest);

  // Bus stop sign pole on right edge of shelter
  const signPole = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.75, 10)), frameMat);
  signPole.position.set(2.55, 1.375, 0.55);
  const signDisc = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.38 }))
  );
  signDisc.rotation.x = Math.PI / 2;
  signDisc.position.set(2.55, 2.68, 0.55);
  shelterGroup.add(signPole, signDisc);

  // Small overhead shelter ceiling strip light
  const shelterStrip = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(2.4, 0.06, 0.22)),
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d4,
        emissive: 0xffd580,
        emissiveIntensity: 1.5,
      })
    )
  );
  shelterStrip.position.set(0, 2.69, -0.1);
  shelterGroup.add(shelterStrip);
  const shelterLight = new THREE.PointLight('#ffdca0', 2.4, 8, 1.5);
  shelterLight.position.set(0, 2.45, -0.1);
  shelterGroup.add(shelterLight);

  ctx.enableShadows(shelterGroup, true, true);
  ctx.tagVocab(shelterGroup, 'shelter');

  // --- FRIEND A (standing safely DRY inside the shelter!) ---
  const dryFriend = buildPerson(ctx, 0x2f6fa3, 0x2b313a, 0x2b221a);
  dryFriend.group.position.set(-1.35, 0.22, -1.78);
  dryFriend.group.rotation.y = 0.72;
  dryFriend.leftArm.rotation.z = -0.35; // casually gesturing to Friend B outside
  dryFriend.leftArm.rotation.x = -0.5;
  addContactShadow(ctx, dryFriend.group, 0.8, 0.8, 0, 0.005, 0, 0.42);
  root.add(dryFriend.group);
  ctx.tagVocab(dryFriend.group, 'dry_friend');

  // --- BRIGHT YELLOW UMBRELLA (leaning on the right edge of the shelter) ---
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.position.set(-0.35, 0.22, -2.5);
  umbrellaGroup.rotation.set(0.18, 0.3, -0.32);
  const shaft = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 8)), frameMat);
  shaft.position.y = 0.625;
  const handleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6b3e22, roughness: 0.6 }));
  const uHandle = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.09, 0.022, 8, 12, Math.PI)),
    handleMat
  );
  uHandle.position.set(-0.09, 0.14, 0);
  uHandle.rotation.z = Math.PI;
  const canopyMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf0c430, roughness: 0.35, clearcoat: 0.45, side: THREE.DoubleSide })
  );
  const openCap = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(0.68, 0.34, 14, 1, true)),
    canopyMat
  );
  openCap.position.y = 1.22;
  umbrellaGroup.add(shaft, uHandle, openCap);
  ctx.enableShadows(umbrellaGroup, true, true);
  root.add(umbrellaGroup);
  ctx.tagVocab(umbrellaGroup, 'umbrella');

  // --- FRIEND B (standing OUTSIDE in the rain, getting wet!) ---
  const wetPerson = buildPerson(ctx, 0xd9534f, 0x334155, 0x3d281c);
  wetPerson.group.position.set(1.95, 0.22, -1.0);
  wetPerson.group.rotation.y = -0.85;
  wetPerson.rightArm.rotation.z = 0.42;
  wetPerson.rightArm.rotation.x = -0.65;
  wetPerson.leftArm.rotation.z = -0.38;
  wetPerson.leftArm.rotation.x = -0.55;
  // Backpack on Friend B
  const packMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.82 }));
  const backpack = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.36, 0.44, 0.2)), packMat);
  backpack.position.set(0, 1.18, -0.24);
  wetPerson.group.add(backpack);
  addContactShadow(ctx, wetPerson.group, 0.85, 0.85, 0, 0.005, 0, 0.45);
  root.add(wetPerson.group);
  ctx.tagVocab(wetPerson.group, 'wet_person');

  // Splash drops bouncing near Friend B's shoulders/head
  const splashGroup = new THREE.Group();
  splashGroup.position.set(1.95, 2.08, -1.0);
  const splashMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xd0e6fa, transparent: true, opacity: 0.72 })
  );
  const splashDrops: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.036, 6, 6)), splashMat);
    splashGroup.add(d);
    splashDrops.push(d);
  }
  root.add(splashGroup);

  // --- STREET LAMP (warm glow cutting through cool rain!) ---
  const lampGroup = new THREE.Group();
  lampGroup.position.set(4.6, 0.22, -0.85);
  const lampPole = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.07, 0.11, 4.9, 10)), frameMat);
  lampPole.position.y = 2.45;
  const lampArm = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.25, 0.1, 0.1)), frameMat);
  lampArm.position.set(-0.58, 4.86, 0);
  const lampBulbMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffc660, emissiveIntensity: 2.2 })
  );
  const lampBulb = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.18, 12, 10)), lampBulbMat);
  lampBulb.position.set(-1.12, 4.74, 0);
  const streetSpot = new THREE.PointLight('#ffc870', 4.6, 15, 1.35);
  streetSpot.position.set(-1.12, 4.5, 0.1);
  lampGroup.add(lampPole, lampArm, lampBulb, streetSpot);
  ctx.enableShadows(lampGroup, true, false);
  root.add(lampGroup);
  ctx.tagVocab(lampGroup, 'street_lamp');

  // --- EXPANDING PUDDLE WITH RIPPLE RINGS (in front of Friend B) ---
  const puddleGroup = new THREE.Group();
  puddleGroup.position.set(2.35, 0.015, 1.35);
  const puddleMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2c4057,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const puddleDisc = new THREE.Mesh(ctx.registerGeo(new THREE.CircleGeometry(1.65, 28)), puddleMat);
  puddleDisc.rotation.x = -Math.PI / 2;
  puddleDisc.scale.set(1.25, 0.78, 1);
  puddleGroup.add(puddleDisc);

  const ripples: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; ox: number; oz: number }[] = [];
  const rippleGeo = ctx.registerGeo(new THREE.RingGeometry(0.12, 0.155, 22));
  rippleGeo.rotateX(-Math.PI / 2);
  [
    [-0.55, -0.2, 0.0],
    [0.35, 0.22, 0.25],
    [0.85, -0.3, 0.5],
    [-0.1, 0.42, 0.72],
    [0.08, -0.45, 0.88],
  ].forEach(([ox, oz, phase]) => {
    const rm = ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: 0xbdd8f2, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    const mesh = new THREE.Mesh(rippleGeo, rm);
    mesh.position.set(ox, 0.008, oz);
    puddleGroup.add(mesh);
    ripples.push({ mesh, mat: rm, phase, ox, oz });
  });
  root.add(puddleGroup);
  ctx.tagVocab(puddleGroup, 'puddle');

  // --- BACKGROUND TREES ---
  const trees: THREE.Group[] = [];
  [
    [-7.2, -5.8, 1.38, 0x355c35],
    [-1.8, -7.2, 1.28, 0x2f5430],
    [5.8, -6.2, 1.44, 0x386137],
    [9.4, -4.6, 1.18, 0x2d4f2f],
  ].forEach(([tx, tz, sc, col]) => {
    const t = buildLeafyTree(ctx, sc, col);
    t.position.set(tx, 0, tz);
    root.add(t);
    trees.push(t);
  });

  // --- STORM CLOUDS ---
  const cloudsGroup = new THREE.Group();
  root.add(cloudsGroup);
  const cloudGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const cloudMats: THREE.MeshStandardMaterial[] = [];
  const cloudActors: { group: THREE.Group; baseX: number; speed: number }[] = [];
  [
    [-4.8, 6.4, -6.5, 2.2],
    [0.4, 6.9, -5.0, 2.55],
    [5.2, 6.5, -5.8, 2.15],
    [-1.8, 7.2, -1.5, 1.9],
    [3.8, 7.1, -2.0, 1.85],
  ].forEach(([cx, cy, cz, sc], idx) => {
    const cg = new THREE.Group();
    const mat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x455364, roughness: 0.96 }));
    cloudMats.push(mat);
    [
      [0, 0, 0, 1.22],
      [-1.0, -0.16, 0.16, 0.9],
      [1.06, -0.12, -0.12, 0.94],
      [0.28, 0.36, 0.1, 0.72],
    ].forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(cloudGeo, mat);
      m.position.set(px, py, pz);
      m.scale.set(r * 1.2, r * 0.56, r * 0.92);
      cg.add(m);
    });
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    cloudsGroup.add(cg);
    cloudActors.push({ group: cg, baseX: cx, speed: 0.35 + idx * 0.06 });
  });
  ctx.tagVocab(cloudsGroup, 'storm_clouds');

  // --- FALLING RAIN STREAKS (rain is coming down!) ---
  const rainCount = 420;
  const rainPos = new Float32Array(rainCount * 6);
  const rainSeeds: { x: number; z: number; speed: number }[] = [];
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 20;
    const ry = Math.random() * 10;
    const rz = (Math.random() - 0.5) * 14;
    rainSeeds.push({ x: rx, z: rz, speed: 12 + Math.random() * 6 });
    rainPos[i * 6] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.16;
    rainPos[i * 6 + 4] = ry - 0.65;
    rainPos[i * 6 + 5] = rz;
  }
  const rainGeo = ctx.registerGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = ctx.registerMat(
    new THREE.LineBasicMaterial({ color: 0xcbe2f8, transparent: true, opacity: 0.58 })
  );
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  root.add(rainLines);

  // Add an invisible wide rain volume hitbox inside the downpour so users can easily click "rain"
  const rainHit = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(5.5, 4.4, 2.2)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.01, depthWrite: false }))
  );
  rainHit.position.set(2.8, 2.6, 0.9);
  root.add(rainHit);
  ctx.tagVocab(rainHit, 'rain');

  const update = (progress: number, elapsed: number, delta: number) => {
    const stormT = smoothRange(progress, 0.0, 0.92);
    const heavyT = smoothRange(progress, 0.32, 0.95);

    // Subtle occasional distant lightning flash during peak storm
    const flash =
      stormT > 0.65 && Math.sin(elapsed * 2.1) > 0.97 && Math.sin(elapsed * 13.0) > 0.2 ? 1.0 : 0.0;

    // Sky & fog darken as storm arrives
    _tempColor.copy(_drizzleSky).lerp(_stormSky, stormT);
    if (flash > 0) _tempColor.lerp(_flashSky, 0.55);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
    fog.density = THREE.MathUtils.lerp(0.017, 0.028, stormT);

    skyLight.intensity = THREE.MathUtils.lerp(1.65, 0.72, stormT) + flash * 1.4;
    hemi.intensity = THREE.MathUtils.lerp(0.86, 0.45, stormT) + flash * 0.4;
    streetSpot.intensity = THREE.MathUtils.lerp(2.0, 5.8, stormT);
    lampBulbMat.emissiveIntensity = THREE.MathUtils.lerp(1.1, 2.5, stormT);
    shelterLight.intensity = THREE.MathUtils.lerp(1.2, 3.0, stormT);

    // Darken storm clouds & drift gently
    cloudActors.forEach((c, i) => {
      c.group.position.x = c.baseX + Math.sin(elapsed * 0.25 + i) * 0.65;
      cloudMats[i].color.copy(_cloudMid).lerp(_cloudDark, stormT);
    });

    // Friend B gets visibly wetter (coat darkens, mild shiver) as rain comes down
    wetPerson.coatMat.color.copy(_dryCoat).lerp(_soakedCoat, heavyT);
    wetPerson.coatMat.roughness = THREE.MathUtils.lerp(0.78, 0.24, heavyT);
    wetPerson.group.rotation.z = Math.sin(elapsed * 20) * heavyT * 0.015;
    // Slight shrugging / gesturing animation matching "I'm getting wet!"
    wetPerson.rightArm.rotation.z = 0.42 + Math.sin(elapsed * 3.2) * 0.14;
    wetPerson.leftArm.rotation.z = -0.38 - Math.sin(elapsed * 3.2) * 0.14;

    // Friend A waves gently under the dry shelter asking "Are you getting wet?"
    dryFriend.leftArm.rotation.x = -0.52 + Math.sin(elapsed * 2.4) * 0.16;

    // Splash drops pop off Friend B's head/shoulders
    splashDrops.forEach((d, i) => {
      const cycle = (elapsed * (1.8 + heavyT * 1.4) + i * 0.13) % 1;
      const angle = (i / splashDrops.length) * Math.PI * 2;
      const rad = 0.12 + cycle * 0.36;
      d.position.set(
        Math.cos(angle) * rad,
        0.02 + Math.sin(cycle * Math.PI) * (0.24 + heavyT * 0.15),
        Math.sin(angle) * rad
      );
      const vis = cycle < 0.85 ? 1 - cycle * 0.8 : 0;
      d.scale.setScalar(vis * (0.55 + heavyT * 0.75));
    });
    splashMat.opacity = 0.25 + heavyT * 0.55;

    // Puddle swells with incoming rain & ripples animate faster
    const pScale = THREE.MathUtils.lerp(0.65, 1.18, stormT);
    puddleDisc.scale.set(pScale * 1.25, pScale * 0.78, 1);
    ripples.forEach((r) => {
      const t = (elapsed * (0.85 + heavyT * 0.9) + r.phase) % 1;
      const sc = 0.35 + t * 2.2;
      r.mesh.scale.setScalar(sc);
      r.mat.opacity = (1 - t) * (0.25 + heavyT * 0.5);
    });

    // Wind sways trees harder in heavy rain
    trees.forEach((t, i) => {
      t.rotation.z = Math.sin(elapsed * (1.9 + stormT * 1.6) + i * 1.2) * (0.025 + stormT * 0.065);
    });

    // Animate falling slanted rain streaks (density/speed ramps up smoothly)
    const activeRain = Math.floor(THREE.MathUtils.lerp(130, rainCount, heavyT));
    const slant = THREE.MathUtils.lerp(0.1, 0.28, stormT);
    const len = THREE.MathUtils.lerp(0.45, 0.88, stormT);
    rainMat.opacity = THREE.MathUtils.lerp(0.32, 0.72, stormT);
    rainGeo.setDrawRange(0, activeRain * 2);

    const rAttr = rainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < activeRain; i++) {
      const s = rainSeeds[i];
      let yTop = rAttr.getY(i * 2) - delta * s.speed * THREE.MathUtils.lerp(0.75, 1.25, stormT);
      let xTop = rAttr.getX(i * 2) - delta * slant * 8;
      if (yTop < 0.08) {
        yTop = 8.4 + Math.random() * 1.6;
        xTop = s.x;
      }
      rAttr.setXYZ(i * 2, xTop, yTop, s.z);
      rAttr.setXYZ(i * 2 + 1, xTop - slant, yTop - len, s.z);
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
