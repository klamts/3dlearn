import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

function makeBadge(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  title: string,
  sub: string,
  accent: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(13, 18, 28, 0.92)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    const r = 22;
    const x = 14;
    const y = 14;
    const w = 472;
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
    g.font = 'bold 36px "Plus Jakarta Sans", system-ui, sans-serif';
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
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  const sp = new THREE.Sprite(mat);
  sp.scale.set(3.45, 0.9, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeEscTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 256, 160);
    g.strokeStyle = '#f59e0b';
    g.lineWidth = 8;
    g.strokeRect(8, 8, 240, 144);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 36px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('SPEED', 128, 62);
    g.fillStyle = '#fbbf24';
    g.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('CONTROLLER', 128, 108);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

export function buildEbikeMotorToastScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Dark engineering studio backdrop with warm/cool contrast so glowing coils & current pop!
  const bg = '#151c28';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.02);

  const hemi = new THREE.HemisphereLight('#c4dcf8', '#1e2430', 0.72);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff4de', 1.75);
  keyLight.position.set(10, 15, 11);
  if (!ctx.isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#38bdf8', 0.55);
  rimLight.position.set(-10, 8, -8);
  root.add(rimLight);

  // Ground plane
  const groundMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e2736, roughness: 0.92 }));
  const ground = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(80, 80)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  root.add(ground);

  // --- STEEP HILL RAMP BASE (foreground/left-to-right visual anchor) ---
  const hillGroup = new THREE.Group();
  root.add(hillGroup);

  // Steep slope goes up from left (-X) to right (+X)
  const rampShape = new THREE.Shape();
  rampShape.moveTo(-8.6, 0);
  rampShape.lineTo(8.6, 0);
  rampShape.lineTo(8.6, 3.0);
  rampShape.lineTo(4.5, 2.95);
  rampShape.lineTo(-4.8, 0.2);
  rampShape.lineTo(-8.6, 0.15);
  rampShape.closePath();
  const rampGeo = ctx.registerGeo(
    new THREE.ExtrudeGeometry(rampShape, { depth: 3.2, bevelEnabled: false })
  );
  const rampMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }));
  const hillRamp = new THREE.Mesh(rampGeo, rampMat);
  hillRamp.position.set(0, 0, -4.8);
  hillRamp.receiveShadow = true;
  hillGroup.add(hillRamp);

  // Slope height helper matching ramp top surface from x=-4.8 to x=4.5
  const rampTopY = (x: number): number => {
    const t = THREE.MathUtils.clamp((x + 4.8) / 9.3, 0, 1);
    return 0.2 + t * 2.75;
  };
  const rampAngle = Math.atan2(2.75, 9.3);

  // Dashed yellow uphill lane markings on the ramp
  const dashMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  for (let x = -4.2; x <= 4.0; x += 1.35) {
    const dash = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.75, 0.04, 0.12)), dashMat);
    dash.position.set(x, rampTopY(x) + 0.03, -3.2);
    dash.rotation.z = rampAngle;
    hillGroup.add(dash);
  }
  ctx.tagVocab(hillGroup, 'hill_slope');

  // --- MINIATURE E-SCOOTER / E-BIKE CLIMBING THE HILL ---
  const bikeGroup = new THREE.Group();
  root.add(bikeGroup);
  const tireMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }));
  const bikeFrameMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, metalness: 0.5, roughness: 0.25, clearcoat: 0.85 })
  );
  const wGeo = ctx.registerGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 18));
  const wBack = new THREE.Mesh(wGeo, tireMat);
  wBack.position.set(-0.55, 0.34, 0);
  const wFront = new THREE.Mesh(wGeo, tireMat);
  wFront.position.set(0.55, 0.34, 0);
  const deck = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.15, 0.1, 0.34)), bikeFrameMat);
  deck.position.set(0, 0.34, 0);
  const stem = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.04, 1.0, 8)), bikeFrameMat);
  stem.position.set(0.46, 0.8, 0);
  stem.rotation.z = 0.2;
  const miniBar = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 8)), tireMat);
  miniBar.rotation.x = Math.PI / 2;
  miniBar.position.set(0.36, 1.28, 0);
  bikeGroup.add(wBack, wFront, deck, stem, miniBar);
  ctx.enableShadows(bikeGroup, true, true);
  ctx.tagVocab(bikeGroup, 'hill_slope');

  // --- HERO SPEED CONTROLLER (ESC) ON LEFT FOREGROUND ---
  const escGroup = new THREE.Group();
  escGroup.position.set(-4.9, 0.0, 1.3);
  const escBodyMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.32 })
  );
  const escBox = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.6, 1.35, 1.8)), escBodyMat);
  escBox.position.y = 0.68;
  escGroup.add(escBox);

  // Cooling fins on top of controller
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.12, 0.24, 1.72)), escBodyMat);
    fin.position.set(i * 0.34, 1.44, 0);
    escGroup.add(fin);
  }
  // Label face on front
  const escTex = makeEscTexture(localTextures);
  const escFace = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(2.15, 1.1)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: escTex, roughness: 0.42 }))
  );
  escFace.position.set(0, 0.68, 0.91);
  escGroup.add(escFace);

  // Status LED on ESC corner
  const escLedMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.2,
    })
  );
  const escLed = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.12, 12, 10)), escLedMat);
  escLed.position.set(1.05, 1.25, 0.92);
  escGroup.add(escLed);

  addContactShadow(ctx, escGroup, 3.2, 2.4, 0, 0.02, 0, 0.42);
  ctx.enableShadows(escGroup, true, true);
  root.add(escGroup);
  ctx.tagVocab(escGroup, 'speed_controller');

  // --- HEAVY POWER CABLES FROM ESC -> CUTAWAY MOTOR ---
  const cableCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.6, 0.85, 1.15),
    new THREE.Vector3(-1.4, 0.35, 1.25),
    new THREE.Vector3(0.4, 1.4, 1.25),
    new THREE.Vector3(1.55, 2.15, 1.15),
  ]);
  const cableCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.6, 0.55, 1.55),
    new THREE.Vector3(-1.2, 0.25, 1.65),
    new THREE.Vector3(0.6, 1.1, 1.55),
    new THREE.Vector3(1.65, 1.9, 1.25),
  ]);
  const cableMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
  const cable1 = new THREE.Mesh(ctx.registerGeo(new THREE.TubeGeometry(cableCurve1, 28, 0.09, 8, false)), cableMat);
  const cable2 = new THREE.Mesh(ctx.registerGeo(new THREE.TubeGeometry(cableCurve2, 28, 0.09, 8, false)), cableMat);
  const cablesGroup = new THREE.Group();
  cablesGroup.add(cable1, cable2);
  root.add(cablesGroup);
  ctx.tagVocab(cablesGroup, 'current_surge');

  // Glowing electric current orbs surging from ESC to motor coils!
  const surgeGroup = new THREE.Group();
  root.add(surgeGroup);
  const surgeMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })
  );
  const surgeGeo = ctx.registerGeo(new THREE.SphereGeometry(0.18, 10, 8));
  const orbs: { mesh: THREE.Mesh; offset: number; curve: THREE.CatmullRomCurve3 }[] = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(surgeGeo, surgeMat);
    surgeGroup.add(m);
    orbs.push({ mesh: m, offset: i / 10, curve: i % 2 === 0 ? cableCurve1 : cableCurve2 });
  }
  ctx.tagVocab(surgeGroup, 'current_surge');

  // --- HERO OVERSIZED CUTAWAY BRUSHLESS MOTOR ---
  const motorRoot = new THREE.Group();
  motorRoot.position.set(2.4, 2.75, 1.1);
  root.add(motorRoot);

  // Pedestal mount beneath cutaway motor
  const standMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x263244, metalness: 0.65, roughness: 0.35 }));
  const stand = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.9, 1.2, 1.15, 12)), standMat);
  stand.position.set(0, -2.18, 0);
  motorRoot.add(stand);

  // Translucent outer motor casing so copper coils & rotor read clearly
  const shellMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.72,
      roughness: 0.25,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  const shell = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(2.15, 2.15, 1.35, 32, 1, true)),
    shellMat
  );
  shell.rotation.x = Math.PI / 2;
  const backPlate = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(2.15, 2.15, 0.14, 32)),
    standMat
  );
  backPlate.rotation.x = Math.PI / 2;
  backPlate.position.z = -0.68;
  const motorRim = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(2.15, 0.12, 10, 32)),
    standMat
  );
  motorRim.position.z = 0.68;
  motorRoot.add(shell, backPlate, motorRim);
  ctx.tagVocab(motorRoot, 'motor_housing');

  // 8 Radial Copper Stator Coils ("dump a load of current into the coils")
  const coilsGroup = new THREE.Group();
  motorRoot.add(coilsGroup);
  const coilMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xc26d2a,
      emissive: 0x000000,
      emissiveIntensity: 0,
      metalness: 0.78,
      roughness: 0.3,
    })
  );
  const coreMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 }));
  const coilCount = 8;
  for (let i = 0; i < coilCount; i++) {
    const angle = (i / coilCount) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.z = angle;
    const tooth = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.72, 0.82)), coreMat);
    tooth.position.y = 1.48;
    const winding = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.56, 12)), coilMat);
    winding.position.y = 1.42;
    winding.scale.set(1.1, 1, 1.35);
    holder.add(tooth, winding);
    coilsGroup.add(holder);
  }
  ctx.tagVocab(coilsGroup, 'stator_coils');

  // Spinning Inner Steel Rotor & Shaft
  const rotorGroup = new THREE.Group();
  motorRoot.add(rotorGroup);
  const rotorCore = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.86, 0.86, 0.96, 20)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 }))
  );
  rotorCore.rotation.x = Math.PI / 2;
  const shaft = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.24, 0.24, 1.75, 16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 }))
  );
  shaft.rotation.x = Math.PI / 2;
  rotorGroup.add(rotorCore, shaft);
  // Visual spoke notches so rotor slowdown is crystal clear
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(1.45, 0.12, 1.02)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }))
    );
    bar.rotation.z = (i * Math.PI) / 4;
    rotorGroup.add(bar);
  }
  ctx.tagVocab(rotorGroup, 'motor_rotor');

  // --- SMOKE PLUME RISING FROM TOASTED MOTOR ---
  const smokeGroup = new THREE.Group();
  root.add(smokeGroup);
  const smokeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, transparent: true, opacity: 0.0, roughness: 1.0 })
  );
  const smokeGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(0.55, 1));
  const puffs: { mesh: THREE.Mesh; phase: number; driftX: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(smokeGeo, smokeMat);
    smokeGroup.add(p);
    puffs.push({ mesh: p, phase: i / 9, driftX: (i % 3 - 1) * 0.45 });
  }
  ctx.tagVocab(smokeGroup, 'smoke_plume');

  // --- FLOATING BADGE ABOVE MOTOR ---
  const toastBadge = makeBadge(ctx, localTextures, 'OVERLOAD · TOAST', 'nhồi dòng quá tải cháy cuộn dây', '#ef4444');
  toastBadge.position.set(2.4, 5.75, 1.1);
  root.add(toastBadge);
  ctx.tagVocab(toastBadge, 'toast_badge');

  const tmpPt = new THREE.Vector3();

  const update = (progress: number, elapsed: number) => {
    const overload = smoothRange(progress, 0.25, 0.65);
    const toast = smoothRange(progress, 0.62, 0.92);

    // Move e-scooter uphill along ramp, visibly straining
    const bikeX = THREE.MathUtils.lerp(-4.6, 4.1, progress);
    bikeGroup.position.set(bikeX, rampTopY(bikeX) + 0.02, -3.2);
    bikeGroup.rotation.z = rampAngle;

    // Rotor slows dramatically as hill climb stalls it!
    const spinRate = Math.max(0.35, 9.5 * (1 - overload * 0.72) * (1 - toast * 0.88));
    rotorGroup.rotation.z = -elapsed * spinRate;

    // ESC LED flips green -> amber -> red
    if (toast > 0.3) {
      escLedMat.color.setHex(0xef4444);
      escLedMat.emissive.setHex(0xef4444);
      escLedMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 14) * 0.5;
    } else if (overload > 0.25) {
      escLedMat.color.setHex(0xf59e0b);
      escLedMat.emissive.setHex(0xf59e0b);
      escLedMat.emissiveIntensity = 1.3;
    } else {
      escLedMat.color.setHex(0x10b981);
      escLedMat.emissive.setHex(0x10b981);
      escLedMat.emissiveIntensity = 1.0;
    }

    // Surge orbs dump heavier, faster current into the coils
    const orbSpeed = 0.55 + overload * 1.4;
    const orbScale = 0.6 + overload * 0.95;
    surgeMat.color.setHex(toast > 0.35 ? 0xef4444 : overload > 0.35 ? 0xf97316 : 0x38bdf8);
    orbs.forEach((o) => {
      const t = (elapsed * orbSpeed + o.offset) % 1;
      o.curve.getPointAt(t, tmpPt);
      o.mesh.position.copy(tmpPt);
      o.mesh.scale.setScalar(orbScale * (0.85 + Math.sin(t * Math.PI) * 0.35));
    });

    // Copper stator coils glow bronze -> fiery orange -> toasted red-white!
    coilMat.color.setHex(toast > 0.4 ? 0xef4444 : overload > 0.3 ? 0xf97316 : 0xc26d2a);
    coilMat.emissive.setHex(toast > 0.35 ? 0xdc2626 : overload > 0.2 ? 0xea580c : 0x000000);
    coilMat.emissiveIntensity = overload * 0.8 + toast * (1.25 + Math.sin(elapsed * 10) * 0.25);

    // Smoke puffs billow up when toasted
    smokeMat.opacity = toast * 0.72;
    puffs.forEach((p, idx) => {
      const life = (elapsed * 0.42 + p.phase) % 1;
      p.mesh.position.set(
        2.4 + p.driftX * (0.5 + life * 1.8) + Math.sin(elapsed * 2 + idx) * 0.2,
        4.4 + life * 3.4,
        1.1 + Math.cos(elapsed * 1.5 + idx) * 0.28
      );
      p.mesh.scale.setScalar(0.55 + life * 1.45);
      p.mesh.rotation.set(elapsed * 0.3 + idx, elapsed * 0.2, 0);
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
