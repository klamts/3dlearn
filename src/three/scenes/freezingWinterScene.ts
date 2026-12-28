import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildPineTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _mildSky = new THREE.Color('#7ca3c4');
const _freezingSky = new THREE.Color('#2d4a6e');
const _tempColor = new THREE.Color();
const _warmFluid = new THREE.Color('#f59e0b');
const _coldFluid = new THREE.Color('#38bdf8');
const _skinNormal = new THREE.Color('#e6bc96');
const _skinCold = new THREE.Color('#d4c8d0');

function makeTempBadge(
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

export function buildFreezingWinterScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#4b6e94', 0.02);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#4b6e94');

  const hemi = new THREE.HemisphereLight('#c8e4ff', '#4b627d', 0.88);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight('#dceeff', 1.65);
  keyLight.position.set(-10, 14, 10);
  if (!ctx.isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  const rim = new THREE.DirectionalLight('#93c5fd', 0.6);
  rim.position.set(12, 8, -10);
  root.add(rim);

  // --- SNOWY GROUND & DRIFTS ---
  const snowGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 40, 40));
  snowGeo.rotateX(-Math.PI / 2);
  const sAttr = snowGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sAttr.count; i++) {
    const x = sAttr.getX(i);
    const z = sAttr.getZ(i);
    const d = Math.hypot(x, z);
    const mound =
      Math.sin(x * 0.25) * 0.22 +
      Math.cos(z * 0.22) * 0.18 +
      (d > 8 ? smoothRange(d, 8, 28) * 1.9 : 0);
    sAttr.setY(i, Math.max(0, mound));
  }
  snowGeo.computeVertexNormals();
  const snowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xe6f0fa, roughness: 0.78, metalness: 0.02 })
  );
  const snowGround = new THREE.Mesh(snowGeo, snowMat);
  snowGround.receiveShadow = true;
  root.add(snowGround);
  ctx.tagVocab(snowGround, 'snow');

  // --- COZY WARM WOODEN CABIN (warm amber glow vs icy blue snow!) ---
  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(-4.6, 0.12, -3.2);
  cabinGroup.rotation.y = 0.42;
  const logMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0x6b462b, roughness: 0.88 })
  );
  const cabinBody = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.8, 2.35, 2.9)), logMat);
  cabinBody.position.y = 1.175;
  const roofMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xeaf2fb, roughness: 0.76 }));
  const roofL = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.3, 0.22, 2.05)), roofMat);
  roofL.position.set(0, 2.75, -0.78);
  roofL.rotation.x = 0.48;
  const roofR = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.3, 0.22, 2.05)), roofMat);
  roofR.position.set(0, 2.75, 0.78);
  roofR.rotation.x = -0.48;
  // Warm window + light
  const winGlowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffb347, emissiveIntensity: 1.9 })
  );
  const win = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.15, 0.92, 0.08)), winGlowMat);
  win.position.set(0.85, 1.35, 1.47);
  const door = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.85, 1.65, 0.08)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x452b1b, roughness: 0.8 }))
  );
  door.position.set(-0.85, 0.825, 1.47);
  const chimney = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.55, 1.4, 0.55)), logMat);
  chimney.position.set(-1.1, 3.1, -0.6);
  const cabinWarm = new THREE.PointLight('#ffbd6b', 4.8, 12, 1.4);
  cabinWarm.position.set(0.85, 1.6, 2.8);
  cabinGroup.add(cabinBody, roofL, roofR, win, door, chimney, cabinWarm);
  addContactShadow(ctx, cabinGroup, 4.6, 3.6, 0, 0.02, 0, 0.35);
  ctx.enableShadows(cabinGroup, true, true);
  root.add(cabinGroup);
  ctx.tagVocab(cabinGroup, 'warm_cabin');

  // --- TRAVELER (shivering in deep snow, puffing cold breath!) ---
  const traveler = new THREE.Group();
  traveler.position.set(0.35, 0.08, 0.65);
  traveler.rotation.y = 0.25;
  root.add(traveler);

  const parkaMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe05d4e, roughness: 0.78 }));
  const pantsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6bc96, roughness: 0.72 }));
  const beanieMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.86 }));
  const scarfMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.85 }));

  // Legs
  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.095, 0.08, 0.78, 10)), pantsMat);
    leg.position.set(lx, 0.45, 0);
    traveler.add(leg);
  });

  // Puffy torso & scarf
  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.25, 0.31, 0.82, 12)), parkaMat);
  torso.position.y = 1.18;
  const scarf = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.22, 0.075, 8, 16)), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.56;
  traveler.add(torso, scarf);

  // Arms hugged tight across chest (cold shivering pose!)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.3, 1.44, 0);
  const la = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.56, 8)), parkaMat);
  la.position.y = -0.24;
  leftArm.add(la);
  leftArm.rotation.set(-0.68, 0, -0.45);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.3, 1.44, 0);
  const ra = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.56, 8)), parkaMat);
  ra.position.y = -0.24;
  rightArm.add(ra);
  rightArm.rotation.set(-0.68, 0, 0.45);
  traveler.add(leftArm, rightArm);

  // Head + knit beanie
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.21, 14, 12)), skinMat);
  head.position.y = 1.82;
  const beanie = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    beanieMat
  );
  beanie.position.y = 1.86;
  const pom = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.07, 8, 8)), beanieMat);
  pom.position.y = 2.09;
  traveler.add(head, beanie, pom);

  // Cold breath vapor puff floating from mouth
  const breathMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xeef6ff, transparent: true, opacity: 0.48 })
  );
  const breath = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.11, 8, 8)), breathMat);
  breath.position.set(0, 1.72, 0.3);
  traveler.add(breath);

  addContactShadow(ctx, traveler, 1.0, 1.0, 0, 0.02, 0, 0.35);
  ctx.enableShadows(traveler, true, true);
  ctx.tagVocab(traveler, 'traveler');

  // --- FROZEN FEET (thin sneakers + icy blue frost ring stuck in snow!) ---
  const feetGroup = new THREE.Group();
  feetGroup.position.set(0.35, 0.1, 0.65);
  feetGroup.rotation.y = 0.25;
  const sneakerMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 }));
  const iceMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.62,
      roughness: 0.12,
      clearcoat: 1.0,
    })
  );
  [-0.14, 0.14].forEach((fx) => {
    const shoe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.17, 0.1, 0.3)), sneakerMat);
    shoe.position.set(fx, 0.04, 0.06);
    feetGroup.add(shoe);
  });
  // Expanding icy ring around feet emphasizing "my feet were frozen in the snow"
  const frostRing = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(0.36, 0.56, 22)), iceMat);
  frostRing.rotation.x = -Math.PI / 2;
  frostRing.position.set(0, 0.04, 0.04);
  feetGroup.add(frostRing);
  root.add(feetGroup);
  ctx.tagVocab(feetGroup, 'frozen_feet');

  // --- PROPER WINTER BOOTS (contrasting thick insulated boots placed on a wooden bench!) ---
  const bootsGroup = new THREE.Group();
  bootsGroup.position.set(2.4, 0.12, 0.9);
  bootsGroup.rotation.y = -0.35;
  const benchMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6f4a2d, roughness: 0.85 }));
  const bSeat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.5, 0.08, 0.58)), benchMat);
  bSeat.position.y = 0.45;
  [-0.58, 0.58].forEach((lx) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.45, 0.44)), benchMat);
    leg.position.set(lx, 0.225, 0);
    bootsGroup.add(leg);
  });
  bootsGroup.add(bSeat);

  // Pair of chunky fur-lined winter boots on the bench
  const bootMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.72 }));
  const furMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.96 }));
  const soleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
  [-0.26, 0.24].forEach((bx) => {
    const sole = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.24, 0.08, 0.44)), soleMat);
    sole.position.set(bx, 0.53, 0.05);
    const foot = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.22, 0.18, 0.4)), bootMat);
    foot.position.set(bx, 0.64, 0.04);
    const shaft = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.46, 10)), bootMat);
    shaft.position.set(bx, 0.86, -0.06);
    const fur = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.125, 0.04, 8, 12)), furMat);
    fur.rotation.x = Math.PI / 2;
    fur.position.set(bx, 1.08, -0.06);
    bootsGroup.add(sole, foot, shaft, fur);
  });
  addContactShadow(ctx, bootsGroup, 1.8, 0.9, 0, 0.02, 0, 0.35);
  ctx.enableShadows(bootsGroup, true, true);
  root.add(bootsGroup);
  ctx.tagVocab(bootsGroup, 'proper_boots');

  const lblBoots = makeTempBadge(ctx, localTextures, 'BOOTS', 'ủng chuyên dụng đi tuyết', '#f59e0b');
  lblBoots.position.set(2.4, 2.05, 0.9);
  lblBoots.scale.set(2.55, 0.72, 1);
  root.add(lblBoots);
  ctx.tagVocab(lblBoots, 'proper_boots');

  // --- GIANT OUTDOOR THERMOMETER (plunging to -20°C!) ---
  const thermGroup = new THREE.Group();
  thermGroup.position.set(-1.7, 0.12, -0.2);
  thermGroup.rotation.y = 0.22;

  const board = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.92, 3.3, 0.16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42 }))
  );
  board.position.y = 1.65;
  const post = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }))
  );
  post.position.y = 0.4;
  // Glass tube backing
  const tubeBg = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.11, 2.5, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3 }))
  );
  tubeBg.position.set(0, 1.8, 0.1);
  // Dynamic fluid column (scales downward from warm height to low freezing -20°C!)
  const fluidMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95 })
  );
  const fluidGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.082, 0.082, 1, 10));
  fluidGeo.translate(0, 0.5, 0);
  const fluid = new THREE.Mesh(fluidGeo, fluidMat);
  fluid.position.set(0, 0.72, 0.11);
  const bulb = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.22, 14, 12)), fluidMat);
  bulb.position.set(0, 0.68, 0.11);
  thermGroup.add(post, board, tubeBg, fluid, bulb);
  ctx.enableShadows(thermGroup, true, true);
  root.add(thermGroup);
  ctx.tagVocab(thermGroup, 'thermometer');

  const lblTemp = makeTempBadge(ctx, localTextures, '-20°C', 'nhiệt độ tụt sâu đóng băng', '#38bdf8');
  lblTemp.position.set(-1.7, 3.85, -0.2);
  root.add(lblTemp);
  ctx.tagVocab(lblTemp, 'thermometer');

  // --- SNOW-COVERED PINE TREES ---
  const pinesGroup = new THREE.Group();
  root.add(pinesGroup);
  const pineList: THREE.Group[] = [];
  [
    [4.8, 0.15, -3.6, 1.45],
    [6.6, 0.25, -1.8, 1.25],
    [-6.6, 0.22, 0.4, 1.32],
    [2.6, 0.2, -5.8, 1.52],
    [-1.4, 0.18, -6.4, 1.4],
  ].forEach(([tx, ty, tz, sc]) => {
    const p = buildPineTree(ctx, sc, 0x2a4f44);
    // White snow cap perched atop each pine
    const cap = new THREE.Mesh(
      ctx.registerGeo(new THREE.ConeGeometry(0.68 * sc, 0.8 * sc, 7)),
      roofMat
    );
    cap.position.y = 3.12 * sc;
    p.add(cap);
    p.position.set(tx, ty, tz);
    pinesGroup.add(p);
    pineList.push(p);
  });
  ctx.tagVocab(pinesGroup, 'snow_pines');

  // --- FALLING SNOWFLAKES ---
  const flakeCount = 340;
  const flakePos = new Float32Array(flakeCount * 3);
  const flakeSeeds: { x: number; z: number; speed: number; drift: number }[] = [];
  for (let i = 0; i < flakeCount; i++) {
    const x = (Math.random() - 0.5) * 20;
    const y = Math.random() * 9.5;
    const z = (Math.random() - 0.5) * 16;
    flakePos[i * 3] = x;
    flakePos[i * 3 + 1] = y;
    flakePos[i * 3 + 2] = z;
    flakeSeeds.push({ x, z, speed: 1.0 + Math.random() * 1.4, drift: Math.random() * Math.PI * 2 });
  }
  const flakeGeo = ctx.registerGeo(new THREE.BufferGeometry());
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  const flakeMat = ctx.registerMat(
    new THREE.PointsMaterial({ color: 0xf8fbff, size: 0.16, transparent: true, opacity: 0.85 })
  );
  const snowPoints = new THREE.Points(flakeGeo, flakeMat);
  root.add(snowPoints);

  // Hitbox for clicking snowfall easily
  const snowHit = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(6, 4.5, 2)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.01, depthWrite: false }))
  );
  snowHit.position.set(0.5, 3.6, -1.6);
  root.add(snowHit);
  ctx.tagVocab(snowHit, 'snowfall');

  const update = (progress: number, elapsed: number, delta: number) => {
    const coldT = smoothRange(progress, 0.04, 0.78);

    // Sky shifts from crisp mild winter blue to deep icy -20°C twilight!
    _tempColor.copy(_mildSky).lerp(_freezingSky, coldT);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);

    // Thermometer column drops from warm (+5°C) down to icy (-20°C)!
    fluid.scale.y = THREE.MathUtils.lerp(2.05, 0.34, coldT);
    fluidMat.color.copy(_warmFluid).lerp(_coldFluid, coldT);
    fluidMat.emissive.copy(_warmFluid).lerp(_coldFluid, coldT);

    // Traveler shivers harder & skin turns slightly chilled as temperature plunges
    const shiver = 0.008 + coldT * 0.032;
    traveler.rotation.z = Math.sin(elapsed * 28) * shiver;
    traveler.position.x = 0.35 + Math.sin(elapsed * 32) * (shiver * 0.35);
    skinMat.color.copy(_skinNormal).lerp(_skinCold, coldT * 0.5);

    // Cold visible breath puff expands & fades rhythmically
    const bCycle = (elapsed * 0.65) % 1;
    breath.position.set(Math.sin(elapsed * 2) * 0.05, 1.72 + bCycle * 0.25, 0.28 + bCycle * 0.55);
    breath.scale.setScalar(0.5 + bCycle * 1.4);
    breathMat.opacity = (1 - bCycle) * (0.2 + coldT * 0.45);

    // Frost ring around feet gleams brighter in deep freeze
    iceMat.opacity = 0.25 + coldT * 0.55;
    frostRing.scale.setScalar(0.85 + coldT * 0.35 + Math.sin(elapsed * 2.5) * 0.04);

    // Snow pines sway lightly in winter breeze
    pineList.forEach((p, i) => {
      p.rotation.z = Math.sin(elapsed * 1.4 + i) * (0.015 + coldT * 0.03);
    });

    // Drift falling snowflakes smoothly
    const fAttr = flakeGeo.attributes.position as THREE.BufferAttribute;
    const speedMult = THREE.MathUtils.lerp(0.65, 1.55, coldT);
    for (let i = 0; i < flakeCount; i++) {
      const s = flakeSeeds[i];
      let y = fAttr.getY(i) - delta * s.speed * speedMult;
      if (y < 0.05) y = 9.0 + Math.random() * 1.0;
      const x = s.x + Math.sin(elapsed * 0.9 + s.drift) * 0.45;
      fAttr.setXYZ(i, x, y, s.z);
    }
    fAttr.needsUpdate = true;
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
