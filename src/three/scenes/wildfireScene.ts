import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildPineTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _warmSky = new THREE.Color('#d9b08c');
const _smokySky = new THREE.Color('#7c5646');
const _tempColor = new THREE.Color();

export function buildWildfireScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#c99a7a', 0.015);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#d2a482');

  const hemi = new THREE.HemisphereLight('#f6cfb0', '#4f463c', 0.85);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#ffd1a3', 2.0);
  sunLight.position.set(14, 15, 10);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 45;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const fireLight = new THREE.PointLight('#ff6b1a', 3.5, 22, 1.5);
  fireLight.position.set(-5.0, 2.8, -5.0);
  root.add(fireLight);

  // Rolling hillside terrain rising on the -X / -Z ridge
  const terrainHeight = (x: number, z: number) => {
    const ridge = smoothRange(-x - z * 0.65, 2.5, 16) * 4.5;
    const farHills = smoothRange(Math.hypot(x, z), 15, 38) * 3.8;
    const gentle = Math.sin(x * 0.14) * 0.35 + Math.cos(z * 0.14) * 0.35;
    return ridge + farHills + (Math.abs(z - 2.9) < 2.1 ? 0 : gentle);
  };

  const tGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 44, 44));
  tGeo.rotateX(-Math.PI / 2);
  const tAttr = tGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tAttr.count; i++) {
    const x = tAttr.getX(i);
    const z = tAttr.getZ(i);
    tAttr.setY(i, terrainHeight(x, z));
  }
  tGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    tGeo,
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        map: ctx.textures.grass,
        color: 0x8f8a5e,
        roughness: 0.95,
      })
    )
  );
  terrain.receiveShadow = true;
  root.add(terrain);

  // Evacuation road running along z = 2.9
  const roadMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.asphalt,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const road = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(56, 3.4)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(2, 0.08, 2.9);
  road.receiveShadow = true;
  root.add(road);

  // Yellow dashed centerline
  const dashMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xe6c15a }));
  const dashGeo = ctx.registerGeo(new THREE.PlaneGeometry(1.1, 0.14));
  dashGeo.rotateX(-Math.PI / 2);
  for (let x = -18; x <= 22; x += 2.6) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.position.set(x, 0.095, 2.9);
    root.add(dash);
  }

  // Village cottages
  const villageGroup = new THREE.Group();
  root.add(villageGroup);
  const wallMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.plaster, color: 0xf1e8da, roughness: 0.88 }));
  const roofMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.roofTile, roughness: 0.78 }));
  const winGlowMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xffebb8, emissive: 0xf5b858, emissiveIntensity: 0.35 }));
  const doorMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.72 }));

  const buildCottage = (cx: number, cz: number, rotY: number, scale = 1) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.5, 1.7, 2.0)), wallMat);
    base.position.y = 0.85;
    const roof = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(2.15, 1.25, 4)), roofMat);
    roof.position.y = 2.28;
    roof.rotation.y = Math.PI / 4;
    const door = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.45, 0.9, 0.08)), doorMat);
    door.position.set(0, 0.45, 1.01);
    const win1 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.42, 0.08)), winGlowMat);
    win1.position.set(-0.72, 0.95, 1.01);
    const win2 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.42, 0.08)), winGlowMat);
    win2.position.set(0.72, 0.95, 1.01);
    g.add(base, roof, door, win1, win2);
    g.scale.setScalar(scale);
    g.position.set(cx, terrainHeight(cx, cz), cz);
    g.rotation.y = rotY;
    ctx.enableShadows(g, true, true);
    addContactShadow(ctx, g, 3.2, 2.7, 0, 0, 0, 0.4);
    villageGroup.add(g);
  };
  buildCottage(1.6, -1.6, 0.2, 1.0);
  buildCottage(4.5, -2.1, -0.35, 0.88);
  buildCottage(3.6, 0.3, 0.08, 0.78);
  ctx.tagVocab(villageGroup, 'village');

  // Watchtower overlooking the forest ridge
  const towerGroup = new THREE.Group();
  const tx = -0.8;
  const tz = -5.2;
  towerGroup.position.set(tx, terrainHeight(tx, tz), tz);
  const legMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.9 }));
  const legGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 6));
  [
    [-0.65, -0.65],
    [0.65, -0.65],
    [-0.65, 0.65],
    [0.65, 0.65],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 1.75, lz);
    leg.rotation.z = lx > 0 ? 0.1 : -0.1;
    leg.rotation.x = lz > 0 ? -0.1 : 0.1;
    towerGroup.add(leg);
  });
  const cabin = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.4, 1.05, 1.4)), wallMat);
  cabin.position.y = 3.95;
  const deck = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.85, 0.16, 1.85)), legMat);
  deck.position.y = 3.38;
  const tRoof = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(1.55, 0.85, 4)), roofMat);
  tRoof.position.y = 4.9;
  tRoof.rotation.y = Math.PI / 4;
  towerGroup.add(deck, cabin, tRoof);
  ctx.enableShadows(towerGroup, true, true);
  root.add(towerGroup);
  ctx.tagVocab(towerGroup, 'lookout_tower');

  // Pine forest across hillside
  const pineSpecs: [number, number, number][] = [
    [-7.5, -6.2, 1.25],
    [-5.8, -7.8, 1.1],
    [-3.4, -7.2, 1.3],
    [-8.6, -2.5, 1.15],
    [-6.2, -3.5, 1.05],
    [-4.1, -4.1, 1.2],
    [-2.5, -3.2, 0.98],
    [-5.0, -0.8, 1.1],
    [-7.2, 0.5, 1.0],
    [-2.2, -6.4, 1.2],
    [1.8, -6.8, 1.15],
    [5.6, -6.5, 1.28],
    [7.8, -4.8, 1.12],
    [8.2, -1.2, 1.0],
    [-9.5, -5.0, 1.35],
    [-0.5, -8.5, 1.2],
  ];
  pineSpecs.forEach(([px, pz, sc], i) => {
    const p = buildPineTree(ctx, sc, i < 6 ? 0x3b4d38 : 0x2c573c);
    p.position.set(px, terrainHeight(px, pz) - 0.1, pz);
    root.add(p);
  });

  // Composite Fire Truck (with cab, ladder, siren, water jet arc)
  const truckGroup = new THREE.Group();
  truckGroup.position.set(-0.2, 0.08, 1.95);
  truckGroup.rotation.y = 0.28;
  const redMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0xc92a2a, roughness: 0.28, metalness: 0.35, clearcoat: 0.9 })
  );
  const chromeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xdce4ec, metalness: 0.92, roughness: 0.18 }));
  const tireMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.92 }));
  const glassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x90b4d2, roughness: 0.1, metalness: 0.6 }));
  const sirenMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xff5a5a, emissive: 0xff2222, emissiveIntensity: 1.8 })
  );
  const fCab = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.15, 1.25, 1.36)), redMat);
  fCab.position.set(-1.15, 0.9, 0);
  const fBody = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.35, 1.15, 1.36)), redMat);
  fBody.position.set(0.6, 0.86, 0);
  const fStripe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.45, 0.16, 1.39)), chromeMat);
  fStripe.position.set(0.05, 0.72, 0);
  const fWs = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.12, 0.56, 1.16)), glassMat);
  fWs.position.set(-1.7, 1.16, 0);
  const ladder = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.6, 0.14, 0.55)), chromeMat);
  ladder.position.set(0.55, 1.56, 0);
  const siren = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.24, 0.16, 0.76)), sirenMat);
  siren.position.set(-1.1, 1.61, 0);
  truckGroup.add(fCab, fBody, fStripe, fWs, ladder, siren);
  const wGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12));
  [
    [-1.1, -0.68],
    [-1.1, 0.68],
    [1.05, -0.68],
    [1.05, 0.68],
  ].forEach(([wx, wz]) => {
    const t = new THREE.Mesh(wGeo, tireMat);
    t.rotation.x = Math.PI / 2;
    t.position.set(wx, 0.32, wz);
    truckGroup.add(t);
  });
  // Water spray arc
  const sprayCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.3, 1.65, 0),
    new THREE.Vector3(-2.6, 3.6, -2.5),
    new THREE.Vector3(-4.5, 1.2, -5.2)
  );
  const sprayGeo = ctx.registerGeo(new THREE.TubeGeometry(sprayCurve, 18, 0.1, 7, false));
  const sprayMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xcbe8ff, transparent: true, opacity: 0.68 })
  );
  const waterSpray = new THREE.Mesh(sprayGeo, sprayMat);
  truckGroup.add(waterSpray);
  ctx.enableShadows(truckGroup, true, true);
  addContactShadow(ctx, truckGroup, 4.4, 2.2, 0, 0, 0, 0.48);
  root.add(truckGroup);
  ctx.tagVocab(truckGroup, 'fire_truck');

  // Evacuation Bus moving along road as wildfire advances
  const busGroup = new THREE.Group();
  busGroup.position.set(2.2, 0.08, 3.55);
  const busBodyMat = ctx.registerMat(new THREE.MeshPhysicalMaterial({ color: 0xe6b44c, roughness: 0.34, clearcoat: 0.7 }));
  const busHull = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.8, 1.28, 1.28)), busBodyMat);
  busHull.position.y = 0.92;
  const busWin = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.35, 0.48, 1.31)), glassMat);
  busWin.position.set(0.08, 1.12, 0);
  const busRoof = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(3.75, 0.14, 1.2)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.5 }))
  );
  busRoof.position.y = 1.62;
  busGroup.add(busHull, busWin, busRoof);
  [
    [-1.2, -0.62],
    [-1.2, 0.62],
    [1.2, -0.62],
    [1.2, 0.62],
  ].forEach(([wx, wz]) => {
    const t = new THREE.Mesh(wGeo, tireMat);
    t.rotation.x = Math.PI / 2;
    t.position.set(wx, 0.32, wz);
    busGroup.add(t);
  });
  ctx.enableShadows(busGroup, true, true);
  addContactShadow(ctx, busGroup, 4.6, 2.0, 0, 0, 0, 0.45);
  root.add(busGroup);
  ctx.tagVocab(busGroup, 'evacuation_bus');

  // --- WILDFIRE FLAMES & SMOKE PLUMES ---
  const fireGroup = new THREE.Group();
  root.add(fireGroup);
  const flameOuterMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.9 })
  );
  const flameInnerMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.95 })
  );
  const flameGeo = ctx.registerGeo(new THREE.ConeGeometry(0.65, 2.2, 7));
  const flames: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
  [
    [-6.6, -5.2],
    [-5.5, -4.6],
    [-4.8, -5.8],
    [-7.4, -3.6],
    [-4.2, -3.8],
    [-6.0, -2.5],
    [-3.6, -5.2],
  ].forEach(([fx, fz], i) => {
    const fg = new THREE.Group();
    const outer = new THREE.Mesh(flameGeo, flameOuterMat);
    outer.position.y = 1.05;
    const inner = new THREE.Mesh(flameGeo, flameInnerMat);
    inner.scale.set(0.58, 0.68, 0.58);
    inner.position.y = 0.72;
    fg.add(outer, inner);
    fg.position.set(fx, terrainHeight(fx, fz), fz);
    fireGroup.add(fg);
    flames.push({ mesh: fg, baseX: fx, baseZ: fz, phase: i * 1.1 });
  });
  ctx.tagVocab(fireGroup, 'wildfire');

  // Smoke plumes rising from fire line
  const smokeGroup = new THREE.Group();
  root.add(smokeGroup);
  const smokeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x4b4642, transparent: true, opacity: 0.62, roughness: 1.0 })
  );
  const smokeGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const smokePuffs: { mesh: THREE.Mesh; offset: number; bx: number; bz: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const bx = -7.2 + (i % 4) * 1.25;
    const bz = -6.0 + Math.floor(i / 4) * 1.1;
    const m = new THREE.Mesh(smokeGeo, smokeMat);
    smokeGroup.add(m);
    smokePuffs.push({ mesh: m, offset: i * 0.23, bx, bz });
  }
  ctx.tagVocab(smokeGroup, 'smoke');

  const update = (progress: number, elapsed: number) => {
    const fireAdvance = smoothRange(progress, 0, 0.85);
    const evacProgress = smoothRange(progress, 0.15, 0.92);

    // Move wildfire subtly closer toward the valley
    fireGroup.position.set(fireAdvance * 1.5, 0, fireAdvance * 1.45);
    flames.forEach((f) => {
      const flicker = 0.78 + Math.sin(elapsed * 9 + f.phase) * 0.18 + Math.sin(elapsed * 15 + f.phase) * 0.08;
      const scaleGrow = THREE.MathUtils.lerp(0.65, 1.35, fireAdvance);
      f.mesh.scale.set(scaleGrow * 0.95, scaleGrow * flicker, scaleGrow * 0.95);
      f.mesh.rotation.y = elapsed * 0.5 + f.phase;
    });

    fireLight.position.set(-5.0 + fireAdvance * 1.5, 2.8, -4.8 + fireAdvance * 1.45);
    fireLight.intensity = 2.4 + Math.sin(elapsed * 12) * 0.65 + fireAdvance * 2.2;

    // Siren pulsing on fire truck
    sirenMat.emissiveIntensity = Math.sin(elapsed * 14) > 0 ? 2.8 : 0.35;
    waterSpray.visible = progress > 0.28;
    sprayMat.opacity = 0.45 + Math.sin(elapsed * 10) * 0.18;

    // Evacuation bus moves cleanly down the road away from the ridge
    busGroup.position.x = THREE.MathUtils.lerp(-0.4, 9.2, evacProgress);

    // Rising billowing smoke puffs
    smokePuffs.forEach((s) => {
      const cycle = ((elapsed * 0.2 + s.offset) % 1);
      s.mesh.position.set(
        s.bx + fireAdvance * 1.4 + cycle * 2.8,
        2.6 + cycle * 7.0,
        s.bz + fireAdvance * 1.2 + Math.sin(elapsed + s.offset * 6) * 0.4
      );
      const sc = 0.75 + cycle * 1.65;
      s.mesh.scale.set(sc, sc * 0.78, sc);
    });

    // Warm smoky atmosphere transition
    _tempColor.copy(_warmSky).lerp(_smokySky, fireAdvance * 0.7);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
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
