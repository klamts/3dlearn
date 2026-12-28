import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _nightBg = new THREE.Color('#0c1420');
const _flashBg = new THREE.Color('#344e6e');
const _tempColor = new THREE.Color();

export function buildNightStormScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#0e1724', 0.019);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#0e1724');

  // Readable midnight moonlight fill so silhouettes stay sharp even in complete blackout
  const hemi = new THREE.HemisphereLight('#5e7fa8', '#1a2028', 0.62);
  root.add(hemi);

  const moonLight = new THREE.DirectionalLight('#8cb2e0', 0.85);
  moonLight.position.set(-10, 14, -8);
  root.add(moonLight);

  // Lightning flash key light
  const lightningLight = new THREE.DirectionalLight('#dceeff', 0);
  lightningLight.position.set(14, 18, 12);
  if (!ctx.isSoftwareGl) {
    lightningLight.castShadow = true;
    lightningLight.shadow.mapSize.set(1024, 1024);
    lightningLight.shadow.camera.left = -15;
    lightningLight.shadow.camera.right = 15;
    lightningLight.shadow.camera.top = 15;
    lightningLight.shadow.camera.bottom = -15;
    lightningLight.shadow.bias = -0.0005;
  }
  root.add(lightningLight);

  // House & streetlight electric lights (flicker out!)
  const streetLampLight = new THREE.PointLight('#ffca75', 14, 15, 1.5);
  streetLampLight.position.set(2.3, 4.4, 0.25);
  root.add(streetLampLight);

  const porchLight = new THREE.PointLight('#ffd28a', 9, 10, 1.5);
  porchLight.position.set(-1.1, 2.5, -0.35);
  root.add(porchLight);

  const sparkLight = new THREE.PointLight('#a8e1ff', 0, 10, 1.4);
  sparkLight.position.set(4.1, 4.75, -0.35);
  root.add(sparkLight);

  // --- TERRAIN WITH CARVED DRAINAGE DITCHES FLANKING THE ROAD ---
  // Road center along z = 2.1, ditches carved along z = 0.0 and z = 4.2
  const terrainGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 48, 48));
  terrainGeo.rotateX(-Math.PI / 2);
  const tAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tAttr.count; i++) {
    const x = tAttr.getX(i);
    const z = tAttr.getZ(i);
    const ditchBack = Math.exp(-Math.pow((z - 0.1) / 0.85, 2));
    const ditchFront = Math.exp(-Math.pow((z - 4.1) / 0.85, 2));
    const farRise = smoothRange(Math.hypot(x, z), 12, 34) * 2.4;
    const h = 0.18 - (ditchBack + ditchFront) * 0.72 + farRise;
    tAttr.setY(i, h);
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrainGeo,
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        map: ctx.textures.grass,
        color: 0x3b4d3f,
        roughness: 0.92,
      })
    )
  );
  terrain.receiveShadow = true;
  root.add(terrain);

  // --- ASPHALT ROAD (z = 2.1) ---
  const roadMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.asphalt,
      color: 0x4b5563,
      roughness: 0.36, // slick wet asphalt sheen!
      metalness: 0.15,
    })
  );
  const road = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(58, 0.18, 2.7)), roadMat);
  road.position.set(0, 0.14, 2.1);
  road.receiveShadow = true;
  root.add(road);

  const dashMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x9ca3af }));
  const dashGeo = ctx.registerGeo(new THREE.PlaneGeometry(1.2, 0.1));
  dashGeo.rotateX(-Math.PI / 2);
  for (let x = -22; x <= 22; x += 2.8) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.position.set(x, 0.24, 2.1);
    root.add(dash);
  }
  ctx.tagVocab(road, 'road');

  // --- DRAINAGE DITCHES VISUAL MARKER GROUP (clickable vocab: ditch) ---
  const ditchGroup = new THREE.Group();
  root.add(ditchGroup);
  const ditchLinerMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x2b2824, roughness: 0.95 })
  );
  const ditchWaterMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x283d4f,
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.84,
      bumpMap: ctx.textures.waterNormalLike,
      bumpScale: 0.06,
    })
  );

  // Two dark muddy ditch channels on either side of the road
  [0.1, 4.1].forEach((dz) => {
    const liner = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(46, 1.3)), ditchLinerMat);
    liner.rotation.x = -Math.PI / 2;
    liner.position.set(0, -0.45, dz);
    ditchGroup.add(liner);
  });

  // Rising ditch water sheet that swells right UP OVER the asphalt road!
  const floodWaterGeo = ctx.registerGeo(new THREE.PlaneGeometry(54, 6.4, 28, 12));
  floodWaterGeo.rotateX(-Math.PI / 2);
  const floodBase = (floodWaterGeo.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;
  const floodWater = new THREE.Mesh(floodWaterGeo, ditchWaterMat);
  floodWater.position.set(0, -0.25, 2.1);
  floodWater.receiveShadow = true;
  ditchGroup.add(floodWater);
  ctx.tagVocab(ditchGroup, 'ditch');

  // --- SUBURBAN HOUSE WITH ANXIOUS WOMAN & WIND-BATTERED ROOF ---
  const houseGroup = new THREE.Group();
  houseGroup.position.set(-1.1, 0.18, -3.1);
  root.add(houseGroup);
  addContactShadow(ctx, houseGroup, 7.2, 5.2, 0, 0, 0, 0.5);

  const wallMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.plaster, color: 0x9fa8b2, roughness: 0.86 })
  );
  const trimMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x38414a, roughness: 0.7 }));
  const winMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd584,
      emissive: 0xffb347,
      emissiveIntensity: 1.2,
      roughness: 0.18,
    })
  );

  const body = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(5.6, 2.8, 4.1)), wallMat);
  body.position.y = 1.4;
  body.castShadow = true;
  body.receiveShadow = true;
  houseGroup.add(body);

  // Front porch shelter
  const porchDeck = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.6, 0.22, 1.3)), trimMat);
  porchDeck.position.set(0, 0.11, 2.65);
  const porchRoof = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.8, 0.14, 1.5)), trimMat);
  porchRoof.position.set(0, 2.35, 2.7);
  porchRoof.rotation.x = 0.18;
  [-1.15, 1.15].forEach((px) => {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 2.2, 0.14)), trimMat);
    post.position.set(px, 1.2, 3.22);
    houseGroup.add(post);
  });
  houseGroup.add(porchDeck, porchRoof);

  // Glowing front windows & door
  [-1.75, 1.75].forEach((wx) => {
    const w = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(1.1, 0.95)), winMat);
    w.position.set(wx, 1.55, 2.06);
    houseGroup.add(w);
  });
  const door = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.9, 1.85, 0.08)), trimMat);
  door.position.set(0, 1.05, 2.05);
  houseGroup.add(door);

  // Stylized anxious woman standing on the porch looking up at her rattling roof
  const woman = new THREE.Group();
  woman.position.set(-0.2, 0.22, 2.72);
  const coatMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xb8764a, roughness: 0.8 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9b396, roughness: 0.75 }));
  const wTorso = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.24, 0.95, 8)), coatMat);
  wTorso.position.y = 0.62;
  const wHead = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.15, 10, 10)), skinMat);
  wHead.position.y = 1.22;
  const wLegs = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.1, 0.09, 0.35, 8)), trimMat);
  wLegs.position.y = 0.18;
  woman.add(wTorso, wHead, wLegs);
  houseGroup.add(woman);
  ctx.tagVocab(houseGroup, 'storm');

  // --- STORM-BATTERED ROOF & FLYING SHINGLES (clickable vocab: roof) ---
  const roofGroup = new THREE.Group();
  houseGroup.add(roofGroup);
  const roofMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.roofTile, color: 0x6b453b, roughness: 0.72 })
  );
  const frontSlope = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.3, 0.2, 2.85)), roofMat);
  frontSlope.position.set(0, 3.35, 1.1);
  frontSlope.rotation.x = 0.48;
  const backSlope = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.3, 0.2, 2.85)), roofMat);
  backSlope.position.set(0, 3.35, -1.1);
  backSlope.rotation.x = -0.48;
  roofGroup.add(frontSlope, backSlope);

  // Loose rattling & flying shingles swept by fierce wind
  const shingleGeo = ctx.registerGeo(new THREE.BoxGeometry(0.65, 0.06, 0.48));
  const looseShingles: { mesh: THREE.Mesh; start: [number, number, number]; offset: number }[] = [];
  const shingleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7d4234, roughness: 0.78 }));
  [
    [-1.4, 3.6, 0.9],
    [0.8, 3.52, 1.15],
    [1.9, 3.25, 1.65],
    [-0.2, 3.72, 0.6],
  ].forEach(([sx, sy, sz], idx) => {
    const sh = new THREE.Mesh(shingleGeo, shingleMat);
    sh.position.set(sx, sy, sz);
    sh.rotation.x = 0.48;
    roofGroup.add(sh);
    looseShingles.push({ mesh: sh, start: [sx, sy, sz], offset: idx * 0.22 });
  });
  ctx.enableShadows(roofGroup, true, true);
  ctx.tagVocab(roofGroup, 'roof');

  // --- UTILITY POLES, POWER LINES & STREETLIGHT ---
  const powerGroup = new THREE.Group();
  root.add(powerGroup);
  const poleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4d3c2e, roughness: 0.92 }));
  const lineMat = ctx.registerMat(new THREE.LineBasicMaterial({ color: 0x202730 }));

  const poleXs = [-7.2, 4.1, 14.5];
  poleXs.forEach((px) => {
    const pole = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.14, 0.19, 6.2, 8)), poleMat);
    pole.position.set(px, 3.0, -0.55);
    const arm = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.18, 0.18, 2.2)), poleMat);
    arm.position.set(px, 5.45, -0.55);
    powerGroup.add(pole, arm);
  });

  // Sagging power lines between poles
  [-1.25, 0.15].forEach((zOff) => {
    for (let i = 0; i < poleXs.length - 1; i++) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(poleXs[i], 5.45, zOff),
        new THREE.Vector3((poleXs[i] + poleXs[i + 1]) / 2, 4.4, zOff),
        new THREE.Vector3(poleXs[i + 1], 5.45, zOff)
      );
      const pts = curve.getPoints(16);
      const lg = ctx.registerGeo(new THREE.BufferGeometry().setFromPoints(pts));
      powerGroup.add(new THREE.Line(lg, lineMat));
    }
  });
  ctx.tagVocab(powerGroup, 'power_lines');

  // Curved streetlight attached near center pole
  const lampGroup = new THREE.Group();
  lampGroup.position.set(4.1, 0, -0.55);
  const lampArm = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.1, 1.8)), trimMat);
  lampArm.position.set(0, 4.75, 0.88);
  const lampHead = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.32, 0.14, 0.52)), trimMat);
  lampHead.position.set(0, 4.65, 1.65);
  const lampBulbMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd580,
      emissive: 0xffb340,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );
  const lampBulb = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.15, 10, 8)), lampBulbMat);
  lampBulb.position.set(0, 4.55, 1.65);
  lampGroup.add(lampArm, lampHead, lampBulb);
  root.add(lampGroup);
  ctx.tagVocab(lampGroup, 'streetlight');

  // --- BENDING ROADSIDE TREES (wind_trees) ---
  const windTreesGroup = new THREE.Group();
  root.add(windTreesGroup);
  const trees: THREE.Group[] = [];
  [
    [-6.2, -2.2, 1.35],
    [-8.4, 5.4, 1.15],
    [6.6, -2.6, 1.28],
    [9.4, -1.8, 1.1],
  ].forEach(([tx, tz, sc]) => {
    const t = buildLeafyTree(ctx, sc, 0x2f4d36);
    t.position.set(tx, 0.12, tz);
    windTreesGroup.add(t);
    trees.push(t);
  });
  ctx.tagVocab(windTreesGroup, 'wind_trees');

  // --- HEAVY SLANTED STORM RAIN ---
  const rainCount = 340;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 30;
    const ry = Math.random() * 14;
    const rz = (Math.random() - 0.5) * 26;
    rainPos[i * 6] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.52;
    rainPos[i * 6 + 4] = ry - 1.05;
    rainPos[i * 6 + 5] = rz;
  }
  const rainGeo = ctx.registerGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = ctx.registerMat(
    new THREE.LineBasicMaterial({ color: 0xaec8e0, transparent: true, opacity: 0.45 })
  );
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  root.add(rainLines);
  ctx.tagVocab(rainLines, 'rain');

  const update = (progress: number, elapsed: number, delta: number) => {
    const windPower = smoothRange(progress, 0.0, 0.65);
    const overflowT = smoothRange(progress, 0.36, 0.96);

    // Power flickers wildly during 0.05..0.28, then goes OUT completely!
    let powerOn = 1;
    if (progress < 0.28) {
      const flickerWave = Math.sin(elapsed * 26 + progress * 90);
      powerOn = progress > 0.14 && flickerWave < -0.2 ? 0.08 : 0.9;
    } else if (progress < 0.42) {
      // One brief unsettling surge/flicker before dying again ("continues to go out")
      powerOn = Math.sin(elapsed * 42) > 0.85 ? 0.55 : 0.0;
    } else {
      powerOn = 0.0;
    }

    streetLampLight.intensity = 14 * powerOn;
    porchLight.intensity = 9 * powerOn;
    winMat.emissiveIntensity = 1.2 * powerOn;
    lampBulbMat.emissiveIntensity = 1.8 * powerOn;

    // Brief electrical spark right before total blackout
    sparkLight.intensity = progress > 0.2 && progress < 0.3 && Math.sin(elapsed * 48) > 0.55 ? 24 : 0;

    // Periodic dramatic lightning flash across the dark sky
    const flashCycle = (elapsed * 0.45) % 4.0;
    const flash =
      flashCycle > 2.8 && flashCycle < 3.08
        ? Math.sin(((flashCycle - 2.8) / 0.28) * Math.PI) * (0.4 + windPower * 0.6)
        : 0;
    lightningLight.intensity = flash * 3.4;
    _tempColor.copy(_nightBg).lerp(_flashBg, flash * 0.72);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);

    // Trees whip strongly in the storm gusts
    trees.forEach((tree, i) => {
      const gust = Math.sin(elapsed * 2.8 + i * 1.1) * 0.08 + Math.sin(elapsed * 6.2 + i) * 0.03;
      tree.rotation.z = -(0.06 + windPower * 0.14 + gust * (0.5 + windPower));
    });

    // Loose roof shingles rattle and tear away in the wind
    looseShingles.forEach(({ mesh, start, offset }) => {
      const liftT = smoothRange(progress, 0.3 + offset * 0.4, 0.72 + offset * 0.35);
      mesh.position.set(
        start[0] - liftT * 4.2,
        start[1] + Math.sin(liftT * Math.PI) * 1.4 - liftT * 1.2,
        start[2] + liftT * 0.6
      );
      mesh.rotation.z = liftT * 1.6 + Math.sin(elapsed * 22 + offset * 10) * 0.06 * windPower;
      mesh.rotation.x = 0.48 + liftT * 0.9;
    });

    // Drainage ditches swell past their banks and flood UP OVER the asphalt road!
    floodWater.position.y = THREE.MathUtils.lerp(-0.28, 0.33, overflowT);
    const wAttr = floodWaterGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wAttr.count; i++) {
      const bx = floodBase[i * 3];
      const bz = floodBase[i * 3 + 2];
      wAttr.setY(
        i,
        Math.sin(bx * 0.65 + elapsed * 3.1) * 0.04 + Math.cos(bz * 0.9 - elapsed * 2.4) * 0.03
      );
    }
    wAttr.needsUpdate = true;
    ctx.textures.waterNormalLike.offset.x = (elapsed * 0.12) % 1;
    ctx.textures.waterNormalLike.offset.y = (elapsed * 0.06) % 1;

    // Heavy slanted rain animation
    const rAttr = rainGeo.attributes.position as THREE.BufferAttribute;
    const speed = THREE.MathUtils.lerp(18, 28, windPower);
    for (let i = 0; i < rainCount; i++) {
      let ry = rAttr.getY(i * 2) - delta * speed;
      let rx = rAttr.getX(i * 2) - delta * speed * 0.42;
      if (ry < 0.1 || rx < -16) {
        ry = 13.5;
        rx = (Math.random() - 0.3) * 32;
      }
      rAttr.setXYZ(i * 2, rx, ry, rAttr.getZ(i * 2));
      rAttr.setXYZ(i * 2 + 1, rx - 0.52, ry - 1.05, rAttr.getZ(i * 2 + 1));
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
