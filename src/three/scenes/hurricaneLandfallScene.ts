import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _oceanCalm = new THREE.Color('#1d567a');
const _oceanStorm = new THREE.Color('#123047');
const _skyClear = new THREE.Color('#6b8fa8');
const _skyStorm = new THREE.Color('#2c394a');
const _tempColor = new THREE.Color();

export function buildHurricaneLandfallScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#4b657d', 0.015);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#4b657d');

  const hemi = new THREE.HemisphereLight('#b8d6f0', '#2b3d35', 0.85);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#dcecff', 1.65);
  sunLight.position.set(-10, 18, 10);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#86b0d8', 0.55);
  rimLight.position.set(12, 8, -12);
  root.add(rimLight);

  // --- OCEAN SURFACE (Southwest to Center) ---
  const oceanGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 36, 36));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBasePos = oceanGeo.attributes.position.array.slice() as Float32Array;
  const oceanMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d567a,
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.8,
      clearcoatRoughness: 0.18,
    })
  );
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.receiveShadow = true;
  root.add(ocean);
  ctx.tagVocab(ocean, 'ocean');

  // --- COASTAL LANDMASS (Northeast quadrant: -Z and +X) ---
  const landGroup = new THREE.Group();
  root.add(landGroup);

  const beachMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xcab080, roughness: 0.92 })
  );
  const hillMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x4b7444, roughness: 0.9 })
  );

  // Broad sandy shoreline base extending diagonally into the northeast
  const shoreGeo = ctx.registerGeo(new THREE.CylinderGeometry(11.2, 12.6, 0.72, 28));
  const shore = new THREE.Mesh(shoreGeo, beachMat);
  shore.position.set(6.8, 0.1, -6.4);
  shore.scale.set(1.2, 1, 0.92);
  shore.receiveShadow = true;
  landGroup.add(shore);

  // Green coastal hills layered over the beach
  const hill1 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(8.8, 10.6, 1.0, 26)), hillMat);
  hill1.position.set(8.2, 0.52, -7.8);
  hill1.scale.set(1.18, 1, 0.92);
  hill1.receiveShadow = true;

  const hill2 = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(3.8, 1)), hillMat);
  hill2.position.set(9.8, 0.7, -9.8);
  hill2.scale.set(1.5, 0.48, 1.25);

  const hill3 = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(2.9, 1)), hillMat);
  hill3.position.set(3.2, 0.5, -10.8);
  hill3.scale.set(1.35, 0.4, 1.1);

  landGroup.add(hill1, hill2, hill3);
  ctx.tagVocab(landGroup, 'coastline');

  // --- WHITE FOAM SURGE LINE ON BEACH ---
  const foamRingGeo = ctx.registerGeo(new THREE.RingGeometry(10.6, 11.45, 36));
  foamRingGeo.rotateX(-Math.PI / 2);
  const foamMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  const foam = new THREE.Mesh(foamRingGeo, foamMat);
  foam.position.set(6.8, 0.04, -6.4);
  foam.scale.set(1.22, 1, 0.94);
  root.add(foam);

  // --- COASTAL TOWN (houses + trees bending in the storm!) ---
  const townGroup = new THREE.Group();
  root.add(townGroup);
  const winMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffb84d, emissiveIntensity: 1.4 })
  );
  const roofMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.roofTile, color: 0x9e4234, roughness: 0.8 })
  );
  const wallColors = [0xe8dfd0, 0xd4e2ea, 0xe8d0c4, 0xdfe4d0];
  const houseSpecs: [number, number, number, number, number][] = [
    [2.6, 1.0, -4.4, 0.3, 0],
    [4.4, 1.0, -5.6, -0.2, 1],
    [5.8, 1.0, -3.5, 0.6, 2],
    [7.2, 1.0, -5.4, 0.1, 3],
    [1.6, 1.0, -6.8, -0.4, 1],
  ];
  const houseLights: THREE.Mesh[] = [];
  houseSpecs.forEach(([hx, hy, hz, rot, ci]) => {
    const h = new THREE.Group();
    h.position.set(hx, hy, hz);
    h.rotation.y = rot;
    const body = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(1.15, 0.78, 0.92)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: wallColors[ci], roughness: 0.82 }))
    );
    body.position.y = 0.39;
    const roof = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.92, 0.56, 4)), roofMat);
    roof.position.y = 1.04;
    roof.rotation.y = Math.PI / 4;
    const win = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.28, 0.24, 0.05)), winMat);
    win.position.set(0, 0.42, 0.47);
    houseLights.push(win);
    h.add(body, roof, win);
    addContactShadow(ctx, h, 1.5, 1.3, 0, 0.02, 0, 0.35);
    townGroup.add(h);
  });
  ctx.enableShadows(townGroup, true, true);
  ctx.tagVocab(townGroup, 'coastal_town');

  // Coastal trees near town that sway violently as storm makes landfall
  const trees: THREE.Group[] = [];
  [
    [1.2, 1.0, -5.1, 0.76],
    [3.8, 1.0, -3.4, 0.72],
    [6.6, 1.0, -2.5, 0.8],
    [8.2, 1.0, -4.4, 0.84],
    [4.6, 1.0, -7.2, 0.88],
  ].forEach(([tx, ty, tz, sc]) => {
    const t = buildLeafyTree(ctx, sc, 0x3b6e3c);
    t.position.set(tx, ty, tz);
    root.add(t);
    trees.push(t);
  });

  // --- LIGHTHOUSE ON HEADLAND ---
  const lhGroup = new THREE.Group();
  lhGroup.position.set(0.35, 0.45, -2.35);
  const whiteMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7 }));
  const redMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc93b2e, roughness: 0.65 }));
  const baseTower = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.42, 0.56, 1.1, 14)), whiteMat);
  baseTower.position.y = 0.55;
  const stripe = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.7, 14)), redMat);
  stripe.position.y = 1.45;
  const topTower = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.3, 0.36, 0.7, 14)), whiteMat);
  topTower.position.y = 2.15;
  const lantern = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffd058, emissiveIntensity: 2.2 }))
  );
  lantern.position.y = 2.7;
  const cap = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.34, 0.36, 12)), redMat);
  cap.position.y = 3.08;
  const beam = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(0.85, 4.2, 12, 1, true)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xffe896, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))
  );
  beam.rotation.z = Math.PI / 2;
  beam.position.set(2.1, 2.7, 0);
  const beamPivot = new THREE.Group();
  beamPivot.add(beam);
  lhGroup.add(baseTower, stripe, topTower, lantern, cap, beamPivot);
  ctx.enableShadows(lhGroup, true, false);
  root.add(lhGroup);
  ctx.tagVocab(lhGroup, 'lighthouse');

  // --- FORECAST TRACK (Southwest -> Northeast curving toward landfall!) ---
  const trackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.2, 0.2, 7.6),
    new THREE.Vector3(-4.2, 0.2, 3.8),
    new THREE.Vector3(0.4, 0.2, -0.4),
    new THREE.Vector3(4.2, 1.05, -4.4),
    new THREE.Vector3(7.6, 1.35, -7.8),
  ]);
  const trackGroup = new THREE.Group();
  const trackLineGeo = ctx.registerGeo(new THREE.TubeGeometry(trackCurve, 44, 0.085, 6, false));
  const trackMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xff9f43, transparent: true, opacity: 0.78 })
  );
  trackGroup.add(new THREE.Mesh(trackLineGeo, trackMat));

  // Animated chevron arrows sliding northeast along the forecast track
  const arrowGeo = ctx.registerGeo(new THREE.ConeGeometry(0.28, 0.56, 4));
  arrowGeo.rotateX(Math.PI / 2);
  const arrowMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xffcf70 }));
  const arrows: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = new THREE.Mesh(arrowGeo, arrowMat);
    trackGroup.add(a);
    arrows.push(a);
  }
  root.add(trackGroup);
  ctx.tagVocab(trackGroup, 'forecast_track');

  // --- 3D COMPASS ROSE (highlighting NORTHEAST!) ---
  const compassGroup = new THREE.Group();
  compassGroup.position.set(-7.8, 0.18, -5.8);
  const ringMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x203242, metalness: 0.55, roughness: 0.35 })
  );
  const dialRing = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(1.45, 1.72, 32)), ringMat);
  dialRing.rotation.x = -Math.PI / 2;
  const dialCenter = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.4 }))
  );
  // N / E / S / W spokes
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ang, idx) => {
    const spoke = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.08, 1.4)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xf87171 : 0xbdd0e4, roughness: 0.5 }))
    );
    spoke.position.set(Math.sin(ang) * 0.72, 0.04, -Math.cos(ang) * 0.72);
    spoke.rotation.y = -ang;
    compassGroup.add(spoke);
  });
  // Prominent glowing NE arrow needle pointing straight toward (+X, -Z)!
  const neNeedle = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(0.32, 1.15, 4)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xffa63d, emissive: 0xff7b1c, emissiveIntensity: 1.4 }))
  );
  neNeedle.rotation.order = 'YXZ';
  neNeedle.rotation.x = -Math.PI / 2;
  neNeedle.rotation.y = -Math.PI / 4; // points (+1, 0, -1) = Northeast!
  neNeedle.position.set(0.85, 0.16, -0.85);
  compassGroup.add(dialRing, dialCenter, neNeedle);
  root.add(compassGroup);
  ctx.tagVocab(compassGroup, 'compass');

  // --- ROTATING 3D HURRICANE VORTEX (Eye + Swirling Cloud Arms) ---
  const stormGroup = new THREE.Group();
  root.add(stormGroup);

  const cloudGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const cloudMatOuter = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c6d80, roughness: 0.94 }));
  const cloudMatInner = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xdbe6f2, roughness: 0.9 }));

  const vortexSpin = new THREE.Group();
  stormGroup.add(vortexSpin);

  // Build 4 logarithmic spiral cloud arms around a clear calm central eye
  for (let arm = 0; arm < 4; arm++) {
    const baseAngle = (arm / 4) * Math.PI * 2;
    for (let step = 0; step < 6; step++) {
      const f = step / 5;
      const radius = 0.85 + f * 2.65;
      const angle = baseAngle + f * 1.48;
      const puff = new THREE.Mesh(cloudGeo, step < 2 ? cloudMatInner : cloudMatOuter);
      puff.position.set(Math.cos(angle) * radius, 1.45 + f * 0.45, Math.sin(angle) * radius);
      const sx = 0.58 + f * 0.62;
      puff.scale.set(sx * 1.25, 0.42 + (1 - f) * 0.25, sx);
      puff.rotation.y = -angle;
      vortexSpin.add(puff);
    }
  }

  // Distinct translucent eye-wall ring directly below the clouds
  const eyeRing = new THREE.Mesh(
    ctx.registerGeo(new THREE.RingGeometry(0.68, 0.96, 28)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x9ed4ff, transparent: true, opacity: 0.68, side: THREE.DoubleSide }))
  );
  eyeRing.rotation.x = -Math.PI / 2;
  eyeRing.position.y = 0.24;
  stormGroup.add(eyeRing);

  ctx.tagVocab(stormGroup, 'storm_eye');

  // --- SPEED WIND BANDS TRAILING BEHIND STORM (stretch longer as speed rises 16 -> 25 mph!) ---
  const trailGroup = new THREE.Group();
  const streakMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xcee8ff, transparent: true, opacity: 0.62 })
  );
  const streaks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.05, 1.2)), streakMat);
    s.position.set((i - 2.5) * 0.58, 0.45 + (i % 2) * 0.38, 2.2 + (i % 3) * 0.55);
    trailGroup.add(s);
    streaks.push(s);
  }
  // Orient trail pointing southwest behind storm along NE direction
  trailGroup.rotation.y = Math.PI / 4;
  stormGroup.add(trailGroup);
  ctx.tagVocab(trailGroup, 'speed_trail');

  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  const update = (progress: number, elapsed: number) => {
    // Nonlinear acceleration: storm picks up speed from ~16 mph to 20–25 mph by landfall!
    const accelT = Math.pow(progress, 1.38);
    const landfallT = smoothRange(progress, 0.48, 0.84);

    // Move storm smoothly along southwest -> northeast curve
    trackCurve.getPointAt(Math.min(0.98, Math.max(0.02, accelT)), tmpPos);
    stormGroup.position.set(tmpPos.x, tmpPos.y, tmpPos.z);

    // Spin faster as storm picks up speed!
    const spinSpeed = THREE.MathUtils.lerp(1.4, 3.8, accelT);
    vortexSpin.rotation.y = elapsed * spinSpeed;

    // Stretch trailing speed lines to visualize accelerating pace (16 -> 25 mph)
    const trailScale = THREE.MathUtils.lerp(0.65, 1.85, accelT);
    streaks.forEach((s, i) => {
      s.scale.z = trailScale + Math.sin(elapsed * 6 + i) * 0.18;
      s.position.z = 2.0 + ((elapsed * 3.0 + i * 0.5) % 1.8) * trailScale;
    });
    streakMat.opacity = THREE.MathUtils.lerp(0.32, 0.72, accelT);

    // Slide chevron arrows northeast along the track
    arrows.forEach((a, i) => {
      const u = (elapsed * 0.24 + i / arrows.length) % 0.96;
      trackCurve.getPointAt(u, tmpPos);
      trackCurve.getTangentAt(u, tmpTan);
      a.position.set(tmpPos.x, tmpPos.y + 0.14, tmpPos.z);
      a.lookAt(tmpPos.x + tmpTan.x, tmpPos.y + 0.14 + tmpTan.y, tmpPos.z + tmpTan.z);
    });

    // Darken sky and ocean as storm nears landfall
    _tempColor.copy(_skyClear).lerp(_skyStorm, smoothRange(progress, 0.1, 0.8));
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
    oceanMat.color.copy(_oceanCalm).lerp(_oceanStorm, smoothRange(progress, 0.1, 0.8));

    // Animate ocean wave chop (stronger when storm picks up speed)
    const oAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
    const waveAmp = THREE.MathUtils.lerp(0.08, 0.28, accelT);
    for (let i = 0; i < oAttr.count; i++) {
      const bx = oceanBasePos[i * 3];
      const bz = oceanBasePos[i * 3 + 2];
      const dist = Math.hypot(bx - stormGroup.position.x, bz - stormGroup.position.z);
      const localBoost = Math.max(0.25, 1 - dist / 14);
      const y =
        Math.sin(bx * 0.65 + elapsed * 2.8) * waveAmp * localBoost +
        Math.cos(bz * 0.55 + elapsed * 2.2) * waveAmp * 0.7 * localBoost;
      oAttr.setY(i, y);
    }
    oAttr.needsUpdate = true;

    // Pulse white foam surge against the beach upon landfall
    const surge = 1 + Math.sin(elapsed * 2.6) * 0.025 + landfallT * 0.06;
    foam.scale.set(1.22 * surge, 1, 0.94 * surge);
    foamMat.opacity = 0.35 + landfallT * 0.45;

    // Coastal trees bend harder northeast as landfall hits!
    trees.forEach((t, i) => {
      t.rotation.z = -landfallT * 0.34 + Math.sin(elapsed * (3.2 + landfallT * 2.5) + i) * (0.04 + landfallT * 0.12);
    });

    // Flicker town lights slightly during peak landfall
    houseLights.forEach((w, i) => {
      const m = w.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = landfallT > 0.6 ? (Math.sin(elapsed * 14 + i * 2) > 0.3 ? 1.4 : 0.35) : 1.4;
    });

    // Rotate lighthouse warning beam
    beamPivot.rotation.y = elapsed * 1.65;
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
