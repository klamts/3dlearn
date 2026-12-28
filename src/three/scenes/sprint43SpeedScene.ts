import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  SceneBuildContext,
} from '../helpers';

function makeBadge(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  title: string,
  sub: string,
  accent: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(13, 18, 28, 0.90)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    const r = 22;
    const x = 14;
    const y = 14;
    const w = 452;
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
    g.font = 'bold 40px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(title, 76, 50);

    g.fillStyle = '#cbd5e1';
    g.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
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
  sp.scale.set(3.2, 0.88, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

interface RunnerRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
  wrapMesh?: THREE.Mesh;
}

function buildFootballPlayer(
  ctx: SceneBuildContext,
  jerseyColor: number,
  helmetColor: number,
  withInjuryWrap = false
): RunnerRig {
  const group = new THREE.Group();
  const jerseyMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.65 }));
  const pantsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 }));
  const helmetMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: helmetColor, roughness: 0.22, metalness: 0.35, clearcoat: 0.9 })
  );
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8d5b3e, roughness: 0.7 }));
  const wrapMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 }));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.8, 0);
  const ll = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.088, 0.072, 0.74, 8)), pantsMat);
  ll.position.y = -0.35;
  leftLeg.add(ll);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.8, 0);
  const rl = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.088, 0.072, 0.74, 8)), pantsMat);
  rl.position.y = -0.35;
  rightLeg.add(rl);

  let wrapMesh: THREE.Mesh | undefined;
  if (withInjuryWrap) {
    wrapMesh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.105, 0.1, 0.24, 10)), wrapMat);
    wrapMesh.position.y = -0.34;
    rightLeg.add(wrapMesh);
  }

  const torso = new THREE.Group();
  torso.position.y = 0.82;
  // Wide football shoulder pads silhouette
  const chest = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.58, 0.62, 0.34)), jerseyMat);
  chest.position.y = 0.36;
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.22, 12, 10)), helmetMat);
  head.position.y = 0.92;
  const mask = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.24, 0.1, 0.14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.3 }))
  );
  mask.position.set(0, 0.88, 0.22);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.6, 0);
  const la = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.068, 0.056, 0.5, 8)), skinMat);
  la.position.y = -0.22;
  leftArm.add(la);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 0.6, 0);
  const ra = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.068, 0.056, 0.5, 8)), skinMat);
  ra.position.y = -0.22;
  rightArm.add(ra);

  torso.add(chest, head, mask, leftArm, rightArm);
  torso.rotation.x = 0.26; // explosive sprinter forward lean!
  group.add(leftLeg, rightLeg, torso);
  addContactShadow(ctx, group, 0.95, 0.95, 0, 0.02, 0, 0.38);
  ctx.enableShadows(group, true, true);
  return { group, leftLeg, rightLeg, leftArm, rightArm, torso, wrapMesh };
}

