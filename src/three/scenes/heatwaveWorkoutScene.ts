import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _mildSky = new THREE.Color('#8bc4e8');
const _hotSky = new THREE.Color('#eda864');
const _sunMild = new THREE.Color('#fff1c8');
const _sunHot = new THREE.Color('#ffb85c');
const _fluidMild = new THREE.Color('#34d399');
const _fluidHot = new THREE.Color('#ef4444');
const _tempColor = new THREE.Color();

function makeHeatBadge(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  title: string,
  sub: string,
  accent: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 460;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(13, 18, 28, 0.90)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    const r = 22;
    const x = 14;
    const y = 14;
    const w = 432;
    const h = 100;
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

    g.fillStyle = accent;
    g.beginPath();
    g.arc(50, 64, 11, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#f8fafc';
    g.font = 'bold 42px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(title, 76, 50);

    g.fillStyle = '#cbd5e1';
    g.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(sub, 76, 88);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  const mat = ctx.registerMat(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  );
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.9, 0.83, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

export function buildHeatwaveWorkoutScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#c8be9c', 0.015);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#c8be9c');

  const hemi = new THREE.HemisphereLight('#fff2d6', '#6b7242', 0.92);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#ffe4b0', 2.2);
  sunLight.position.set(-10, 16, 10);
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

  // --- SUNNY PARK LAWN ---
  const lawnGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 32, 32));
  lawnGeo.rotateX(-Math.PI / 2);
  const lawnMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x7b994c, roughness: 0.92 })
  );
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.receiveShadow = true;
  root.add(lawn);

  // --- TERRACOTTA JOGGING TRACK ---
  const trackMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8523d,
      roughness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const track = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(22, 0.08, 3.6)), trackMat);
  track.position.set(0, 0.04, 0.9);
  track.receiveShadow = true;
  root.add(track);

  // White lane divider stripes
  const laneMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  for (let lx = -9; lx <= 9; lx += 3.0) {
    const stripe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.4, 0.02, 0.1)), laneMat);
    stripe.position.set(lx, 0.085, 0.9);
    root.add(stripe);
  }
  ctx.tagVocab(track, 'running_track');

  // --- BLAZING SUN DISC (grows brighter & hotter overhead!) ---
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-4.6, 6.4, -10.5);
  const sunCoreMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xfff0a0 }));
  const sunCore = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(1.45, 22, 18)), sunCoreMat);
  const sunHaloMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xff9e3d, transparent: true, opacity: 0.35 })
  );
  const sunHalo = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(2.25, 20, 16)), sunHaloMat);
  sunGroup.add(sunHalo, sunCore);
  root.add(sunGroup);
  ctx.tagVocab(sunGroup, 'sun');

  // --- SHADE TREE & PARK BENCH (where tired runner longs to stop!) ---
  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(3.8, 0, -2.5);
  const tree = buildLeafyTree(ctx, 1.55, 0x45753d);
  shadeGroup.add(tree);
  root.add(shadeGroup);
  ctx.tagVocab(shadeGroup, 'shade_tree');

  const benchGroup = new THREE.Group();
  benchGroup.position.set(3.2, 0, -1.65);
  benchGroup.rotation.y = -0.2;
  const woodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0x8b5a34, roughness: 0.8 }));
  const ironMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x262d36, metalness: 0.65, roughness: 0.38 }));
  const seat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.4, 0.09, 0.62)), woodMat);
  seat.position.y = 0.52;
  const back = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.4, 0.42, 0.08)), woodMat);
  back.position.set(0, 0.88, -0.28);
  back.rotation.x = -0.18;
  [-0.95, 0.95].forEach((lx) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.52, 0.5)), ironMat);
    leg.position.set(lx, 0.26, 0);
    benchGroup.add(leg);
  });
  benchGroup.add(seat, back);
  addContactShadow(ctx, benchGroup, 2.8, 1.0, 0, 0.02, 0, 0.36);
  ctx.enableShadows(benchGroup, true, true);
  root.add(benchGroup);

  // --- WATER BOTTLE (resting on bench) ---
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(3.85, 0.57, -1.65);
  const bottleBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.46, 12)),
    ctx.registerMat(
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88, roughness: 0.15, clearcoat: 0.9 })
    )
  );
  bottleBody.position.y = 0.23;
  const cap = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 10)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }))
  );
  cap.position.y = 0.5;
  bottleGroup.add(bottleBody, cap);
  root.add(bottleGroup);
  ctx.tagVocab(bottleGroup, 'water_bottle');

  // --- WORKOUT GEAR (Yoga mat + pair of dumbbells on lawn beside bench) ---
  const gearGroup = new THREE.Group();
  gearGroup.position.set(0.85, 0.03, -1.9);
  const matMesh = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(2.1, 0.05, 0.95)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.88 }))
  );
  matMesh.rotation.y = 0.18;
  const dbMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.5, roughness: 0.55 }));
  [-0.38, 0.38].forEach((ox) => {
    const db = new THREE.Group();
    db.position.set(ox + 0.55, 0.12, 0.12);
    db.rotation.y = ox > 0 ? 0.4 : -0.3;
    const bar = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.36, 8)), dbMat);
    bar.rotation.z = Math.PI / 2;
    const w1 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10)), dbMat);
    w1.rotation.z = Math.PI / 2;
    w1.position.x = -0.17;
    const w2 = w1.clone();
    w2.position.x = 0.17;
    db.add(bar, w1, w2);
    gearGroup.add(db);
  });
  gearGroup.add(matMesh);
  ctx.enableShadows(gearGroup, true, true);
  root.add(gearGroup);
  ctx.tagVocab(gearGroup, 'workout_gear');

  // --- RUNNER (energetic jog -> slowing & wiping brow -> exhausted!) ---
  const runner = new THREE.Group();
  runner.position.set(-2.6, 0.08, 0.9);
  runner.rotation.y = Math.PI / 2; // facing +X down the track
  root.add(runner);

  const shirtMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.78 }));
  const shortsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6bc96, roughness: 0.72 }));
  const bandMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.8 }));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.78, 0);
  const ll = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.068, 0.72, 8)), skinMat);
  ll.position.y = -0.34;
  leftLeg.add(ll);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.78, 0);
  const rl = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.068, 0.72, 8)), skinMat);
  rl.position.y = -0.34;
  rightLeg.add(rl);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.8;
  const shorts = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.28, 0.28)), shortsMat);
  shorts.position.y = 0.04;
  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.64, 10)), shirtMat);
  torso.position.y = 0.44;
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.19, 12, 10)), skinMat);
  head.position.y = 0.96;
  const headband = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.19, 0.032, 6, 16)), bandMat);
  headband.rotation.x = Math.PI / 2;
  headband.position.y = 1.03;

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 0.68, 0);
  const la = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.48, 8)), skinMat);
  la.position.y = -0.22;
  leftArm.add(la);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 0.68, 0);
  const ra = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.48, 8)), skinMat);
  ra.position.y = -0.22;
  rightArm.add(ra);

  // Sweat droplets around forehead when overheated
  const sweatMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0 }));
  const sweats: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sw = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.042, 6, 6)), sweatMat);
    bodyPivot.add(sw);
    sweats.push(sw);
  }

  bodyPivot.add(shorts, torso, head, headband, leftArm, rightArm);
  runner.add(leftLeg, rightLeg, bodyPivot);
  addContactShadow(ctx, runner, 0.9, 0.9, 0, 0.02, 0, 0.36);
  ctx.enableShadows(runner, true, true);
  ctx.tagVocab(runner, 'runner');

  // --- RISING OUTDOOR THERMOMETER (22°C -> 39°C+) ---
  const thermGroup = new THREE.Group();
  thermGroup.position.set(-2.6, 0.06, -1.65);
  thermGroup.rotation.y = 0.28;
  const board = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.92, 3.25, 0.16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 }))
  );
  board.position.y = 1.62;
  const post = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 8)),
    ironMat
  );
  post.position.y = 0.4;
  const fluidMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.95 })
  );
  const fluidGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.085, 0.085, 1, 10));
  fluidGeo.translate(0, 0.5, 0);
  const fluid = new THREE.Mesh(fluidGeo, fluidMat);
  fluid.position.set(0, 0.72, 0.11);
  const bulb = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.22, 14, 12)), fluidMat);
  bulb.position.set(0, 0.68, 0.11);
  thermGroup.add(post, board, fluid, bulb);
  ctx.enableShadows(thermGroup, true, true);
  root.add(thermGroup);
  ctx.tagVocab(thermGroup, 'thermometer');

  const lblTemp = makeHeatBadge(ctx, localTextures, '39°C+', 'thời tiết nóng rực', '#ef4444');
  lblTemp.position.set(-2.6, 3.8, -1.65);
  root.add(lblTemp);
  ctx.tagVocab(lblTemp, 'thermometer');

  // --- SHIMMERING HEAT-WAVE RIBBONS RISING FROM TRACK ---
  const heatGroup = new THREE.Group();
  root.add(heatGroup);
  const waveMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xffa733, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  const waves: { mesh: THREE.Mesh; baseX: number; seed: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const w = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.32, 0.032, 6, 16, Math.PI)), waveMat);
    const bx = -4.2 + i * 1.7;
    w.position.set(bx, 0.5, 1.8);
    w.rotation.z = Math.PI / 2;
    heatGroup.add(w);
    waves.push({ mesh: w, baseX: bx, seed: i * 0.19 });
  }
  ctx.tagVocab(heatGroup, 'heat_waves');

  const update = (progress: number, elapsed: number) => {
    const heatT = smoothRange(progress, 0.06, 0.85);
    const tiredT = smoothRange(progress, 0.36, 0.92);

    // Sky & sunlight shift from pleasant mild morning to hot amber afternoon
    _tempColor.copy(_mildSky).lerp(_hotSky, heatT * 0.88);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
    sunLight.color.copy(_sunMild).lerp(_sunHot, heatT);
    sunLight.intensity = THREE.MathUtils.lerp(1.9, 2.55, heatT);
    sunHalo.scale.setScalar(0.85 + heatT * 0.55 + Math.sin(elapsed * 2.5) * 0.06);
    sunHaloMat.opacity = 0.22 + heatT * 0.3;

    // Thermometer rises from mild green (~22°C) to blazing red (~39°C+)!
    fluid.scale.y = THREE.MathUtils.lerp(0.65, 2.28, heatT);
    fluidMat.color.copy(_fluidMild).lerp(_fluidHot, heatT);
    fluidMat.emissive.copy(_fluidMild).lerp(_fluidHot, heatT);

    // Runner jogs along track, slowing and slumping forward as heat hits!
    const rx = THREE.MathUtils.lerp(-4.6, 2.2, progress);
    const strideSpeed = THREE.MathUtils.lerp(7.5, 1.9, tiredT);
    const strideAmp = THREE.MathUtils.lerp(0.68, 0.12, tiredT);
    const swing = Math.sin(elapsed * strideSpeed) * strideAmp;
    runner.position.x = rx;
    runner.position.y = 0.08 + Math.abs(Math.cos(elapsed * strideSpeed)) * (0.09 * (1 - tiredT));

    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = -swing * 0.9;
    rightArm.rotation.x = swing * 0.9;
    // Tired forward slump
    bodyPivot.rotation.x = THREE.MathUtils.lerp(0.08, 0.42, tiredT);

    // Sweat droplets pop off forehead as runner struggles in heat
    sweatMat.opacity = tiredT * 0.85;
    sweats.forEach((sw, i) => {
      const cy = (elapsed * 1.9 + i * 0.25) % 1;
      const side = i % 2 === 0 ? 1 : -1;
      sw.position.set(side * (0.18 + cy * 0.28), 0.98 + Math.sin(cy * Math.PI) * 0.22, 0.12);
      sw.scale.setScalar((1 - cy) * 0.9 + 0.2);
    });

    // Shimmering heat waves rise gently off hot track
    waveMat.opacity = heatT * 0.45;
    waves.forEach((w) => {
      const cy = (elapsed * 0.8 + w.seed) % 1;
      w.mesh.position.set(w.baseX + Math.sin(elapsed * 3.5 + w.seed * 8) * 0.18, 0.35 + cy * 1.95, 1.6);
      w.mesh.scale.setScalar(0.8 + cy * 0.7);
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
