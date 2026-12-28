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
    g.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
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
  sp.scale.set(2.9, 0.76, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeBannerTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#1e1b4b';
    g.fillRect(0, 0, 768, 128);
    g.strokeStyle = '#fbbf24';
    g.lineWidth = 8;
    g.strokeRect(8, 8, 752, 112);

    g.fillStyle = '#fde68a';
    g.font = 'bold 58px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SURPRISE BIRTHDAY!', 384, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function buildChocolateCake(ctx: SceneBuildContext): {
  group: THREE.Group;
  flames: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const plateMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.08 })
  );
  const chocoMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x4b2615, roughness: 0.62 })
  );
  const ganacheMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0x2d140a, roughness: 0.2, clearcoat: 0.85 })
  );
  const creamMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
  );
  const berryMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
  );

  // Cake stand & plate
  const foot = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.44, 0.2, 16)), plateMat);
  foot.position.y = 0.1;
  const plate = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.95, 0.88, 0.08, 24)), plateMat);
  plate.position.y = 0.24;
  group.add(foot, plate);

  // Two chocolate tiers
  const tier1 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.76, 0.78, 0.46, 24)), chocoMat);
  tier1.position.y = 0.51;
  const drip1 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.78, 0.78, 0.1, 24)), ganacheMat);
  drip1.position.y = 0.71;
  const tier2 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.52, 0.54, 0.36, 20)), chocoMat);
  tier2.position.y = 0.92;
  const drip2 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.09, 20)), ganacheMat);
  drip2.position.y = 1.08;
  group.add(tier1, drip1, tier2, drip2);

  // Cream rosettes & strawberries ring
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cream = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.08, 8, 8)), creamMat);
    cream.position.set(Math.cos(a) * 0.4, 1.14, Math.sin(a) * 0.4);
    const berry = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.065, 0.12, 8)), berryMat);
    berry.position.set(Math.cos(a + 0.52) * 0.64, 0.79, Math.sin(a + 0.52) * 0.64);
    group.add(cream, berry);
  }

  // 3 Birthday Candles with flickering flames
  const candleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }));
  const flameMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  const flames: THREE.Mesh[] = [];
  [-0.18, 0, 0.18].forEach((cx) => {
    const stick = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 8)), candleMat);
    stick.position.set(cx, 1.26, 0);
    const flame = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.045, 0.12, 8)), flameMat);
    flame.position.set(cx, 1.46, 0);
    group.add(stick, flame);
    flames.push(flame);
  });

  ctx.enableShadows(group, true, true);
  return { group, flames };
}

export function buildSurprisePartyChargeScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Cozy warm evening party interior
  const bg = '#272033';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.016);

  const hemi = new THREE.HemisphereLight('#fef3c7', '#3b2b4a', 0.8);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff2d6', 1.75);
  keyLight.position.set(6, 14, 11);
  if (!ctx.isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  // Warm overhead party glow over the center cake table
  const cakeGlow = new THREE.PointLight('#fbbf24', 2.8, 12, 1.3);
  cakeGlow.position.set(0, 3.8, 0.4);
  root.add(cakeGlow);

  // --- ROOM FLOOR, RUG & WALLS ---
  const floorMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.78 }));
  const floor = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(16, 0.2, 11)), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  root.add(floor);

  const wallMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x3b314c, roughness: 0.92 }));
  const backWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(16, 6.2, 0.24)), wallMat);
  backWall.position.set(0, 3.1, -4.4);
  backWall.receiveShadow = true;
  root.add(backWall);

  // --- "SURPRISE BIRTHDAY!" BANNER + STRING LIGHTS ---
  const bannerGroup = new THREE.Group();
  const bannerTex = makeBannerTexture(localTextures);
  const bannerBoard = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(6.8, 1.15, 0.1)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 }))
  );
  bannerBoard.position.set(0, 4.35, -4.18);
  bannerGroup.add(bannerBoard);

  // Decorative triangular bunting flags along back wall
  const flagColors = [0xf43f5e, 0xfbbf24, 0x38bdf8, 0x10b981, 0xa855f7];
  const flagGeo = ctx.registerGeo(new THREE.ConeGeometry(0.28, 0.56, 3));
  for (let i = -7; i <= 7; i++) {
    const f = new THREE.Mesh(
      flagGeo,
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: flagColors[(i + 7) % flagColors.length], roughness: 0.65 }))
    );
    f.rotation.z = Math.PI;
    f.position.set(i * 0.9, 3.35 + Math.abs(i) * 0.04, -4.12);
    bannerGroup.add(f);
  }
  root.add(bannerGroup);
  ctx.tagVocab(bannerGroup, 'party_banner');

  // --- STATION 1: ME — CENTER TABLE + CHOCOLATE CAKE + GIFT BOX ---
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0, 0, 0.4);
  const woodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.68 }));
  const clothMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef9f2, roughness: 0.88 }));
  const tableTop = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.8, 0.16, 2.5)), woodMat);
  tableTop.position.y = 1.12;
  const cloth = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.9, 0.24, 2.6)), clothMat);
  cloth.position.y = 1.16;
  const legGeo = ctx.registerGeo(new THREE.BoxGeometry(0.18, 1.1, 0.18));
  [
    [-1.65, -1.0],
    [1.65, -1.0],
    [-1.65, 1.0],
    [1.65, 1.0],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.55, lz);
    tableGroup.add(leg);
  });
  tableGroup.add(tableTop, cloth);
  addContactShadow(ctx, tableGroup, 4.4, 3.1, 0, 0.02, 0, 0.4);
  ctx.enableShadows(tableGroup, true, true);
  root.add(tableGroup);

  const cakeRig = buildChocolateCake(ctx);
  cakeRig.group.position.set(0, 1.28, 0.4);
  root.add(cakeRig.group);
  ctx.tagVocab(cakeRig.group, 'chocolate_cake');

  // Wrapped surprise gift box for Mom right next to the cake
  const giftGroup = new THREE.Group();
  giftGroup.position.set(-1.18, 1.28, 0.62);
  const giftBox = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.68, 0.56, 0.68)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.42 }))
  );
  giftBox.position.y = 0.28;
  const rib1 = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.7, 0.58, 0.12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }))
  );
  rib1.position.y = 0.28;
  const rib2 = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.12, 0.58, 0.7)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }))
  );
  rib2.position.y = 0.28;
  giftGroup.add(giftBox, rib1, rib2);
  ctx.enableShadows(giftGroup, true, true);
  root.add(giftGroup);
  ctx.tagVocab(giftGroup, 'surprise_secret');

  const lblMe = makeBadge(ctx, localTextures, 'ME · CAKE', 'phụ trách mua bánh sô-cô-la', '#f59e0b');
  lblMe.position.set(0, 3.45, 0.4);
  root.add(lblMe);
  ctx.tagVocab(lblMe, 'chocolate_cake');

  // --- STATION 2: SISTER — BALLOONS & FLOWERS (LEFT SIDE) ---
  const balloonsGroup = new THREE.Group();
  balloonsGroup.position.set(-4.6, 0, -1.2);
  root.add(balloonsGroup);

  const balloonColors = [0xec4899, 0x38bdf8, 0xfbbf24, 0x34d399, 0xa855f7];
  const balloonMeshes: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  const stringMat = ctx.registerMat(new THREE.LineBasicMaterial({ color: 0xe2e8f0 }));
  [
    [-0.55, 2.75, 0.2],
    [0.0, 3.25, -0.15],
    [0.58, 2.85, 0.25],
    [-0.25, 3.65, 0.35],
    [0.32, 3.45, -0.35],
  ].forEach(([bx, by, bz], idx) => {
    const bgItem = new THREE.Group();
    const bulb = new THREE.Mesh(
      ctx.registerGeo(new THREE.SphereGeometry(0.42, 16, 14)),
      ctx.registerMat(
        new THREE.MeshPhysicalMaterial({
          color: balloonColors[idx],
          roughness: 0.18,
          clearcoat: 0.9,
        })
      )
    );
    bulb.scale.set(0.95, 1.15, 0.95);
    const knot = new THREE.Mesh(
      ctx.registerGeo(new THREE.ConeGeometry(0.08, 0.12, 8)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: balloonColors[idx], roughness: 0.4 }))
    );
    knot.position.y = -0.5;
    bgItem.add(bulb, knot);
    bgItem.position.set(bx, by, bz);

    const pts = [new THREE.Vector3(0, 1.0, 0), new THREE.Vector3(bx, by - 0.5, bz)];
    const line = new THREE.Line(ctx.registerGeo(new THREE.BufferGeometry().setFromPoints(pts)), stringMat);
    balloonsGroup.add(bgItem, line);
    balloonMeshes.push({ mesh: bgItem, baseY: by, phase: idx * 1.1 });
  });
  ctx.tagVocab(balloonsGroup, 'balloons');

  // Side table with ceramic vase & bright flowers
  const flowerGroup = new THREE.Group();
  flowerGroup.position.set(-4.6, 0, -1.2);
  const fTable = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 18)), woodMat);
  fTable.position.y = 1.0;
  const fLeg = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.12, 0.35, 0.96, 12)), woodMat);
  fLeg.position.y = 0.48;
  const vase = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.52, 14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }))
  );
  vase.position.y = 1.3;
  flowerGroup.add(fTable, fLeg, vase);

  const petalColors = [0xf43f5e, 0xfbbf24, 0xfb7185, 0x38bdf8, 0xfef08a];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stem = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 }))
    );
    stem.position.set(Math.cos(a) * 0.16, 1.65, Math.sin(a) * 0.16);
    stem.rotation.z = -Math.cos(a) * 0.3;
    const head = new THREE.Mesh(
      ctx.registerGeo(new THREE.SphereGeometry(0.14, 10, 8)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: petalColors[i % petalColors.length], roughness: 0.55 }))
    );
    head.position.set(Math.cos(a) * 0.25, 1.88 + (i % 2) * 0.1, Math.sin(a) * 0.25);
    flowerGroup.add(stem, head);
  }
  addContactShadow(ctx, flowerGroup, 1.8, 1.8, 0, 0.02, 0, 0.34);
  ctx.enableShadows(flowerGroup, true, true);
  root.add(flowerGroup);
  ctx.tagVocab(flowerGroup, 'flowers');

  const lblSister = makeBadge(ctx, localTextures, 'SISTER · DECOR', 'bóng bay & hoa tươi', '#ec4899');
  lblSister.position.set(-4.6, 4.45, -1.2);
  root.add(lblSister);
  ctx.tagVocab(lblSister, 'balloons');

  // --- STATION 3: DAD — COOKING DINNER & INVITING GUESTS (BACK RIGHT) ---
  const dadGroup = new THREE.Group();
  dadGroup.position.set(4.5, 0, -1.6);
  const counter = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(2.75, 1.1, 1.35)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 }))
  );
  counter.position.y = 0.55;
  const counterTop = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(2.85, 0.12, 1.45)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32 }))
  );
  counterTop.position.y = 1.16;

  // Cooking pot with handles
  const potMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })
  );
  const pot = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.45, 0.42, 0.48, 18)), potMat);
  pot.position.set(-0.62, 1.46, 0);
  const soup = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25 }))
  );
  soup.position.set(-0.62, 1.66, 0);
  dadGroup.add(counter, counterTop, pot, soup);
  addContactShadow(ctx, dadGroup, 3.2, 1.8, 0, 0.02, 0, 0.36);
  ctx.enableShadows(dadGroup, true, true);
  root.add(dadGroup);
  ctx.tagVocab(dadGroup, 'cooking_dinner');

  // Steam puffs rising from Dad's pot
  const steamMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.5, roughness: 1.0 })
  );
  const steamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(0.18, 1)), steamMat);
    sp.position.set(3.88, 1.85 + i * 0.35, -1.6);
    root.add(sp);
    steamPuffs.push(sp);
  }

  // Stack of invitation cards on right side of Dad's counter
  const inviteGroup = new THREE.Group();
  inviteGroup.position.set(5.15, 1.24, -1.55);
  for (let i = 0; i < 3; i++) {
    const card = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(0.58, 0.05, 0.42)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }))
    );
    card.position.set(i * 0.06, i * 0.055, i * 0.04);
    card.rotation.y = (i - 1) * 0.22;
    const seal = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 10)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }))
    );
    seal.position.set(0, 0.035, 0);
    card.add(seal);
    inviteGroup.add(card);
  }
  root.add(inviteGroup);
  ctx.tagVocab(inviteGroup, 'invitations');

  const lblDad = makeBadge(ctx, localTextures, 'DAD · DINNER & GUESTS', 'mời khách & nấu bữa tối', '#f97316');
  lblDad.position.set(4.5, 3.25, -1.6);
  root.add(lblDad);
  ctx.tagVocab(lblDad, 'cooking_dinner');

  // --- STATION 4: BROTHER — MUSIC SPEAKER & CAMERA (RIGHT FOREGROUND) ---
  const musicGroup = new THREE.Group();
  musicGroup.position.set(4.35, 0, 1.8);
  const spkBox = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.92, 1.48, 0.72)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.35 }))
  );
  spkBox.position.y = 0.74;
  const woofer = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }))
  );
  woofer.rotation.x = Math.PI / 2;
  woofer.position.set(0, 0.56, 0.36);
  const tweeter = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }))
  );
  tweeter.rotation.x = Math.PI / 2;
  tweeter.position.set(0, 1.12, 0.36);
  musicGroup.add(spkBox, woofer, tweeter);

  // Expanding sound wave rings
  const ringMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })
  );
  const waveRing = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.45, 0.035, 8, 24)), ringMat);
  waveRing.position.set(0, 0.8, 0.52);
  musicGroup.add(waveRing);
  addContactShadow(ctx, musicGroup, 1.3, 1.1, 0, 0.02, 0, 0.38);
  ctx.enableShadows(musicGroup, true, true);
  root.add(musicGroup);
  ctx.tagVocab(musicGroup, 'music_speaker');

  // Camera on mini tripod right beside speaker
  const camGroup = new THREE.Group();
  camGroup.position.set(5.65, 0, 1.85);
  const triMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }));
  [0, 2.1, 4.2].forEach((ang) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6)), triMat);
    leg.position.set(Math.cos(ang) * 0.22, 0.58, Math.sin(ang) * 0.22);
    leg.rotation.set(Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28);
    camGroup.add(leg);
  });
  const camBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.62, 0.42, 0.36)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }))
  );
  camBody.position.set(0, 1.28, 0);
  const lens = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.2 }))
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 1.28, 0.26);
  const flashBulb = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.18, 0.12, 0.06)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xffffff }))
  );
  flashBulb.position.set(0.18, 1.52, 0.18);
  camGroup.add(camBody, lens, flashBulb);
  addContactShadow(ctx, camGroup, 0.9, 0.9, 0, 0.02, 0, 0.32);
  ctx.enableShadows(camGroup, true, true);
  root.add(camGroup);
  ctx.tagVocab(camGroup, 'camera');

  const lblBro = makeBadge(ctx, localTextures, 'BROTHER · MUSIC & PHOTOS', 'bật nhạc & chụp ảnh kỷ niệm', '#38bdf8');
  lblBro.position.set(4.95, 2.55, 1.85);
  root.add(lblBro);
  ctx.tagVocab(lblBro, 'music_speaker');

  const update = (progress: number, elapsed: number) => {
    const partyReady = smoothRange(progress, 0.55, 0.95);

    // Flicker birthday candles warmly
    cakeRig.flames.forEach((f, idx) => {
      const s = 0.88 + Math.sin(elapsed * 14 + idx * 1.9) * 0.16;
      f.scale.set(1, s, 1);
    });

    // Balloons float and gently bob in the air
    balloonMeshes.forEach((b) => {
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.8 + b.phase) * 0.14;
      b.mesh.rotation.z = Math.sin(elapsed * 1.2 + b.phase) * 0.08;
    });

    // Steam puffs rise gently from Dad's cooking pot
    steamPuffs.forEach((sp, i) => {
      const life = (elapsed * 0.5 + i * 0.25) % 1;
      sp.position.y = 1.8 + life * 1.35;
      sp.position.x = 3.88 + Math.sin(elapsed * 2 + i) * 0.12;
      sp.scale.setScalar(0.6 + life * 1.1);
    });

    // Speaker woofer pulse & sound wave ring expansion
    const beat = (elapsed * (2.2 + partyReady * 1.4)) % 1;
    woofer.scale.setScalar(1 + Math.sin(elapsed * 12) * 0.07);
    waveRing.scale.setScalar(0.6 + beat * 1.45);
    ringMat.opacity = (1 - beat) * (0.35 + partyReady * 0.45);

    // Camera flash gently blinks on & off when party ready
    const flashCycle = (elapsed * 0.65) % 1;
    flashBulb.scale.setScalar(flashCycle < 0.08 ? 2.4 : 0.7);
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
