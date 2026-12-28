import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

function buildFernCluster(ctx: SceneBuildContext, scale = 1, tint = 0x3f7d42): THREE.Group {
  const g = new THREE.Group();
  const mat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: tint, roughness: 0.78, side: THREE.DoubleSide })
  );
  const frondGeo = ctx.registerGeo(new THREE.PlaneGeometry(0.32 * scale, 1.45 * scale, 2, 5));
  const pos = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 0.725 * scale;
    const t = y / (1.45 * scale);
    const widthScale = Math.sin(Math.min(1, t) * Math.PI * 0.92);
    pos.setX(i, pos.getX(i) * (0.35 + widthScale * 0.95));
    pos.setY(i, y);
    pos.setZ(i, t * t * 0.65 * scale); // graceful arch outward
  }
  frondGeo.computeVertexNormals();

  for (let i = 0; i < 7; i++) {
    const frond = new THREE.Mesh(frondGeo, mat);
    frond.rotation.y = (i / 7) * Math.PI * 2;
    frond.rotation.x = 0.42 + (i % 2) * 0.14;
    g.add(frond);
  }
  ctx.enableShadows(g, true, true);
  return g;
}

/** Composite 3D Binturong (bearcat) with tufted ears, cream snout, sturdy paws, and long prehensile tail */
function buildBinturong(ctx: SceneBuildContext): { group: THREE.Group; head: THREE.Group; tail: THREE.Group } {
  const group = new THREE.Group();
  const furDark = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2a2623, roughness: 0.94 }));
  const furHighlight = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x453e38, roughness: 0.92 }));
  const snoutMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcabaa4, roughness: 0.88 }));
  const eyeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.18, metalness: 0.3 }));

  // Shaggy torso
  const body = new THREE.Mesh(ctx.registerGeo(new THREE.CapsuleGeometry(0.36, 0.78, 8, 12)), furDark);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.56, 0);
  group.add(body);

  // Back fur ruff
  const ruff = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(0.32, 1)), furHighlight);
  ruff.scale.set(1.3, 0.82, 0.92);
  ruff.position.set(0.18, 0.68, 0);
  group.add(ruff);

  // Sturdy legs & paws
  const legGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.44, 8));
  [
    [-0.32, -0.22],
    [-0.32, 0.22],
    [0.34, -0.22],
    [0.34, 0.22],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, furDark);
    leg.position.set(lx, 0.22, lz);
    group.add(leg);
  });

  // Head pivot facing +X
  const head = new THREE.Group();
  head.position.set(0.62, 0.72, 0);
  const skull = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.28, 12, 10)), furDark);
  skull.scale.set(1.12, 0.96, 1.0);
  const muzzle = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.14, 10, 8)), snoutMat);
  muzzle.scale.set(1.25, 0.8, 0.9);
  muzzle.position.set(0.24, -0.05, 0);
  const nose = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.055, 8, 8)), eyeMat);
  nose.position.set(0.39, -0.02, 0);
  head.add(skull, muzzle, nose);

  // Eyes & tufted ears
  [-0.14, 0.14].forEach((ez) => {
    const eye = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.036, 8, 8)), eyeMat);
    eye.position.set(0.22, 0.06, ez * 0.95);
    const ear = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.08, 0.18, 6)), furHighlight);
    ear.position.set(-0.02, 0.25, ez * 1.15);
    ear.rotation.z = 0.25;
    ear.rotation.x = ez > 0 ? 0.2 : -0.2;
    head.add(eye, ear);
  });
  group.add(head);

  // Iconic long thick prehensile tail curving gracefully behind (-X)
  const tail = new THREE.Group();
  tail.position.set(-0.56, 0.54, 0);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.52, -0.04, 0.08),
    new THREE.Vector3(-0.98, 0.22, 0.18),
    new THREE.Vector3(-1.18, 0.56, 0.05),
  ]);
  const tailMesh = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(tailCurve, 16, 0.125, 8, false)),
    furDark
  );
  tail.add(tailMesh);
  group.add(tail);

  ctx.enableShadows(group, true, true);
  return { group, head, tail };
}

