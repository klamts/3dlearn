import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildPineTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _oceanCalm = new THREE.Color('#184c70');
const _oceanSurge = new THREE.Color('#10283d');
const _skyEdge = new THREE.Color('#3b4f66');
const _skyPeak = new THREE.Color('#232d3d');
const _tempColor = new THREE.Color();

function makeTagSprite(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  title: string,
  subtitleVi: string,
  accentHex: string,
  scaleW = 3.2
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 136;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(13, 18, 28, 0.9)';
    g.strokeStyle = accentHex;
    g.lineWidth = 6;
    const r = 22;
    const x = 14;
    const y = 14;
    const w = 484;
    const h = 104;
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = accentHex;
    g.beginPath();
    g.arc(50, 66, 11, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#f8fafc';
    g.font = 'bold 42px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(title, 76, 52);

    g.fillStyle = '#cbd5e1';
    g.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(subtitleVi, 76, 92);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);

  const mat = ctx.registerMat(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (136 / 512), 1);
  sprite.renderOrder = 22;
  ctx.interactiveMeshes.push(sprite);
  return sprite;
}

export function buildHurricaneTallahasseeScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#35475c', 0.015);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#35475c');

  const hemi = new THREE.HemisphereLight('#a8c8ea', '#26342c', 0.78);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#d8eaff', 1.55);
  sun.position.set(-10, 18, 12);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
  }
  root.add(sun);

  const rim = new THREE.DirectionalLight('#f87171', 0.38);
  rim.position.set(10, 8, -10);
  root.add(rim);

  // --- GULF WATER (South / +Z) ---
  const oceanGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 36, 36));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBase = oceanGeo.attributes.position.array.slice() as Float32Array;
  const oceanMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x184c70,
      roughness: 0.2,
      metalness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    })
  );
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.receiveShadow = true;
  root.add(ocean);
  ctx.tagVocab(ocean, 'gulf_ocean');

  // --- FLORIDA LANDMASS (North / -Z from z = +1.5 inland!) ---
  const landGeo = ctx.registerGeo(new THREE.PlaneGeometry(36, 20, 48, 28));
  landGeo.rotateX(-Math.PI / 2);
  const lPos = landGeo.attributes.position as THREE.BufferAttribute;
  const lCol = new Float32Array(lPos.count * 3);
  const cSand = new THREE.Color('#c8b082');
  const cGreen = new THREE.Color('#3f6b40');
  const cInland = new THREE.Color('#335838');
  const cTmp = new THREE.Color();

  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const z = lPos.getZ(i) - 8.2; // spans z: -18.2 to +1.8
    const coastCurve = 1.4 + Math.sin(x * 0.25) * 0.85;
    const distInland = coastCurve - z;
    let y = -0.5;
    if (distInland > -1.0) {
      if (distInland < 1.2) {
        y = Math.max(-0.25, (distInland / 1.2) * 0.45);
        cTmp.copy(cSand);
      } else {
        const inlandT = smoothRange(distInland, 1.2, 10.0);
        y = 0.45 + inlandT * 1.15 + Math.sin(x * 0.3) * 0.18 * inlandT;
        cTmp.copy(cSand).lerp(cGreen, smoothRange(distInland, 1.2, 2.4)).lerp(cInland, inlandT * 0.55);
      }
    } else {
      cTmp.copy(cSand);
    }
    lPos.setZ(i, z);
    lPos.setY(i, y);
    lCol[i * 3] = cTmp.r;
    lCol[i * 3 + 1] = cTmp.g;
    lCol[i * 3 + 2] = cTmp.b;
  }
  landGeo.setAttribute('color', new THREE.BufferAttribute(lCol, 3));
  landGeo.computeVertexNormals();
  const landMesh = new THREE.Mesh(
    landGeo,
    ctx.registerMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))
  );
  landMesh.receiveShadow = true;
  root.add(landMesh);

  // --- SHORELINE GLOWING LINE & FOAM ---
  const shorePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = -14 + (i / 40) * 28;
    shorePts.push(new THREE.Vector3(x, 0.15, 1.4 + Math.sin(x * 0.25) * 0.85));
  }
  const shoreCurve = new THREE.CatmullRomCurve3(shorePts);
  const shorelineMesh = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(shoreCurve, 56, 0.11, 6, false)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.72 }))
  );
  root.add(shorelineMesh);
  ctx.tagVocab(shorelineMesh, 'shoreline');

  // Animated coral "PUSHES ASHORE →" directional arrow across beach edge
  const ashoreGroup = new THREE.Group();
  const arrowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.0 })
  );
  const aShaft = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.32, 0.12, 3.8)), arrowMat);
  aShaft.position.set(0, 0.42, 1.8);
  const aTip = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.62, 1.05, 4)), arrowMat);
  aTip.rotation.x = -Math.PI / 2;
  aTip.position.set(0, 0.42, -0.35);
  ashoreGroup.add(aShaft, aTip);
  root.add(ashoreGroup);

  const lblAshore = makeTagSprite(ctx, localTextures, 'PUSHES ASHORE', 'tràn mạnh vào đất liền', '#fb923c', 3.45);
  lblAshore.position.set(-4.2, 2.2, 0.8);
  root.add(lblAshore);
  ctx.tagVocab(ashoreGroup, 'ashore_zone');
  ctx.tagVocab(lblAshore, 'ashore_zone');

  // --- INLAND CITY: TALLAHASSEE (State Capitol dome + skyline!) ---
  const cityGroup = new THREE.Group();
  cityGroup.position.set(0, 1.05, -6.2);
  root.add(cityGroup);

  const capitolMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 }));
  const glassMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4f68, metalness: 0.45, roughness: 0.35 })
  );
  const winGlowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffb84d, emissiveIntensity: 1.5 })
  );

  // Florida State Capitol miniature tower + dome
  const capBase = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.4, 0.9, 1.2)), capitolMat);
  capBase.position.y = 0.45;
  const capTower = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.88, 2.45, 0.72)), capitolMat);
  capTower.position.y = 1.65;
  const capDome = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.46, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    capitolMat
  );
  capDome.position.set(0, 0.9, 0.25);
  cityGroup.add(capBase, capTower, capDome);

  // Surrounding mid-rise downtown buildings
  const bldgSpecs: [number, number, number, number, number][] = [
    [-2.2, -0.4, 1.0, 1.65, 0.9],
    [-1.4, 0.9, 0.8, 1.15, 0.78],
    [1.8, -0.3, 1.05, 1.85, 0.85],
    [2.9, 0.7, 0.9, 1.25, 0.8],
    [-3.1, 0.65, 0.85, 1.1, 0.75],
    [0.9, 1.1, 0.78, 0.95, 0.72],
  ];
  const cityLights: THREE.Mesh[] = [];
  bldgSpecs.forEach(([bx, bz, bw, bh, bd]) => {
    const b = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(bw, bh, bd)), glassMat);
    b.position.set(bx, bh / 2, bz);
    const w = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(bw * 0.65, bh * 0.55, 0.04)), winGlowMat);
    w.position.set(bx, bh * 0.55, bz + bd / 2 + 0.02);
    cityLights.push(w);
    cityGroup.add(b, w);
  });
  addContactShadow(ctx, cityGroup, 7.6, 3.8, 0, 0.02, 0.2, 0.42);
  ctx.enableShadows(cityGroup, true, true);
  ctx.tagVocab(cityGroup, 'tallahassee');

  const lblCity = makeTagSprite(ctx, localTextures, 'TALLAHASSEE', 'thủ phủ nội địa (Florida)', '#38bdf8', 3.4);
  lblCity.position.set(0, 4.95, -6.2);
  root.add(lblCity);
  ctx.tagVocab(lblCity, 'tallahassee');

  // --- INLAND PINE FOREST (bending hard in 111+ mph hurricane-force winds!) ---
  const treesGroup = new THREE.Group();
  root.add(treesGroup);
  const pines: THREE.Group[] = [];
  [
    [-5.6, 0.75, -2.5, 0.92],
    [-4.2, 0.82, -3.8, 0.86],
    [-2.4, 0.65, -2.0, 0.88],
    [2.6, 0.68, -2.1, 0.9],
    [4.4, 0.82, -3.2, 0.96],
    [5.8, 0.9, -4.6, 0.94],
    [-5.8, 0.95, -5.4, 1.0],
    [4.8, 1.02, -6.8, 0.92],
    [-3.6, 1.05, -7.2, 0.96],
  ].forEach(([tx, ty, tz, sc]) => {
    const p = buildPineTree(ctx, sc, 0x2d5434);
    p.position.set(tx, ty, tz);
    treesGroup.add(p);
    pines.push(p);
  });
  ctx.tagVocab(treesGroup, 'bending_trees');

  // --- INTENSE MAJOR HURRICANE VORTEX (MAINTAINS FULL 111+ MPH POWER INLAND!) ---
  const stormGroup = new THREE.Group();
  root.add(stormGroup);

  const cloudGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const cloudOuter = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4b596b, roughness: 0.94 }));
  const cloudInner = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6eef6, roughness: 0.88 }));

  const spinPivot = new THREE.Group();
  stormGroup.add(spinPivot);

  for (let arm = 0; arm < 4; arm++) {
    const baseAngle = (arm / 4) * Math.PI * 2;
    for (let s = 0; s < 6; s++) {
      const f = s / 5;
      const r = 0.82 + f * 2.55;
      const ang = baseAngle + f * 1.65;
      const puff = new THREE.Mesh(cloudGeo, s < 2 ? cloudInner : cloudOuter);
      puff.position.set(Math.cos(ang) * r, 1.55 + f * 0.35, Math.sin(ang) * r);
      const sc = 0.62 + f * 0.56;
      puff.scale.set(sc * 1.25, 0.48 + (1 - f) * 0.28, sc);
      puff.rotation.y = -ang;
      spinPivot.add(puff);
    }
  }
  ctx.tagVocab(stormGroup, 'hurricane');

  // Glowing crimson/amber intensity ring showing sustained "MAJOR HURRICANE > 111 MPH"
  const powerRingMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
  );
  const powerRing = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(1.18, 1.52, 32)), powerRingMat);
  powerRing.rotation.x = -Math.PI / 2;
  powerRing.position.y = 0.36;
  stormGroup.add(powerRing);

  const outerPowerRing = new THREE.Mesh(
    ctx.registerGeo(new THREE.RingGeometry(2.65, 2.86, 36)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.5, side: THREE.DoubleSide }))
  );
  outerPowerRing.rotation.x = -Math.PI / 2;
  outerPowerRing.position.y = 0.3;
  stormGroup.add(outerPowerRing);
  ctx.tagVocab(powerRing, 'power_ring');
  ctx.tagVocab(outerPowerRing, 'power_ring');

  // Compact power badge riding above eye wall
  const lblStrength = makeTagSprite(ctx, localTextures, '111+ MPH', 'cường độ siêu bão duy trì', '#ef4444', 3.05);
  lblStrength.position.set(0, 3.65, 0);
  stormGroup.add(lblStrength);
  ctx.tagVocab(lblStrength, 'power_ring');

  // --- HURRICANE-FORCE WIND STREAKS SWEEPING INTO TALLAHASSEE ---
  const windsGroup = new THREE.Group();
  root.add(windsGroup);
  const windMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xbce6ff, transparent: true, opacity: 0.65 })
  );
  const windBars: { mesh: THREE.Mesh; baseX: number; seed: number; y: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const w = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.05, 1.9)), windMat);
    const bx = (i - 5.5) * 0.92;
    const y = 1.15 + (i % 3) * 0.65;
    w.position.set(bx, y, -2.5);
    windsGroup.add(w);
    windBars.push({ mesh: w, baseX: bx, seed: i * 0.21, y });
  }
  ctx.tagVocab(windsGroup, 'hurricane_winds');

  const update = (progress: number, elapsed: number) => {
    // Moves steadily FROM Gulf (+Z = 6.2) -> PUSHES ASHORE (z = 1.4) -> HITS TALLAHASSEE (z = -5.6)
    const moveT = progress;
    const stormZ = THREE.MathUtils.lerp(6.4, -5.0, moveT);
    const stormY = smoothRange(stormZ, 1.4, -2.5) * 0.72; // lifts slightly over inland hills
    const inlandT = smoothRange(progress, 0.35, 0.85);

    stormGroup.position.set(Math.sin(progress * Math.PI) * 0.85, stormY, stormZ);

    // Rapid continuous spin — MAINTAINS full power inland!
    spinPivot.rotation.y = elapsed * 3.8;

    // Power ring pulses fiercely red/orange without shrinking!
    const pulse = 1 + Math.sin(elapsed * 5.2) * 0.08;
    powerRing.scale.setScalar(pulse);
    powerRingMat.opacity = 0.65 + Math.sin(elapsed * 5.2) * 0.22;

    // Animate ocean wave surge
    const oAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < oAttr.count; i++) {
      const bx = oceanBase[i * 3];
      const bz = oceanBase[i * 3 + 2];
      const dist = Math.hypot(bx - stormGroup.position.x, bz - stormGroup.position.z);
      const boost = Math.max(0.35, 1 - dist / 14);
      const y =
        Math.sin(bx * 0.65 + elapsed * 3.2) * 0.26 * boost +
        Math.cos(bz * 0.55 + elapsed * 2.8) * 0.22 * boost;
      oAttr.setY(i, y);
    }
    oAttr.needsUpdate = true;

    // Sky & ocean darken dramatically as storm reaches peak intensity over Tallahassee
    _tempColor.copy(_skyEdge).lerp(_skyPeak, inlandT * 0.75);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
    oceanMat.color.copy(_oceanCalm).lerp(_oceanSurge, inlandT);

    // Animate "PUSHES ASHORE" arrow sliding inland
    const arrowPulse = (elapsed * 1.15) % 1;
    aTip.position.z = 0.8 - arrowPulse * 1.8;
    aShaft.position.z = 2.6 - arrowPulse * 0.9;

    // Hurricane-force wind streaks race ahead straight toward Tallahassee!
    windBars.forEach((b) => {
      const cycle = (elapsed * 2.4 + b.seed) % 1;
      b.mesh.position.set(b.baseX + Math.sin(elapsed * 3 + b.seed * 6) * 0.25, b.y, 1.8 - cycle * 9.8);
      b.mesh.scale.z = 0.8 + inlandT * 0.9;
    });
    windMat.opacity = 0.35 + inlandT * 0.48;

    // Pine trees bend heavily away from the coast as hurricane-force winds strike
    pines.forEach((p, i) => {
      const bend = 0.08 + inlandT * 0.44;
      p.rotation.x = -bend + Math.sin(elapsed * 5.2 + i * 1.1) * (0.04 + inlandT * 0.14);
      p.rotation.z = Math.cos(elapsed * 4.4 + i) * 0.06 * inlandT;
    });

    // Flicker Tallahassee lights under hurricane winds
    cityLights.forEach((w, i) => {
      const m = w.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = inlandT > 0.55 ? (Math.sin(elapsed * 16 + i * 2.1) > 0.2 ? 1.45 : 0.28) : 1.5;
    });
  };

  return {
    root,
    update,
    dispose: () => {
      for (const tex of localTextures) tex.dispose();
      ctx.scene.remove(root);
      ctx.scene.fog = null;
    },
  };
}