export function buildSprint43SpeedScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#1c2a3a', 0.014);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#1c2a3a');

  const hemi = new THREE.HemisphereLight('#c4dcf8', '#203824', 0.8);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight('#f4f9ff', 1.85);
  keyLight.position.set(-6, 16, 12);
  if (!ctx.isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -15;
    keyLight.shadow.camera.right = 15;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  // --- TURF FOOTBALL FIELD (0 to 40 yards) ---
  const turfGeo = ctx.registerGeo(new THREE.BoxGeometry(22, 0.24, 12.6));
  const turfMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x2f753e, roughness: 0.86 })
  );
  const turf = new THREE.Mesh(turfGeo, turfMat);
  turf.position.set(0, -0.12, 0);
  turf.receiveShadow = true;
  root.add(turf);

  // Alternating mowing stripe planes & crisp white yard lines
  const stripeMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x3b8a4b, transparent: true, opacity: 0.35 })
  );
  const lineMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.2;
    if (i % 2 === 0) {
      const m = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(3.2, 11.4)), stripeMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.008, 0);
      root.add(m);
    }
    const ydLine = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(0.12, 11.4)), lineMat);
    ydLine.rotation.x = -Math.PI / 2;
    ydLine.position.set(x - 1.6, 0.012, 0);
    root.add(ydLine);
  }
  // End line on right
  const endLine = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(0.16, 11.4)), lineMat);
  endLine.rotation.x = -Math.PI / 2;
  endLine.position.set(5.4, 0.014, 0);
  root.add(endLine);
  ctx.tagVocab(turf, 'turf_field');

  // --- STADIUM BLEACHERS & FLOODLIGHTS ---
  const bleacherMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2a3441, roughness: 0.85 }));
  [0, 1, 2].forEach((tier) => {
    const b = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(20, 0.72, 1.15)), bleacherMat);
    b.position.set(0, 0.36 + tier * 0.72, -6.2 - tier * 1.15);
    root.add(b);
  });

  const floodGroup = new THREE.Group();
  const poleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }));
  const lampMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  [-8.2, 8.2].forEach((fx) => {
    const pole = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.14, 0.2, 7.6, 8)), poleMat);
    pole.position.set(fx, 3.8, -5.8);
    const bank = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.1, 0.72, 0.35)), lampMat);
    bank.position.set(fx, 7.6, -5.7);
    const light = new THREE.PointLight('#eef6ff', 3.4, 24, 1.2);
    light.position.set(fx, 7.0, -4.5);
    floodGroup.add(pole, bank, light);
  });
  root.add(floodGroup);
  ctx.tagVocab(floodGroup, 'floodlights');

  // --- SIDELINE MEDICAL / RECOVERY KIT ("injured a lot") ---
  const medGroup = new THREE.Group();
  medGroup.position.set(-6.6, 0, 4.1);
  const medBox = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.15, 0.65, 0.72)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }))
  );
  medBox.position.y = 0.325;
  const crossH = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.14, 0.04)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
  );
  crossH.position.set(0, 0.35, 0.37);
  const crossV = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.42, 0.04)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
  );
  crossV.position.set(0, 0.35, 0.37);
  medGroup.add(medBox, crossH, crossV);
  addContactShadow(ctx, medGroup, 1.45, 1.0, 0, 0.02, 0, 0.36);
  ctx.enableShadows(medGroup, true, true);
  root.add(medGroup);
  ctx.tagVocab(medGroup, 'injury_kit');

  // --- 40-YARD LASER FINISH GATE ("4.3 SPEED") ---
  const gateGroup = new THREE.Group();
  gateGroup.position.set(5.4, 0, 0);
  const gateMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.85 })
  );
  [-3.8, 3.8].forEach((gz) => {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8)), poleMat);
    post.position.set(0, 1.6, gz);
    gateGroup.add(post);
  });
  const arch = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.18, 0.18, 7.8)), gateMat);
  arch.position.set(0, 3.2, 0);
  const laser = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.06, 0.06, 7.6)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 }))
  );
  laser.position.set(0, 1.15, 0);
  gateGroup.add(arch, laser);
  root.add(gateGroup);
  ctx.tagVocab(gateGroup, 'finish_gate');

  const lblSpeed = makeBadge(ctx, localTextures, '4.3s · 40 YD', 'tốc độ chạy nước rút cực nhanh', '#10b981');
  lblSpeed.position.set(5.4, 4.15, 0);
  root.add(lblSpeed);
  ctx.tagVocab(lblSpeed, 'finish_gate');

  // --- PLAYERS: KELEE RINGO (Center lane, Emerald) & 2 FAST RIVALS (Navy, one with leg wrap!) ---
  const hero = buildFootballPlayer(ctx, 0x059669, 0x064e3b, false);
  hero.group.rotation.y = Math.PI / 2;
  hero.group.position.set(-4.8, 0, 0);
  root.add(hero.group);
  ctx.tagVocab(hero.group, 'sprinter');

  const rivalGroup = new THREE.Group();
  root.add(rivalGroup);
  const rival1 = buildFootballPlayer(ctx, 0x2563eb, 0x1e293b, true);
  rival1.group.rotation.y = Math.PI / 2;
  rival1.group.position.set(-4.8, 0, -2.1);
  if (rival1.wrapMesh) {
    ctx.tagVocab(rival1.wrapMesh, 'injury_wrap');
  }

  const rival2 = buildFootballPlayer(ctx, 0x334155, 0x0f172a, false);
  rival2.group.rotation.y = Math.PI / 2;
  rival2.group.position.set(-4.8, 0, 2.1);
  rivalGroup.add(rival1.group, rival2.group);
  ctx.tagVocab(rivalGroup, 'rival_players');

  // --- ELECTRIC SPEED TRAIL STREAKS BEHIND KELEE RINGO ---
  const trailGroup = new THREE.Group();
  root.add(trailGroup);
  const trailMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72 })
  );
  const streaks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.5, 0.06, 0.08)), trailMat);
    trailGroup.add(s);
    streaks.push(s);
  }
  ctx.tagVocab(trailGroup, 'speed_trail');

  const runners = [
    { rig: hero, z: 0, lead: 0.0 },
    { rig: rival1, z: -2.1, lead: -0.25 },
    { rig: rival2, z: 2.1, lead: -0.15 },
  ];

  const update = (progress: number, elapsed: number) => {
    // High-speed 40-yard dash sweep from x = -5.6 to +6.2
    const xBase = THREE.MathUtils.lerp(-5.6, 6.2, progress);
    const freq = 14.5;

    runners.forEach((r, idx) => {
      const px = xBase + r.lead * Math.sin(progress * Math.PI);
      r.rig.group.position.set(px, Math.abs(Math.cos(elapsed * freq + idx * 0.7)) * 0.14, r.z);
      const swing = Math.sin(elapsed * freq + idx * 0.7) * 0.85;
      r.rig.leftLeg.rotation.x = swing;
      r.rig.rightLeg.rotation.x = -swing;
      r.rig.leftArm.rotation.x = -swing * 0.95;
      r.rig.rightArm.rotation.x = swing * 0.95;
    });

    // Trail electric speed lines directly behind Kelee Ringo
    streaks.forEach((s, i) => {
      const lag = 1.0 + ((elapsed * 6 + i * 0.4) % 2.1);
      s.position.set(xBase - lag, 0.55 + (i % 3) * 0.42, (i - 2.5) * 0.18);
      s.scale.x = 0.75 + (i % 2) * 0.55;
    });
    trailMat.opacity = 0.45 + Math.sin(elapsed * 8) * 0.2;

    // Pulse finish gate laser when runners cross near 90%
    const crossed = progress > 0.85;
    laser.visible = !crossed || Math.sin(elapsed * 20) > 0;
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