export function buildBinturongScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#7c9d80', 0.017);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#7c9d80');

  const hemi = new THREE.HemisphereLight('#d6eed6', '#3d3324', 0.92);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#fff0c8', 2.15);
  sunLight.position.set(12, 18, 10);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -15;
    sunLight.shadow.camera.right = 15;
    sunLight.shadow.camera.top = 15;
    sunLight.shadow.camera.bottom = -15;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 45;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#9ed4b8', 0.62);
  rimLight.position.set(-10, 7, -12);
  root.add(rimLight);

  // Extended lush rainforest floor
  const terrainGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 36, 36));
  terrainGeo.rotateX(-Math.PI / 2);
  const tAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tAttr.count; i++) {
    const x = tAttr.getX(i);
    const z = tAttr.getZ(i);
    const dist = Math.hypot(x, z);
    const rise = dist > 9 ? smoothRange(dist, 9, 34) * (2.6 + Math.sin(x * 0.14) * 1.1) : 0;
    tAttr.setY(i, rise);
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrainGeo,
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x5c7a49, roughness: 0.94 }))
  );
  terrain.receiveShadow = true;
  root.add(terrain);

  // --- PARENT FRUIT TREE (left clearing) ---
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-2.9, 0, -1.2);
  root.add(treeGroup);

  const barkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5b4230, roughness: 0.94 }));
  const trunk = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.45, 0.72, 4.4, 10)), barkMat);
  trunk.position.y = 2.2;
  treeGroup.add(trunk);

  // Buttress roots
  for (let i = 0; i < 4; i++) {
    const rootLeg = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.28, 1.35, 1.4)), barkMat);
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    rootLeg.position.set(Math.cos(ang) * 0.65, 0.45, Math.sin(ang) * 0.65);
    rootLeg.rotation.y = -ang + Math.PI / 2;
    rootLeg.rotation.x = 0.4;
    treeGroup.add(rootLeg);
  }

  // Broad canopy group (clickable vocab: canopy)
  const canopyGroup = new THREE.Group();
  const canopyMat1 = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x3f703c, roughness: 0.85 }));
  const canopyMat2 = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x558a48, roughness: 0.8 }));
  const puffGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  [
    [0, 5.0, 0, 2.25],
    [-1.6, 4.5, 0.8, 1.45],
    [1.75, 4.55, 0.7, 1.5],
    [0.2, 4.65, -1.5, 1.48],
    [-0.9, 5.8, -0.4, 1.35],
    [1.1, 5.55, 0.2, 1.25],
  ].forEach(([px, py, pz, r], i) => {
    const p = new THREE.Mesh(puffGeo, i % 2 === 0 ? canopyMat1 : canopyMat2);
    p.position.set(px, py, pz);
    p.scale.set(r * 1.15, r * 0.72, r * 1.05);
    canopyGroup.add(p);
  });
  ctx.enableShadows(canopyGroup, true, true);
  treeGroup.add(canopyGroup);
  ctx.tagVocab(canopyGroup, 'canopy');
  ctx.enableShadows(trunk, true, true);
  addContactShadow(ctx, treeGroup, 6.2, 6.2, 0, 0, 0, 0.42);

  // Bright golden hanging fruits (clickable vocab: fruits)
  const fruitsGroup = new THREE.Group();
  const fruitMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf4a836, roughness: 0.3, clearcoat: 0.6 })
  );
  const fruitGeo = ctx.registerGeo(new THREE.SphereGeometry(0.22, 10, 10));
  const fruitMeshes: THREE.Mesh[] = [];
  [
    [1.3, 3.85, 0.9],
    [1.8, 3.7, 0.4],
    [0.85, 3.9, 1.4],
    [-1.2, 3.75, 1.1],
    [-0.4, 3.8, 1.6],
    [2.1, 3.6, 1.1],
    [1.4, 3.65, -0.7],
  ].forEach(([fx, fy, fz]) => {
    const f = new THREE.Mesh(fruitGeo, fruitMat);
    f.position.set(fx, fy, fz);
    fruitsGroup.add(f);
    fruitMeshes.push(f);
  });
  treeGroup.add(fruitsGroup);
  ctx.tagVocab(fruitsGroup, 'fruits');

  // --- FALLEN MOSSY LOG (bridge for binturong from parent tree toward clearing) ---
  const logGroup = new THREE.Group();
  logGroup.position.set(0.35, 0.45, 0.35);
  logGroup.rotation.y = -0.28;
  const logMesh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.46, 0.56, 6.4, 12)), barkMat);
  logMesh.rotation.z = Math.PI / 2;
  logGroup.add(logMesh);

  const mossMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x568d46, roughness: 0.92 }));
  const mossPatchGeo = ctx.registerGeo(new THREE.SphereGeometry(0.5, 10, 8));
  [-1.6, 0.2, 1.9].forEach((mx) => {
    const mp = new THREE.Mesh(mossPatchGeo, mossMat);
    mp.position.set(mx, 0.36, 0.12);
    mp.scale.set(1.5, 0.32, 0.85);
    logGroup.add(mp);
  });
  ctx.enableShadows(logGroup, true, true);
  addContactShadow(ctx, root, 7.2, 1.8, 0.35, 0, 0.35, 0.4);
  root.add(logGroup);
  ctx.tagVocab(logGroup, 'mossy_log');

  // --- BACKGROUND RAINFOREST TREES & FERNS ---
  const forestGroup = new THREE.Group();
  root.add(forestGroup);
  [
    [-7.8, -4.5, 1.4, 0x3b6938],
    [6.6, -5.2, 1.5, 0x366235],
    [8.8, -1.8, 1.25, 0x457540],
    [-6.6, 3.8, 1.15, 0x4a7b42],
    [1.8, -7.8, 1.6, 0x345e33],
    [5.8, 5.2, 1.05, 0x4e7c44],
  ].forEach(([tx, tz, sc, col]) => {
    const t = buildLeafyTree(ctx, sc, col);
    t.position.set(tx, 0, tz);
    forestGroup.add(t);
  });
  [
    [-1.4, 2.8, 1.1],
    [3.8, -2.5, 1.2],
    [5.2, 2.4, 1.0],
    [-4.8, 1.2, 1.15],
  ].forEach(([fx, fz, sc]) => {
    const fc = buildFernCluster(ctx, sc);
    fc.position.set(fx, 0, fz);
    forestGroup.add(fc);
  });
  ctx.tagVocab(forestGroup, 'rainforest');

  // --- HERO BINTURONG ---
  const binturong = buildBinturong(ctx);
  binturong.group.position.set(-1.6, 0.88, -0.18);
  binturong.group.rotation.y = -0.28;
  root.add(binturong.group);
  ctx.tagVocab(binturong.group, 'binturong');

  // --- WEAK WIND BREEZE RIBBONS (shows wind barely blows!) ---
  const windGroup = new THREE.Group();
  root.add(windGroup);
  const windMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xeff8f0, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
  );
  const windRibbons: { mesh: THREE.Mesh; baseX: number; phase: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1.2, 0.14, 0.18),
      new THREE.Vector3(2.4, -0.06, -0.12),
      new THREE.Vector3(3.4, 0.08, 0.06),
    ]);
    const r = new THREE.Mesh(ctx.registerGeo(new THREE.TubeGeometry(curve, 16, 0.045, 5, false)), windMat);
    r.position.set(-3.2 + i * 0.9, 4.1 + (i % 2) * 0.75, -0.8 + i * 0.55);
    windGroup.add(r);
    windRibbons.push({ mesh: r, baseX: r.position.x, phase: i * 1.4 });
  }
  ctx.tagVocab(windGroup, 'wind');

  // --- DEPOSITED SEEDS & SPROUTING SEEDLINGS ---
  const seedsGroup = new THREE.Group();
  root.add(seedsGroup);
  const seedlingsGroup = new THREE.Group();
  root.add(seedlingsGroup);

  const seedMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7b5632, roughness: 0.78 }));
  const leafSproutMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x67c44b, roughness: 0.65, side: THREE.DoubleSide })
  );
  const stemMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x458e36, roughness: 0.72 }));

  // Two weak-wind seeds drop straight beneath parent tree
  [
    [-2.0, 0.08, 0.25],
    [-2.5, 0.08, 0.85],
  ].forEach(([sx, sy, sz]) => {
    const s = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.11, 8, 8)), seedMat);
    s.position.set(sx, sy, sz);
    seedsGroup.add(s);
  });

  // Distant deposited seed clusters + sprouting seedlings along binturong's path
  const dropSites: [number, number, number][] = [
    [1.4, 0.95, 0.35],
    [2.6, 1.45, 0.55],
    [3.8, 1.85, 0.66],
    [4.4, 0.95, 0.74],
    [2.2, 2.35, 0.8],
    [5.1, 1.9, 0.85],
  ];
  const dynamicDrops: { seedCluster: THREE.Group; seedling: THREE.Group; trigger: number }[] = [];

  dropSites.forEach(([dx, dz, trigger]) => {
    const sc = new THREE.Group();
    sc.position.set(dx, 0.06, dz);
    for (let k = 0; k < 4; k++) {
      const bit = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.085, 7, 7)), seedMat);
      bit.position.set((k - 1.5) * 0.14, 0.02, Math.sin(k * 2.1) * 0.11);
      sc.add(bit);
    }
    seedsGroup.add(sc);

    const sg = new THREE.Group();
    sg.position.set(dx, 0.04, dz);
    const stem = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 6)), stemMat);
    stem.position.y = 0.27;
    const leafGeo = ctx.registerGeo(new THREE.SphereGeometry(0.18, 8, 6));
    const l1 = new THREE.Mesh(leafGeo, leafSproutMat);
    l1.scale.set(1.5, 0.22, 0.75);
    l1.position.set(-0.18, 0.52, 0);
    l1.rotation.z = 0.45;
    const l2 = new THREE.Mesh(leafGeo, leafSproutMat);
    l2.scale.set(1.5, 0.22, 0.75);
    l2.position.set(0.18, 0.54, 0);
    l2.rotation.z = -0.45;
    sg.add(stem, l1, l2);
    seedlingsGroup.add(sg);

    dynamicDrops.push({ seedCluster: sc, seedling: sg, trigger });
  });
  ctx.tagVocab(seedsGroup, 'seeds');
  ctx.tagVocab(seedlingsGroup, 'seedlings');

  const update = (progress: number, elapsed: number) => {
    const walkT = smoothRange(progress, 0.24, 0.78);

    // Binturong eats near tree (0.2 -> 0.35), then climbs along the fallen mossy log & into clearing
    binturong.group.position.x = THREE.MathUtils.lerp(-1.9, 3.35, walkT);
    binturong.group.position.z = THREE.MathUtils.lerp(-0.4, 1.32, walkT);
    const onLog = walkT < 0.78;
    binturong.group.position.y = onLog
      ? 0.88 + Math.sin(elapsed * 8) * (walkT > 0.05 && walkT < 0.98 ? 0.025 : 0)
      : THREE.MathUtils.lerp(0.88, 0.0, smoothRange(walkT, 0.78, 0.96));

    // Eating head bob during phase 2 start
    const eating = progress > 0.24 && progress < 0.45;
    binturong.head.rotation.z = eating ? Math.sin(elapsed * 10) * 0.18 - 0.15 : Math.sin(elapsed * 2) * 0.05;
    binturong.tail.rotation.y = Math.sin(elapsed * 2.6) * 0.22;

    // A couple fruits disappear as binturong eats them
    fruitMeshes.forEach((fm, idx) => {
      fm.visible = !(idx < 3 && progress > 0.3 + idx * 0.06);
    });

    // Weak breeze lines drift slowly
    windRibbons.forEach((wr) => {
      wr.mesh.position.x = wr.baseX + ((elapsed * 0.55 + wr.phase) % 2.4);
      wr.mesh.position.y += Math.sin(elapsed * 1.4 + wr.phase) * 0.002;
    });

    // Deposited seeds appear far & wide, then sprout into green seedlings!
    dynamicDrops.forEach(({ seedCluster, seedling, trigger }) => {
      const seedPop = smoothRange(progress, trigger - 0.14, trigger - 0.05);
      seedCluster.scale.setScalar(Math.max(0.001, seedPop));
      seedCluster.visible = seedPop > 0.01;

      const sproutPop = smoothRange(progress, trigger, trigger + 0.14);
      seedling.scale.setScalar(Math.max(0.001, sproutPop));
      seedling.visible = sproutPop > 0.01;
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
