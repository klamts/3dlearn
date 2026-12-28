import * as THREE from 'three';
import {
  addContactShadow,
  buildLeafyTree,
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
  canvas.width = 512;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(13, 18, 28, 0.90)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    const r = 22;
    const x = 14;
    const y = 14;
    const w = 484;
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
    g.font = 'bold 31px "Plus Jakarta Sans", system-ui, sans-serif';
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
  sp.scale.set(3.35, 0.86, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeBookCoverTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#0f766e';
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#fef3c7';
    g.fillRect(14, 14, 108, 164);
    g.fillRect(134, 14, 108, 164);
    g.fillStyle = '#0f172a';
    g.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('ENG', 68, 72);
    g.fillText('ABC', 188, 72);
    g.fillStyle = '#64748b';
    for (let i = 0; i < 4; i++) {
      g.fillRect(28, 100 + i * 16, 80, 6);
      g.fillRect(148, 100 + i * 16, 80, 6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeFamilyCardTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#fff7ed';
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#f97316';
    g.lineWidth = 10;
    g.strokeRect(8, 8, 240, 176);

    // Simple warm family silhouette (two parents + child + heart)
    g.fillStyle = '#ea580c';
    g.beginPath();
    g.arc(84, 78, 18, 0, Math.PI * 2);
    g.arc(172, 78, 18, 0, Math.PI * 2);
    g.arc(128, 96, 13, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#fb923c';
    g.fillRect(66, 98, 36, 48);
    g.fillRect(154, 98, 36, 48);
    g.fillRect(114, 112, 28, 34);

    g.fillStyle = '#0f172a';
    g.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('FAMILY TIME', 128, 168);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

interface SeatedFriend {
  group: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Mesh;
}

function buildSeatedFriend(
  ctx: SceneBuildContext,
  shirtHex: number,
  pantsHex: number,
  hairHex: number,
  faceDir: number
): SeatedFriend {
  const group = new THREE.Group();
  const shirtMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.65 }));
  const pantsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.78 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe8be9b, roughness: 0.68 }));
  const hairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 }));

  // Wooden café chair beneath seated friend
  const chairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.72 }));
  const seat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.76, 0.08, 0.72)), chairMat);
  seat.position.y = 0.72;
  const back = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.88, 0.72)), chairMat);
  back.position.set(-0.34 * faceDir, 1.16, 0);
  const cLegGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.03, 0.72, 6));
  [
    [-0.3, -0.28],
    [0.3, -0.28],
    [-0.3, 0.28],
    [0.3, 0.28],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(cLegGeo, chairMat);
    leg.position.set(lx, 0.36, lz);
    group.add(leg);
  });
  group.add(seat, back);

  // Seated legs
  [-0.14, 0.14].forEach((lz) => {
    const thigh = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.55, 0.18, 0.18)), pantsMat);
    thigh.position.set(0.22 * faceDir, 0.85, lz);
    const shin = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.16, 0.62, 0.16)), pantsMat);
    shin.position.set(0.46 * faceDir, 0.48, lz);
    group.add(thigh, shin);
  });

  // Torso
  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.36, 0.68, 0.5)), shirtMat);
  torso.position.set(-0.04 * faceDir, 1.26, 0);
  group.add(torso);

  // Head + hair cap
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.22, 14, 12)), skinMat);
  head.position.set(-0.02 * faceDir, 1.82, 0);
  const hair = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.23, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat
  );
  hair.position.set(-0.04 * faceDir, 1.85, 0);
  group.add(head, hair);

  // Articulated greeting/gesturing arm
  const rightArm = new THREE.Group();
  rightArm.position.set(0.05 * faceDir, 1.5, 0.28 * faceDir);
  const upperArm = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.48, 8)), shirtMat);
  upperArm.position.y = -0.18;
  rightArm.add(upperArm);
  group.add(rightArm);

  addContactShadow(ctx, group, 1.2, 1.1, 0, 0.02, 0, 0.34);
  ctx.enableShadows(group, true, true);
  return { group, rightArm, head };
}

