import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _sunnySky = new THREE.Color('#7ec0e8');
const _overcastSky = new THREE.Color('#687788');
const _sunColor = new THREE.Color('#fff0c8');
const _dimSunColor = new THREE.Color('#bac8d8');
const _cloudBright = new THREE.Color('#f7fafc');
const _cloudDark = new THREE.Color('#586575');
const _tempColor = new THREE.Color();

export function buildCloudUpScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#7ec0e8', 0.015);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#7ec0e8');

  const hemi = new THREE.HemisphereLight('#d4ecff', '#586d48', 0.9);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#fff0c8', 2.25);
  sunLight.position.set(-10, 16, -8);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -14;
    sunLight.shadow.camera.right = 14;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -14;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#bad4f0', 0.65);
  fillLight.position.set(12, 8, 12);
  root.add(fillLight);

  // Extended sunny park lawn fading into rolling hills
  const groundGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 36, 36));
  groundGeo.rotateX(-Math.PI / 2);
  const gAttr = groundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gAttr.count; i++) {
    const x = gAttr.getX(i);
    const z = gAttr.getZ(i);
    const d = Math.hypot(x, z);
    const rise = d > 10 ? smoothRange(d, 10, 36) * (2.6 + Math.sin(x * 0.14) * 1.1 + Math.cos(z * 0.12) * 0.8) : 0;
    gAttr.setY(i, rise);
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(
    groundGeo,
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x709454, roughness: 0.94 }))
  );
  ground.receiveShadow = true;
  root.add(ground);

  // --- VISIBLE AFTERNOON SUN DISC (slowly covered by rolling clouds!) ---
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-5.8, 7.6, -13.5);
  const sunMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xfff3b8, transparent: true, opacity: 1.0 })
  );
  const sunDisc = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(1.4, 20, 16)), sunMat);
  sunGroup.add(sunDisc);
  root.add(sunGroup);
  ctx.tagVocab(sunGroup, 'sun');

  // --- PICNIC BLANKET & WOVEN BASKET ---
  const blanketGroup = new THREE.Group();
  blanketGroup.position.set(1.8, 0.025, 1.6);
  const blanketMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.rug,
      color: 0xf4e8d6,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const blanket = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.4, 0.04, 2.5)), blanketMat);
  blanket.receiveShadow = true;
  blanketGroup.add(blanket);
  root.add(blanketGroup);
  ctx.tagVocab(blanketGroup, 'picnic_blanket');

  const basketGroup = new THREE.Group();
  basketGroup.position.set(1.75, 0.045, 1.5);
  const wickerMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0xc29258, roughness: 0.84 }));
  const bBase = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.86, 0.42, 0.62)), wickerMat);
  bBase.position.y = 0.21;
  const bLid = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.92, 0.09, 0.68)), wickerMat);
  bLid.position.y = 0.45;
  const handleCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.34, 0.46, 0),
    new THREE.Vector3(0, 0.92, 0),
    new THREE.Vector3(0.34, 0.46, 0)
  );
  const bHandle = new THREE.Mesh(ctx.registerGeo(new THREE.TubeGeometry(handleCurve, 12, 0.035, 6, false)), wickerMat);
  // Two bright red apples beside basket
  const appleMat = ctx.registerMat(new THREE.MeshPhysicalMaterial({ color: 0xc93a32, roughness: 0.28, clearcoat: 0.7 }));
  const a1 = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.11, 10, 8)), appleMat);
  a1.position.set(0.72, 0.11, 0.18);
  const a2 = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.1, 10, 8)), appleMat);
  a2.position.set(0.56, 0.1, 0.36);
  basketGroup.add(bBase, bLid, bHandle, a1, a2);
  ctx.enableShadows(basketGroup, true, true);
  addContactShadow(ctx, basketGroup, 1.4, 1.1, 0, 0, 0, 0.35);
  root.add(basketGroup);
  ctx.tagVocab(basketGroup, 'basket');

  // --- BACKYARD CLOTHESLINE WITH FLUTTERING LAUNDRY ---
  const laundryGroup = new THREE.Group();
  laundryGroup.position.set(-2.4, 0, -0.5);
  laundryGroup.rotation.y = 0.24;
  root.add(laundryGroup);

  const postMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6b4c32, roughness: 0.88 }));
  [-2.3, 2.3].forEach((px) => {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 8)), postMat);
    post.position.set(px, 1.4, 0);
    const cross = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.12, 0.1, 0.7)), postMat);
    cross.position.set(px, 2.65, 0);
    laundryGroup.add(post, cross);
  });

  // Slightly sagging rope
  const ropeCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-2.3, 2.55, 0),
    new THREE.Vector3(0, 2.34, 0),
    new THREE.Vector3(2.3, 2.55, 0)
  );
  const ropeGeo = ctx.registerGeo(new THREE.BufferGeometry().setFromPoints(ropeCurve.getPoints(18)));
  laundryGroup.add(new THREE.Line(ropeGeo, ctx.registerMat(new THREE.LineBasicMaterial({ color: 0xd6cfc2 }))));

  // Fluttering garments hanging along the line
  const garments: THREE.Mesh[] = [];
  const garmentSpecs: [number, number, number, number, number][] = [
    [-1.4, 1.98, 0.62, 0.92, 0xe8edf2],
    [-0.5, 1.9, 0.68, 0.96, 0x4b7fa8],
    [0.45, 1.88, 0.72, 1.0, 0xd8a84a],
    [1.38, 1.98, 0.64, 0.86, 0xc95e50],
  ];
  garmentSpecs.forEach(([gx, gy, gw, gh, col]) => {
    const geo = ctx.registerGeo(new THREE.PlaneGeometry(gw, gh, 2, 4));
    // Shift pivot to top edge so clothes swing naturally from the rope!
    geo.translate(0, -gh / 2, 0);
    const mat = ctx.registerMat(
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, side: THREE.DoubleSide })
    );
    const cloth = new THREE.Mesh(geo, mat);
    cloth.position.set(gx, gy + gh / 2, 0);
    laundryGroup.add(cloth);
    garments.push(cloth);
  });
  ctx.enableShadows(laundryGroup, true, true);
  ctx.tagVocab(laundryGroup, 'laundry');

  // --- SHADE TREES ---
  const treesGroup = new THREE.Group();
  root.add(treesGroup);
  const trees: THREE.Group[] = [];
  [
    [-6.8, -3.8, 1.38, 0x4b7a42],
    [6.6, -4.2, 1.45, 0x43703d],
    [8.2, 2.8, 1.15, 0x56844b],
    [-7.6, 3.6, 1.12, 0x4f7d45],
  ].forEach(([tx, tz, sc, col]) => {
    const t = buildLeafyTree(ctx, sc, col);
    t.position.set(tx, 0, tz);
    treesGroup.add(t);
    trees.push(t);
  });
  ctx.tagVocab(treesGroup, 'breeze_trees');

  // --- INVISIBLE SKY TARGET (for clicking "overcast sky") ---
  const skyTarget = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(90, 24)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x7ec0e8, transparent: true, opacity: 0.01, depthWrite: false }))
  );
  skyTarget.position.set(0, 8.5, -18);
  root.add(skyTarget);
  ctx.tagVocab(skyTarget, 'sky');

  // --- GATHERING CLOUDS (grow, roll in, and darken dramatically!) ---
  const cloudsGroup = new THREE.Group();
  root.add(cloudsGroup);
  const cloudGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const cloudActors: {
    group: THREE.Group;
    mat: THREE.MeshStandardMaterial;
    startPos: [number, number, number];
    endPos: [number, number, number];
    startScale: number;
    endScale: number;
  }[] = [];

  const cloudSpecs: {
    startPos: [number, number, number];
    endPos: [number, number, number];
    startScale: number;
    endScale: number;
  }[] = [
    { startPos: [-16, 7.6, -12], endPos: [-4.6, 6.2, -9.2], startScale: 0.9, endScale: 2.35 },
    { startPos: [-12, 8.4, -8], endPos: [0.2, 6.6, -6.5], startScale: 0.75, endScale: 2.45 },
    { startPos: [14, 8.0, -10], endPos: [4.8, 6.4, -8.0], startScale: 0.85, endScale: 2.25 },
    { startPos: [-18, 7.2, -3], endPos: [-6.4, 5.8, -2.5], startScale: 0.65, endScale: 1.95 },
    { startPos: [16, 7.5, -4], endPos: [6.0, 5.9, -2.2], startScale: 0.65, endScale: 1.9 },
    { startPos: [0, 9.2, -16], endPos: [-1.5, 6.9, -3.5], startScale: 0.7, endScale: 2.2 },
  ];

  cloudSpecs.forEach((spec) => {
    const cg = new THREE.Group();
    const mat = ctx.registerMat(
      new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.95, metalness: 0 })
    );
    [
      [0, 0, 0, 1.25],
      [-1.05, -0.18, 0.2, 0.92],
      [1.1, -0.14, -0.15, 0.95],
      [0.32, 0.42, 0.12, 0.78],
      [-0.4, 0.35, -0.18, 0.72],
    ].forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(cloudGeo, mat);
      m.position.set(px, py, pz);
      m.scale.set(r * 1.18, r * 0.62, r * 0.92);
      cg.add(m);
    });
    cg.position.set(...spec.startPos);
    cg.scale.setScalar(spec.startScale);
    cloudsGroup.add(cg);
    cloudActors.push({ group: cg, mat, ...spec });
  });
  ctx.tagVocab(cloudsGroup, 'clouds');

  // Subtle single pre-rain mist specks near 90%+ ("hopefully the rain holds off")
  const dropCount = 32;
  const dropPos = new Float32Array(dropCount * 6);
  for (let i = 0; i < dropCount; i++) {
    const rx = (Math.random() - 0.5) * 18;
    const ry = Math.random() * 8;
    const rz = (Math.random() - 0.5) * 16;
    dropPos[i * 6] = rx;
    dropPos[i * 6 + 1] = ry;
    dropPos[i * 6 + 2] = rz;
    dropPos[i * 6 + 3] = rx - 0.08;
    dropPos[i * 6 + 4] = ry - 0.42;
    dropPos[i * 6 + 5] = rz;
  }
  const dropGeo = ctx.registerGeo(new THREE.BufferGeometry());
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropMat = ctx.registerMat(
    new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.0 })
  );
  const firstDrops = new THREE.LineSegments(dropGeo, dropMat);
  root.add(firstDrops);

  const update = (progress: number, elapsed: number, delta: number) => {
    const cloudT = smoothRange(progress, 0.06, 0.88);
    const sprinkleT = smoothRange(progress, 0.84, 1.0);

    // Move & swell clouds overhead and shift color from bright white to dark storm gray
    cloudActors.forEach((c, i) => {
      c.group.position.set(
        THREE.MathUtils.lerp(c.startPos[0], c.endPos[0], cloudT) + Math.sin(elapsed * 0.4 + i) * 0.25,
        THREE.MathUtils.lerp(c.startPos[1], c.endPos[1], cloudT),
        THREE.MathUtils.lerp(c.startPos[2], c.endPos[2], cloudT)
      );
      c.group.scale.setScalar(THREE.MathUtils.lerp(c.startScale, c.endScale, cloudT));
      c.mat.color.copy(_cloudBright).lerp(_cloudDark, cloudT * 0.9);
    });

    // Sky & sunlight smoothly shift from bright afternoon blue to overcast pre-rain gray
    _tempColor.copy(_sunnySky).lerp(_overcastSky, cloudT);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);

    sunLight.color.copy(_sunColor).lerp(_dimSunColor, cloudT);
    sunLight.intensity = THREE.MathUtils.lerp(2.25, 0.95, cloudT);
    hemi.intensity = THREE.MathUtils.lerp(0.95, 0.65, cloudT);
    sunMat.opacity = 1 - smoothRange(progress, 0.25, 0.72);

    // Breeze gently picks up: laundry flutters & trees sway more
    const breeze = THREE.MathUtils.lerp(0.08, 0.28, cloudT);
    garments.forEach((g, i) => {
      g.rotation.x = breeze + Math.sin(elapsed * (3.2 + cloudT * 3.0) + i * 1.1) * (0.08 + cloudT * 0.14);
    });
    trees.forEach((t, i) => {
      t.rotation.z = Math.sin(elapsed * (1.5 + cloudT * 1.4) + i * 1.3) * (0.015 + cloudT * 0.045);
    });

    // Rain holds off until just a few faint warning drops near 100%
    firstDrops.visible = sprinkleT > 0.05;
    if (firstDrops.visible) {
      dropMat.opacity = sprinkleT * 0.32;
      const dAttr = dropGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dropCount; i++) {
        let yTop = dAttr.getY(i * 2) - delta * 12;
        if (yTop < 0.1) yTop = 6.2;
        dAttr.setY(i * 2, yTop);
        dAttr.setY(i * 2 + 1, yTop - 0.42);
      }
      dAttr.needsUpdate = true;
    }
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
