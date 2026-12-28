import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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
}

function makeBadge(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  title: string,
  sub: string,
  accent: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 580;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(15, 23, 36, 0.92)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    roundRect(g, 14, 14, 552, 100, 22);
    g.fill();
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.arc(52, 64, 11, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#f8fafc';
    g.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(title, 80, 49);

    g.fillStyle = '#cbd5e1';
    g.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(sub, 80, 86);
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
  sp.scale.set(3.85, 0.88, 1);
  sp.renderOrder = 24;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeLabelTexture(
  localTextures: THREE.CanvasTexture[],
  code: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#fcfaf4';
    roundRect(g, 4, 4, 184, 88, 14);
    g.fill();
    g.strokeStyle = accentHex;
    g.lineWidth = 8;
    roundRect(g, 10, 10, 172, 76, 10);
    g.stroke();

    g.fillStyle = '#0f172a';
    g.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(code, 96, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeRequestCardTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#fffbeb';
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#f59e0b';
    g.lineWidth = 10;
    g.strokeRect(10, 10, 236, 172);
    g.fillStyle = '#b45309';
    g.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('REQUEST', 128, 62);
    g.fillStyle = '#0f172a';
    g.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('BOX B2', 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function buildOrganizerCharacter(ctx: SceneBuildContext): {
  group: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
} {
  const group = new THREE.Group();
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.72 }));
  const jacketMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.68 }));
  const skirtMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }));
  const hairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.85 }));
  const scarfMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.78 }));
  const shoeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }));

  // Shoes & legs
  [-0.18, 0.18].forEach((lx) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.1, 0.78, 10)), skirtMat);
    leg.position.set(lx, 0.45, 0);
    const shoe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.22, 0.14, 0.34)), shoeMat);
    shoe.position.set(lx, 0.07, 0.05);
    group.add(leg, shoe);
  });

  // Lower skirt/trouser flare + torso jacket
  const lower = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.56, 14)), skirtMat);
  lower.position.y = 1.05;
  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.34, 0.32, 0.92, 14)), jacketMat);
  torso.position.y = 1.76;
  const scarf = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.24, 0.075, 8, 18)), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 2.2;
  group.add(lower, torso, scarf);

  // Head + neat hair bun + eyes
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.32, 18, 16)), skinMat);
  head.position.y = 2.58;
  const hairCap = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.335, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat);
  hairCap.position.set(0, 2.61, -0.02);
  hairCap.rotation.x = -0.22;
  const bun = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.16, 12, 10)), hairMat);
  bun.position.set(0, 2.74, -0.32);
  const eyeGeo = ctx.registerGeo(new THREE.SphereGeometry(0.036, 8, 8));
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, skirtMat);
    eye.position.set(ex, 2.59, 0.28);
    group.add(eye);
  });
  group.add(head, hairCap, bun);

  // Hinged arms so she reaches cleanly toward shelf / holds out retrieved box
  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.42, 2.1, 0);
    const sleeve = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.095, 0.72, 10)), jacketMat);
    sleeve.position.y = -0.34;
    const hand = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.1, 10, 8)), skinMat);
    hand.position.y = -0.72;
    pivot.add(sleeve, hand);
    group.add(pivot);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  addContactShadow(ctx, group, 1.35, 1.35, 0, 0.006, 0, 0.34);
  ctx.enableShadows(group, true, true);
  return { group, armL, armR };
}

function buildArchiveBox(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  code: string,
  colorHex: number,
  accentStr: string
): THREE.Group {
  const g = new THREE.Group();
  const boxMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.56 }));
  const lidMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex).offsetHSL(0, 0, -0.06), roughness: 0.5 })
  );
  const brassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.28, metalness: 0.8 }));

  const body = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.82, 0.92)), boxMat);
  body.position.y = 0.41;
  const lid = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.24, 0.16, 0.98)), lidMat);
  lid.position.y = 0.86;
  const labelTex = makeLabelTexture(localTextures, code, accentStr);
  const label = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(0.68, 0.34)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.42 }))
  );
  label.position.set(0, 0.46, 0.47);
  const handle = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.32, 0.06, 0.08)), brassMat);
  handle.position.set(0, 0.22, 0.48);

  g.add(body, lid, label, handle);
  return g;
}

export function buildRequestRetrieveNeatlyScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm sunlit tidy archive / library atmosphere
  const bg = '#ece8df';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.016);

  const hemi = new THREE.HemisphereLight('#fffdf8', '#7d6e5d', 0.95);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d4', 1.85);
  sun.position.set(7.5, 14, 10.5);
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

  const fill = new THREE.DirectionalLight('#bfdbfe', 0.42);
  fill.position.set(-8, 6, 3);
  root.add(fill);

  // --- FLOOR & WALL ---
  const floor = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(46, 36)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc9ae89, roughness: 0.8 }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  floor.receiveShadow = true;
  root.add(floor);

  const backWall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 13, 0.4)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe4dfd3, roughness: 0.94 }))
  );
  backWall.position.set(0, 5.8, -3.45);
  backWall.receiveShadow = true;
  root.add(backWall);

  // --- NEAT ORGANIZED WOODEN ARCHIVE SHELF UNIT (Back: z = -2.45) ---
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(0, 0, -2.45);
  const walnutMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.66 }));
  const backPanelMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.82 }));

  const shelfBack = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.8, 4.55, 0.14)), backPanelMat);
  shelfBack.position.set(0, 2.275, -0.58);
  shelfGroup.add(shelfBack);

  // 4 vertical uprights (3 wide neat columns)
  [-3.3, -1.1, 1.1, 3.3].forEach((ux) => {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.18, 4.6, 1.24)), walnutMat);
    post.position.set(ux, 2.3, 0);
    shelfGroup.add(post);
  });
  // 4 horizontal shelves (3 crisp rows)
  const shelfYs = [0.12, 1.56, 3.0, 4.46];
  shelfYs.forEach((sy) => {
    const plank = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.86, 0.16, 1.28)), walnutMat);
    plank.position.set(0, sy, 0);
    shelfGroup.add(plank);
  });

  // Labeled archive boxes filling every cubby neatly (except B2 which animates!)
  const labelsGroup = new THREE.Group();
  shelfGroup.add(labelsGroup);

  const colsX = [-2.2, 0.0, 2.2];
  const rowsBaseY = [0.2, 1.64, 3.08];
  const boxCatalog: { code: string; color: number; accent: string }[][] = [
    [
      { code: 'C1', color: 0x475569, accent: '#475569' },
      { code: 'C2', color: 0x0f766e, accent: '#0f766e' },
      { code: 'C3', color: 0x334155, accent: '#334155' },
    ],
    [
      { code: 'B1', color: 0x2563eb, accent: '#2563eb' },
      { code: 'B2', color: 0xf59e0b, accent: '#d97706' }, // HERO RETRIEVED BOX!
      { code: 'B3', color: 0x059669, accent: '#059669' },
    ],
    [
      { code: 'A1', color: 0xbe123c, accent: '#be123c' },
      { code: 'A2', color: 0x7c3aed, accent: '#7c3aed' },
      { code: 'A3', color: 0x0284c7, accent: '#0284c7' },
    ],
  ];

  const b2ShelfWorld = new THREE.Vector3(0.0, 1.64, -2.45 + 0.08);
  boxCatalog.forEach((row, rIdx) => {
    row.forEach((spec, cIdx) => {
      if (spec.code === 'B2') return; // build separately in world root for smooth carrying!
      const bx = buildArchiveBox(ctx, localTextures, spec.code, spec.color, spec.accent);
      bx.position.set(colsX[cIdx], rowsBaseY[rIdx], 0.08);
      labelsGroup.add(bx);
    });
  });

  // Subtle glowing slot outline marking where B2 belongs neatly
  const slotOutlineMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const slotOutline = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(1.42, 1.06)), slotOutlineMat);
  slotOutline.position.set(0, 2.15, 0.56);
  shelfGroup.add(slotOutline);

  addContactShadow(ctx, shelfGroup, 7.6, 2.2, 0, 0.006, 0, 0.36);
  ctx.enableShadows(shelfGroup, true, true);
  root.add(shelfGroup);
  ctx.tagVocab(shelfGroup, 'neat_shelves');
  ctx.tagVocab(labelsGroup, 'archive_labels');

  // --- HERO RETRIEVED BOX ("B2") ---
  const heroBox = buildArchiveBox(ctx, localTextures, 'B2', 0xf59e0b, '#d97706');
  ctx.enableShadows(heroBox, true, true);
  root.add(heroBox);
  ctx.tagVocab(heroBox, 'retrieved_item');

  // --- FRONT SERVICE / REQUEST COUNTER (z = 1.65) ---
  const counterGroup = new THREE.Group();
  counterGroup.position.set(0, 0, 1.65);
  const counterBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(6.2, 1.18, 1.48)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.62 }))
  );
  counterBody.position.y = 0.59;
  const counterTop = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(6.55, 0.16, 1.72)),
    walnutMat
  );
  counterTop.position.y = 1.26;
  const counterTrim = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(6.24, 0.12, 1.52)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.52 }))
  );
  counterTrim.position.y = 0.06;
  counterGroup.add(counterBody, counterTop, counterTrim);
  addContactShadow(ctx, counterGroup, 7.1, 2.3, 0, 0.006, 0, 0.36);
  ctx.enableShadows(counterGroup, true, true);
  root.add(counterGroup);
  ctx.tagVocab(counterGroup, 'request_counter');

  // --- BRASS REQUEST BELL & CARD ON COUNTER ---
  const bellGroup = new THREE.Group();
  bellGroup.position.set(-2.05, 1.34, 0.18);
  const brassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.88 }));
  const bellBase = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.4, 0.44, 0.08, 18)), walnutMat);
  bellBase.position.y = 0.04;
  const bellDome = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    brassMat
  );
  bellDome.position.y = 0.08;
  const bellKnob = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12)), brassMat);
  bellKnob.position.y = 0.42;
  bellGroup.add(bellBase, bellDome, bellKnob);

  // Expanding chime ring when requested
  const chimeMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const chimeRing = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(0.46, 0.58, 28)), chimeMat);
  chimeRing.rotation.x = -Math.PI / 2;
  chimeRing.position.y = 0.12;
  chimeRing.renderOrder = 8;
  bellGroup.add(chimeRing);

  // Printed Request Slip Card beside bell
  const reqTex = makeRequestCardTexture(localTextures);
  const reqCard = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(0.95, 0.72)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: reqTex, roughness: 0.85 }))
  );
  reqCard.rotation.x = -Math.PI / 2;
  reqCard.position.set(0.92, 0.015, 0.1);
  reqCard.rotation.z = 0.08;
  bellGroup.add(reqCard);

  counterGroup.add(bellGroup);
  ctx.enableShadows(bellGroup, true, true);
  ctx.tagVocab(bellGroup, 'request_bell');

  // Green landing zone ring on counter where retrieved Box B2 is handed over
  const handoffMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const handoffRing = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(0.75, 0.9, 28)), handoffMat);
  handoffRing.rotation.x = -Math.PI / 2;
  handoffRing.position.set(0.6, 1.355, 1.65);
  handoffRing.renderOrder = 7;
  root.add(handoffRing);

  // --- HELPFUL ORGANIZER CHARACTER ---
  const charRig = buildOrganizerCharacter(ctx);
  root.add(charRig.group);
  ctx.tagVocab(charRig.group, 'organizer_char');

  // --- FLOATING BADGES ---
  const badgeNeat = makeBadge(
    ctx,
    localTextures,
    'KEPT EVERYTHING NEATLY',
    'mọi hộp hồ sơ đều xếp gọn gàng có nhãn',
    '#0ea5e9'
  );
  badgeNeat.position.set(0, 5.18, -1.6);
  root.add(badgeNeat);
  ctx.tagVocab(badgeNeat, 'neat_shelves');

  const badgeReq = makeBadge(
    ctx,
    localTextures,
    'REQUEST: BOX B2',
    'bạn vừa yêu cầu lấy hộp B2',
    '#f59e0b'
  );
  badgeReq.position.set(0, 5.18, -1.2);
  root.add(badgeReq);
  ctx.tagVocab(badgeReq, 'request_bell');

  const badgeRet = makeBadge(
    ctx,
    localTextures,
    'RETRIEVED FOR YOU ✓',
    'cô ấy tìm lấy ngay & trao tận tay bạn',
    '#10b981'
  );
  badgeRet.position.set(0, 5.18, -0.8);
  root.add(badgeRet);
  ctx.tagVocab(badgeRet, 'retrieved_item');

  const b2CounterWorld = new THREE.Vector3(0.6, 1.34, 1.65);

  const update = (progress: number, elapsed: number) => {
    const reqT = smoothRange(progress, 0.25, 0.5);
    const goShelfT = smoothRange(progress, 0.38, 0.62);
    const carryBackT = smoothRange(progress, 0.62, 0.92);
    const placeT = smoothRange(progress, 0.85, 1.0);

    // Bell bounce + chime wave during request phase
    const bellPulse = reqT > 0.05 && carryBackT < 0.7 ? Math.abs(Math.sin(elapsed * 9)) : 0;
    bellKnob.position.y = 0.42 - bellPulse * 0.055;
    chimeRing.scale.setScalar(1 + ((elapsed * 1.8) % 1.4));
    chimeMat.opacity = reqT > 0.08 && carryBackT < 0.65 ? (1 - ((elapsed * 1.8) % 1.4) / 1.4) * 0.75 : 0;

    // Character moves smoothly: stand beside shelf -> turn & reach to B2 -> walk forward to counter handing B2 over!
    let cx = THREE.MathUtils.lerp(-1.45, -0.05, goShelfT);
    cx = THREE.MathUtils.lerp(cx, 0.6, carryBackT);
    let cz = THREE.MathUtils.lerp(-0.15, -1.25, goShelfT);
    cz = THREE.MathUtils.lerp(cz, 0.32, carryBackT);
    charRig.group.position.set(cx, 0, cz);

    // Smooth yaw: face viewer (+Z) -> face shelf (-Z / Math.PI) -> turn smoothly back to viewer (0)
    const faceShelf = THREE.MathUtils.lerp(0, Math.PI, goShelfT);
    const finalYaw = THREE.MathUtils.lerp(faceShelf, 0, carryBackT);
    charRig.group.rotation.y = finalYaw;

    // Arms reach forward smoothly while retrieving & carrying
    const armLift = Math.max(goShelfT * 0.95, carryBackT * (1 - placeT * 0.45));
    charRig.armL.rotation.x = -armLift * 1.15;
    charRig.armR.rotation.x = -armLift * 1.15;

    // Hero Box B2 travels gracefully from shelf slot -> carried in front of organizer -> placed on counter!
    if (carryBackT <= 0.01) {
      heroBox.position.copy(b2ShelfWorld);
      heroBox.position.y += Math.sin(elapsed * 4) * 0.02 * reqT;
    } else {
      heroBox.position.lerpVectors(b2ShelfWorld, b2CounterWorld, carryBackT);
      heroBox.position.y += Math.sin(carryBackT * Math.PI) * 0.38;
    }

    // Highlight empty shelf slot faintly once B2 is pulled out
    slotOutlineMat.opacity = 0.08 + carryBackT * 0.55;
    handoffMat.opacity = carryBackT > 0.6 ? smoothRange(carryBackT, 0.6, 1.0) * 0.78 : 0;

    badgeNeat.visible = progress < 0.28;
    badgeReq.visible = progress >= 0.28 && progress < 0.62;
    badgeRet.visible = progress >= 0.62;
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
