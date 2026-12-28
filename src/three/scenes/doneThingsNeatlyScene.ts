import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _dummy = new THREE.Object3D();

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
    g.fillStyle = 'rgba(15, 23, 32, 0.92)';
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
  sp.scale.set(3.9, 0.89, 1);
  sp.renderOrder = 22;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeCheckOrb(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  accentHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = accentHex;
    g.beginPath();
    g.arc(64, 64, 54, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 8;
    g.stroke();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 12;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(38, 66);
    g.lineTo(56, 84);
    g.lineTo(92, 46);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  const mat = ctx.registerMat(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    })
  );
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.62, 0.62, 1);
  sp.renderOrder = 16;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeChecklistTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#fcfaf4';
    g.fillRect(0, 0, 512, 384);

    g.strokeStyle = '#0f766e';
    g.lineWidth = 10;
    g.strokeRect(18, 18, 476, 348);

    g.fillStyle = '#0f172a';
    g.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('ALL DONE · NEATLY', 256, 74);

    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(52, 98);
    g.lineTo(460, 98);
    g.stroke();

    const rows = ['Books stacked square', 'Pencils lined parallel', 'Project wrapped neatly', 'Papers squared flat'];
    g.textAlign = 'left';
    g.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    rows.forEach((label, i) => {
      const y = 152 + i * 56;
      // Green check square
      g.fillStyle = '#10b981';
      roundRect(g, 56, y - 22, 36, 36, 8);
      g.fill();

      g.strokeStyle = '#ffffff';
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(64, y - 4);
      g.lineTo(72, y + 5);
      g.lineTo(85, y - 12);
      g.stroke();

      g.fillStyle = '#334155';
      g.fillText(label, 114, y + 6);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeRulerTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#f3d8a7';
    g.fillRect(0, 0, 512, 96);
    g.strokeStyle = '#6b472d';
    g.lineWidth = 4;
    for (let i = 0; i <= 20; i++) {
      const x = 18 + i * 23.8;
      const h = i % 5 === 0 ? 34 : i % 2 === 0 ? 22 : 14;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    g.fillStyle = '#5c3c24';
    g.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('NEAT · STRAIGHT · 20 cm', 256, 72);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makePaperTopTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#fdfcf9';
    g.fillRect(0, 0, 256, 320);

    g.strokeStyle = '#e2e8f0';
    g.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(32, 62 + i * 26);
      g.lineTo(224, 62 + i * 26);
      g.stroke();
    }
    g.fillStyle = '#0f766e';
    g.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('✓ WELL DONE', 128, 36);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeAlignmentGridTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.clearRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(16, 185, 129, 0.85)';
    g.lineWidth = 3;
    g.setLineDash([10, 8]);
    g.strokeRect(10, 10, 492, 236);
    g.setLineDash([]);
    g.lineWidth = 2;
    for (let x = 64; x < 512; x += 64) {
      g.beginPath();
      g.moveTo(x, 12);
      g.lineTo(x, 244);
      g.stroke();
    }
    for (let y = 64; y < 256; y += 64) {
      g.beginPath();
      g.moveTo(12, y);
      g.lineTo(500, y);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

export function buildDoneThingsNeatlyScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Crisp bright daylight studio / study room atmosphere
  const bg = '#ebe8e0';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.015);

  const hemi = new THREE.HemisphereLight('#ffffff', '#7e7160', 0.98);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff5de', 1.85);
  sun.position.set(8, 14, 10);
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

  const coolFill = new THREE.DirectionalLight('#cbd5e1', 0.45);
  coolFill.position.set(-9, 7, 2);
  root.add(coolFill);

  // --- SPOTLESS OAK DESK & WALL ---
  const desk = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(44, 34)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xba956d, roughness: 0.72 }))
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.01;
  desk.receiveShadow = true;
  root.add(desk);

  // Crisp slate-green felt desk mat grounding the entire arranged layout
  const deskMat = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(9.6, 0.04, 4.6)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2f4f4f, roughness: 0.92 }))
  );
  deskMat.position.set(0, 0.02, 0.25);
  deskMat.receiveShadow = true;
  root.add(deskMat);

  // Subtle alignment guide overlay fading in during inspection phase
  const gridTex = makeAlignmentGridTexture(localTextures);
  const gridMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      map: gridTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const gridPlane = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(9.35, 4.35)), gridMat);
  gridPlane.rotation.x = -Math.PI / 2;
  gridPlane.position.set(0, 0.048, 0.25);
  gridPlane.renderOrder = 3;
  root.add(gridPlane);

  const backWall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 13, 0.4)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe3dfd4, roughness: 0.94 }))
  );
  backWall.position.set(0, 5.8, -4.6);
  backWall.receiveShadow = true;
  root.add(backWall);

  const trimStrip = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 0.16, 0.46)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c5a3c, roughness: 0.68 }))
  );
  trimStrip.position.set(0, 1.4, -4.5);
  root.add(trimStrip);

  // --- FRAMED WALL CHECKLIST BOARD ("ALL DONE · NEATLY") ---
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 3.35, -4.32);
  const frameMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.62 }));
  const frame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.35, 3.25, 0.18)), frameMat);
  const boardTex = makeChecklistTexture(localTextures);
  const boardFace = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(3.98, 2.94)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 }))
  );
  boardFace.position.z = 0.1;
  boardGroup.add(frame, boardFace);
  ctx.enableShadows(boardGroup, true, true);
  root.add(boardGroup);
  ctx.tagVocab(boardGroup, 'checklist_board');

  // --- 1) SQUARED & STACKED HARDCOVER BOOKS (Left: x = -3.35) ---
  const booksGroup = new THREE.Group();
  booksGroup.position.set(-3.35, 0.04, 0.05);
  const bookDefs: [number, number, number, number][] = [
    [2.1, 0.34, 2.65, 0x1e3a5f],
    [1.98, 0.32, 2.48, 0x0f766e],
    [1.86, 0.3, 2.32, 0xb45309],
    [1.74, 0.28, 2.18, 0x9f1239],
    [1.6, 0.26, 2.02, 0x334155],
  ];
  const pageEdgeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf7f2e7, roughness: 0.9 }));
  const brassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.28, metalness: 0.78 }));
  let accY = 0;
  bookDefs.forEach(([bw, bh, bd, col]) => {
    const covMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.58 }));
    const cov = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(bw, bh, bd)), covMat);
    cov.position.y = accY + bh / 2;
    const pages = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(bw - 0.12, bh - 0.08, bd - 0.08)), pageEdgeMat);
    pages.position.set(0.05, accY + bh / 2, 0.05);
    const labelStrip = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(bw * 0.55, bh * 0.22, 0.04)), brassMat);
    labelStrip.position.set(0, accY + bh / 2, bd / 2 + 0.005);
    booksGroup.add(cov, pages, labelStrip);
    accY += bh;
  });
  addContactShadow(ctx, booksGroup, 2.6, 3.1, 0, 0.006, 0, 0.35);
  ctx.enableShadows(booksGroup, true, true);
  root.add(booksGroup);
  ctx.tagVocab(booksGroup, 'stacked_books');

  // --- 2) NEATLY ALIGNED STATIONERY (Center-Left: x = -1.05) ---
  const statGroup = new THREE.Group();
  statGroup.position.set(-1.05, 0.04, 0.3);

  // Clean oak tray base
  const tray = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.9, 0.1, 3.1)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe7d8c3, roughness: 0.76 }))
  );
  tray.position.y = 0.05;
  statGroup.add(tray);

  // 5 perfectly parallel sharpened pencils
  const pencilColors = [0xf59e0b, 0xef4444, 0x10b981, 0x3b82f6, 0x8b5cf6];
  const woodConeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe9c496, roughness: 0.85 }));
  const leadMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
  const ferruleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.85 }));
  const eraserMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.88 }));

  pencilColors.forEach((pcol, i) => {
    const pg = new THREE.Group();
    const shaft = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.068, 0.068, 1.85, 6)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: pcol, roughness: 0.42 }))
    );
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.068, 0.22, 6)), woodConeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 1.035;
    const lead = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.024, 0.08, 6)), leadMat);
    lead.rotation.x = Math.PI / 2;
    lead.position.z = 1.13;
    const ferr = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.071, 0.071, 0.14, 10)), ferruleMat);
    ferr.rotation.x = Math.PI / 2;
    ferr.position.z = -0.99;
    const eraser = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.12, 10)), eraserMat);
    eraser.rotation.x = Math.PI / 2;
    eraser.position.z = -1.1;
    pg.add(shaft, tip, lead, ferr, eraser);
    pg.position.set(-0.62 + i * 0.24, 0.165, 0.25);
    statGroup.add(pg);
  });

  // Straight wooden ruler aligned dead-parallel on the right edge of the tray
  const rulerTex = makeRulerTexture(localTextures);
  const ruler = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.36, 0.055, 2.45)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.55 }))
  );
  ruler.position.set(0.68, 0.13, 0.1);
  statGroup.add(ruler);

  addContactShadow(ctx, statGroup, 2.2, 3.4, 0, 0.006, 0, 0.3);
  ctx.enableShadows(statGroup, true, true);
  root.add(statGroup);
  ctx.tagVocab(statGroup, 'aligned_stationery');

  // --- 3) FINISHED GIFT / CRAFT PROJECT BOX ("done things") (Center-Right: x = 1.25) ---
  const projectGroup = new THREE.Group();
  projectGroup.position.set(1.25, 0.04, 0.25);

  const boxMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.42,
      clearcoat: 0.25,
    })
  );
  const ribbonMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4, metalness: 0.12 })
  );

  const giftBody = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.78, 1.05, 1.78)), boxMat);
  giftBody.position.y = 0.525;
  const giftLid = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.88, 0.26, 1.88)), boxMat);
  giftLid.position.y = 1.12;
  const ribX = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.92, 1.26, 0.22)), ribbonMat);
  ribX.position.y = 0.64;
  const ribZ = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.22, 1.26, 1.92)), ribbonMat);
  ribZ.position.y = 0.64;

  // Symmetric ribbon bow loops on top
  [-1, 1].forEach((s) => {
    const loop = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.26, 0.075, 10, 18)), ribbonMat);
    loop.position.set(s * 0.26, 1.42, 0);
    loop.rotation.y = s * 0.25;
    loop.rotation.z = s * -0.45;
    projectGroup.add(loop);
  });
  const knot = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.14, 12, 10)), ribbonMat);
  knot.position.y = 1.32;

  projectGroup.add(giftBody, giftLid, ribX, ribZ, knot);
  addContactShadow(ctx, projectGroup, 2.35, 2.35, 0, 0.006, 0, 0.36);
  ctx.enableShadows(projectGroup, true, true);
  root.add(projectGroup);
  ctx.tagVocab(projectGroup, 'finished_project');

  // --- 4) SQUARED PAPER STACK & FOUNTAIN PEN (Right: x = 3.55) ---
  const paperGroup = new THREE.Group();
  paperGroup.position.set(3.55, 0.04, 0.2);

  const paperStack = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.85, 0.42, 2.4)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 }))
  );
  paperStack.position.y = 0.21;
  const topTex = makePaperTopTexture(localTextures);
  const topPage = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(1.82, 2.36)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.88 }))
  );
  topPage.rotation.x = -Math.PI / 2;
  topPage.position.y = 0.425;

  // Classic fountain pen aligned horizontally along top edge
  const penBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.055, 0.05, 1.35, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.55 }))
  );
  penBody.rotation.z = Math.PI / 2;
  penBody.position.set(0, 0.48, -0.78);
  const penBand = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12)),
    brassMat
  );
  penBand.rotation.z = Math.PI / 2;
  penBand.position.set(-0.2, 0.48, -0.78);

  paperGroup.add(paperStack, topPage, penBody, penBand);
  addContactShadow(ctx, paperGroup, 2.3, 2.85, 0, 0.006, 0, 0.34);
  ctx.enableShadows(paperGroup, true, true);
  root.add(paperGroup);
  ctx.tagVocab(paperGroup, 'squared_papers');

  // --- 5) BRASS DESK LAMP & MAGNIFYING GLASS ("seem to have") ---
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-4.95, 0, -1.6);

  const lBase = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.18, 20)), brassMat);
  lBase.position.y = 0.09;
  const lStem = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.075, 0.09, 2.75, 12)), brassMat);
  lStem.position.set(-0.1, 1.45, 0);
  lStem.rotation.z = -0.18;
  const lArm = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.065, 0.065, 1.55, 12)), brassMat);
  lArm.position.set(0.65, 2.85, 0.35);
  lArm.rotation.z = Math.PI / 2 - 0.25;
  lArm.rotation.y = -0.4;
  const shadeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide })
  );
  const shade = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.68, 0.75, 18, 1, true)), shadeMat);
  shade.position.set(1.25, 2.55, 0.65);
  shade.rotation.z = -0.48;
  shade.rotation.x = 0.22;
  const bulbMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    })
  );
  const bulb = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.2, 12, 10)), bulbMat);
  bulb.position.set(1.3, 2.42, 0.68);
  lampGroup.add(lBase, lStem, lArm, shade, bulb);
  addContactShadow(ctx, lampGroup, 1.8, 1.8, 0, 0.005, 0, 0.36);

  // Subtle hovering magnifying glass sweeping over the finished desk during inspection
  const magGroup = new THREE.Group();
  const magRing = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.55, 0.075, 12, 24)), brassMat);
  const magLens = new THREE.Mesh(
    ctx.registerGeo(new THREE.CircleGeometry(0.52, 24)),
    ctx.registerMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.34,
        roughness: 0.08,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  magLens.renderOrder = 10;
  const magHandle = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.62 }))
  );
  magHandle.position.set(0.75, -0.75, 0);
  magHandle.rotation.z = Math.PI / 4;
  magGroup.add(magRing, magLens, magHandle);
  magGroup.rotation.x = -0.35;
  magGroup.position.set(-1.0, 2.05, 1.25);
  root.add(lampGroup, magGroup);

  ctx.enableShadows(lampGroup, true, true);
  ctx.tagVocab(lampGroup, 'seem_lamp');
  ctx.tagVocab(magGroup, 'seem_lamp');

  // --- COZY SIDE PROPS (ceramic mug & mini succulent) ---
  const mugGroup = new THREE.Group();
  mugGroup.position.set(5.2, 0, -1.65);
  const mugBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.42, 0.38, 0.92, 16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 }))
  );
  mugBody.position.y = 0.46;
  const mugEar = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.22, 0.06, 8, 14, Math.PI)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 }))
  );
  mugEar.rotation.z = -Math.PI / 2;
  mugEar.position.set(0.4, 0.48, 0);
  mugGroup.add(mugBody, mugEar);
  addContactShadow(ctx, mugGroup, 1.2, 1.2, 0, 0.005, 0, 0.3);
  ctx.enableShadows(mugGroup, true, true);
  root.add(mugGroup);

  // --- GREEN CHECKMARK ORBS OVER EACH NEAT STATION ---
  const orbPositions: [number, number, number, string][] = [
    [-3.35, 2.35, 0.05, 'stacked_books'],
    [-1.05, 1.45, 0.3, 'aligned_stationery'],
    [1.25, 2.35, 0.25, 'finished_project'],
    [3.55, 1.45, 0.2, 'squared_papers'],
  ];
  const checkOrbs = orbPositions.map(([ox, oy, oz, vid]) => {
    const sp = makeCheckOrb(ctx, localTextures, '#10b981');
    sp.position.set(ox, oy, oz);
    root.add(sp);
    ctx.tagVocab(sp, vid);
    return { sp, baseY: oy };
  });

  // Gentle golden sparkles celebrating the spotless finish
  const SPARKLE_COUNT = 28;
  const sparkleGeo = ctx.registerGeo(new THREE.OctahedronGeometry(0.065, 0));
  const sparkleMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0x34d399,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    })
  );
  const sparkleInst = new THREE.InstancedMesh(sparkleGeo, sparkleMat, SPARKLE_COUNT);
  sparkleInst.frustumCulled = false;
  root.add(sparkleInst);

  // --- FLOATING BADGES ---
  const badgeInspect = makeBadge(
    ctx,
    localTextures,
    'YOU SEEM TO HAVE...',
    'đang kiểm tra bàn làm việc gọn gàng',
    '#f59e0b'
  );
  badgeInspect.position.set(0, 5.45, -1.5);
  root.add(badgeInspect);
  ctx.tagVocab(badgeInspect, 'seem_lamp');

  const badgeDone = makeBadge(
    ctx,
    localTextures,
    'DONE THINGS VERY NEATLY ✓',
    'mọi thứ đều ngay ngắn & hoàn tất chỉn chu',
    '#10b981'
  );
  badgeDone.position.set(0, 5.45, -1.5);
  root.add(badgeDone);
  ctx.tagVocab(badgeDone, 'checklist_board');

  const update = (progress: number, elapsed: number) => {
    const inspectT = smoothRange(progress, 0.0, 0.62);
    const gridReveal = smoothRange(progress, 0.25, 0.58);
    const checkReveal = smoothRange(progress, 0.42, 0.85);

    // Magnifying glass gracefully glides left -> right admiring each neat station
    magGroup.position.x = THREE.MathUtils.lerp(-3.1, 3.1, inspectT);
    magGroup.position.y = 1.98 + Math.sin(elapsed * 2.2) * 0.08 + Math.sin(inspectT * Math.PI) * 0.35;
    magGroup.position.z = 1.35 + Math.cos(inspectT * Math.PI) * 0.25;
    magGroup.visible = progress < 0.88;

    // Alignment grid fades cleanly in during observation
    gridMat.opacity = 0.2 + gridReveal * 0.55;

    // Checkmark orbs pop in smoothly over each finished station
    checkOrbs.forEach((c, i) => {
      const localT = smoothRange(checkReveal, i * 0.16, Math.min(1, i * 0.16 + 0.42));
      const pop = localT * (0.95 + Math.sin(elapsed * 2.8 + i) * 0.05);
      c.sp.scale.setScalar(Math.max(0.01, pop * 0.68));
      c.sp.position.y = c.baseY + Math.sin(elapsed * 2.4 + i) * 0.06;
      c.sp.visible = localT > 0.02;
    });

    // Subtle celebration sparkles above the neat desk
    for (let i = 0; i < SPARKLE_COUNT; i++) {
      const ang = (i / SPARKLE_COUNT) * Math.PI * 2 + elapsed * 0.35;
      const sx = Math.cos(ang) * (2.6 + (i % 3) * 0.85);
      const sz = Math.sin(ang) * 1.45;
      const sy = 1.8 + (i % 4) * 0.42 + Math.sin(elapsed * 2.5 + i) * 0.18;
      _dummy.position.set(sx, sy, sz);
      _dummy.rotation.set(elapsed + i, elapsed * 1.2 + i, 0);
      _dummy.scale.setScalar(Math.max(0.01, checkReveal * (0.55 + (i % 3) * 0.22)));
      _dummy.updateMatrix();
      sparkleInst.setMatrixAt(i, _dummy.matrix);
    }
    sparkleInst.instanceMatrix.needsUpdate = true;

    // Lamp glow warms gently
    bulbMat.emissiveIntensity = 0.75 + Math.sin(elapsed * 2.0) * 0.12 + inspectT * 0.35;

    const isDone = progress >= 0.52;
    badgeInspect.visible = !isDone;
    badgeDone.visible = isDone;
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