export function buildWhatBeenUpToScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm golden afternoon outdoor café atmosphere
  const sky = '#f3dfc1';
  ctx.scene.background = new THREE.Color(sky);
  ctx.scene.fog = new THREE.FogExp2(sky, 0.017);

  const hemi = new THREE.HemisphereLight('#fff7ed', '#8c6d46', 0.92);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#ffedd5', 1.9);
  sun.position.set(9, 14, 10);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  root.add(sun);

  // --- PATIO DECK & CAFÉ FACADE ---
  const patioMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xb99a74, roughness: 0.88 }));
  const patio = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(24, 0.2, 18)), patioMat);
  patio.position.set(0, -0.1, 0);
  patio.receiveShadow = true;
  root.add(patio);

  // Café wall behind table with striped awning
  const facadeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }));
  const facade = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(16, 4.8, 0.5)), facadeMat);
  facade.position.set(0, 2.4, -3.6);
  facade.receiveShadow = true;
  root.add(facade);

  const stripeColors = [0xc2410c, 0xfffbeb];
  for (let i = -5; i <= 5; i++) {
    const slat = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(1.05, 0.14, 2.2)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: stripeColors[(i + 5) % 2], roughness: 0.7 }))
    );
    slat.position.set(i * 1.05, 3.85, -2.55);
    slat.rotation.x = 0.34;
    root.add(slat);
  }

  // Potted café trees flanking the terrace
  [
    [-5.6, -2.2, 0.92],
    [5.6, -2.2, 0.96],
  ].forEach(([tx, tz, ts]) => {
    const t = buildLeafyTree(ctx, ts, 0x4d7c3f);
    t.position.set(tx, 0, tz);
    root.add(t);
  });

  // --- ROUND BISTRO CAFÉ TABLE + COFFEE CUPS ---
  const tableGroup = new THREE.Group();
  root.add(tableGroup);
  const marbleMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.08 })
  );
  const ironMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.36 })
  );
  const top = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(1.18, 1.18, 0.1, 24)), marbleMat);
  top.position.y = 1.16;
  const stem = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.12, 12)), ironMat);
  stem.position.y = 0.56;
  const base = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.55, 0.62, 0.08, 18)), ironMat);
  base.position.y = 0.04;
  tableGroup.add(top, stem, base);

  // Two coffee cups & saucers
  const cupMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef9f2, roughness: 0.3 }));
  const coffeeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.25 }));
  const steamMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
  );
  const steamPuffs: THREE.Mesh[] = [];
  [-0.55, 0.55].forEach((cx) => {
    const saucer = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.04, 14)), cupMat);
    saucer.position.set(cx, 1.23, 0);
    const cup = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.18, 14)), cupMat);
    cup.position.set(cx, 1.32, 0);
    const brew = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12)), coffeeMat);
    brew.position.set(cx, 1.4, 0);
    tableGroup.add(saucer, cup, brew);

    for (let s = 0; s < 2; s++) {
      const sp = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.06, 6, 6)), steamMat);
      sp.position.set(cx, 1.5 + s * 0.18, 0);
      tableGroup.add(sp);
      steamPuffs.push(sp);
    }
  });
  addContactShadow(ctx, tableGroup, 2.2, 2.2, 0, 0.02, 0, 0.38);
  ctx.enableShadows(tableGroup, true, true);
  ctx.tagVocab(tableGroup, 'cafe_table');

  // --- FRIEND A (LEFT: working + family) & FRIEND B (RIGHT: working + learning English) ---
  const friendA = buildSeatedFriend(ctx, 0x2563eb, 0x1e293b, 0x3b2314, 1);
  friendA.group.position.set(-1.72, 0, 0);
  root.add(friendA.group);
  ctx.tagVocab(friendA.group, 'friend_a');

  const friendB = buildSeatedFriend(ctx, 0x0d9488, 0x334155, 0x1e1b18, -1);
  friendB.group.position.set(1.72, 0, 0);
  root.add(friendB.group);
  ctx.tagVocab(friendB.group, 'friend_b');

  // --- FRIEND A VIGNETTES (LEFT ABOVE): BRIEFCASE (work) + FAMILY FRAME ---
  const familyGroup = new THREE.Group();
  familyGroup.position.set(-2.95, 2.95, 0.1);
  const famTex = makeFamilyCardTexture(localTextures);
  const famBoard = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.55, 1.18, 0.12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: famTex, roughness: 0.42 }))
  );
  familyGroup.add(famBoard);
  root.add(familyGroup);
  ctx.tagVocab(familyGroup, 'family_frame');

  const briefGroup = new THREE.Group();
  briefGroup.position.set(-1.45, 2.95, -0.35);
  const briefBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.68, 0.24)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.58 }))
  );
  const briefHandle = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.16, 0.035, 6, 12, Math.PI)),
    ironMat
  );
  briefHandle.position.y = 0.36;
  briefGroup.add(briefBody, briefHandle);
  root.add(briefGroup);
  ctx.tagVocab(briefGroup, 'work_briefcase');

  // --- FRIEND B VIGNETTES (RIGHT ABOVE): LAPTOP (working a lot) + ENGLISH BOOK ---
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(1.5, 2.95, -0.3);
  const lapBase = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.06, 0.66)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.3 }))
  );
  const lapScreen = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.64, 0.05)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }))
  );
  lapScreen.position.set(0, 0.32, -0.3);
  lapScreen.rotation.x = -0.18;
  const lapGlow = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(0.84, 0.52)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  lapGlow.position.set(0, 0.32, -0.26);
  lapGlow.rotation.x = -0.18;
  laptopGroup.add(lapBase, lapScreen, lapGlow);
  root.add(laptopGroup);
  ctx.tagVocab(laptopGroup, 'work_laptop');

  const bookGroup = new THREE.Group();
  bookGroup.position.set(2.95, 2.95, 0.15);
  const bookTex = makeBookCoverTexture(localTextures);
  const bookMesh = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.42, 1.05, 0.12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: bookTex, roughness: 0.45 }))
  );
  bookGroup.add(bookMesh);
  root.add(bookGroup);
  ctx.tagVocab(bookGroup, 'english_book');

  // --- FLOATING BADGES ---
  const badgeMain = makeBadge(ctx, localTextures, 'WHAT HAVE YOU BEEN UP TO?', 'Dạo này bạn làm gì?', '#f59e0b');
  badgeMain.position.set(0, 5.02, 0.25);
  root.add(badgeMain);
  ctx.tagVocab(badgeMain, 'greeting_badge');

  const badgeA = makeBadge(ctx, localTextures, 'A: WORK & FAMILY', 'làm việc & dành thời gian cho gia đình', '#f97316');
  badgeA.position.set(-2.65, 3.98, 0.08);
  badgeA.scale.set(2.85, 0.74, 1);
  root.add(badgeA);
  ctx.tagVocab(badgeA, 'family_frame');

  const badgeB = makeBadge(ctx, localTextures, 'B: WORK & ENGLISH', 'làm việc nhiều & học tiếng Anh', '#0d9488');
  badgeB.position.set(2.65, 3.98, 0.08);
  badgeB.scale.set(2.85, 0.74, 1);
  root.add(badgeB);
  ctx.tagVocab(badgeB, 'english_book');

  const update = (progress: number, elapsed: number) => {
    const focusB = smoothRange(progress, 0.25, 0.52) * (1 - smoothRange(progress, 0.62, 0.78));
    const focusA = smoothRange(progress, 0.62, 0.85);

    // Subtle waving/talking arm motion for both friends
    friendA.rightArm.rotation.z = 0.5 + (0.4 + focusA * 0.45) * Math.sin(elapsed * 3.4);
    friendB.rightArm.rotation.z = -0.5 - (0.4 + focusB * 0.45) * Math.sin(elapsed * 3.4 + 1.2);
    friendA.head.rotation.z = Math.sin(elapsed * 2.2) * 0.06;
    friendB.head.rotation.z = Math.cos(elapsed * 2.1) * 0.06;

    // Bob floating vignettes smoothly, emphasizing the active speaker's activities
    const bob = Math.sin(elapsed * 2.1) * 0.08;
    laptopGroup.position.y = 2.9 + bob + focusB * 0.28;
    laptopGroup.scale.setScalar(1 + focusB * 0.16);
    bookGroup.position.y = 2.92 - bob + focusB * 0.28;
    bookGroup.scale.setScalar(1 + focusB * 0.16);

    briefGroup.position.y = 2.9 + bob + focusA * 0.28;
    briefGroup.scale.setScalar(1 + focusA * 0.16);
    familyGroup.position.y = 2.92 - bob + focusA * 0.28;
    familyGroup.scale.setScalar(1 + focusA * 0.16);

    // Coffee steam puffs gently rise
    steamPuffs.forEach((sp, i) => {
      const life = (elapsed * 0.48 + i * 0.33) % 1;
      sp.position.y = 1.48 + life * 0.65;
      sp.scale.setScalar(0.65 + life * 0.9);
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
