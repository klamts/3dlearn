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
    g.fillStyle = 'rgba(18, 22, 32, 0.92)';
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
  sp.renderOrder = 22;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeKraftTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#c8a27a';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(130, 90, 52, 0.14)';
    for (let i = 0; i < 420; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      g.fillRect(x, y, 4 + (i % 6), 2);
    }
    g.strokeStyle = 'rgba(255, 248, 235, 0.18)';
    g.lineWidth = 4;
    g.strokeRect(10, 10, 236, 236);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeTagTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#fdfaf2';
    roundRect(g, 4, 4, 248, 120, 16);
    g.fill();
    g.strokeStyle = '#e11d48';
    g.lineWidth = 6;
    roundRect(g, 12, 12, 232, 104, 12);
    g.stroke();
    g.fillStyle = '#9f1239';
    g.beginPath();
    g.arc(36, 64, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0f172a';
    g.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('NEATLY TIED', 142, 54);
    g.fillStyle = '#10b981';
    g.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('✓ ALL SET', 142, 86);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

export function buildTieUpNeatlyScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm cozy sunlit craft studio atmosphere
  const bg = '#eee7dc';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.016);

  const hemi = new THREE.HemisphereLight('#fffdf8', '#7d6b56', 0.96);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d6', 1.9);
  sun.position.set(7.5, 14, 10);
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

  const rimFill = new THREE.DirectionalLight('#cbd5e1', 0.44);
  rimFill.position.set(-8, 6, -3);
  root.add(rimFill);

  // --- CRAFT TABLE & TEAL CUTTING MAT ---
  const desk = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(46, 36)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xa67e56, roughness: 0.78 }))
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.01;
  desk.receiveShadow = true;
  root.add(desk);

  const matBase = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(8.2, 0.05, 4.9)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x356262, roughness: 0.92 }))
  );
  matBase.position.set(0, 0.025, 0.1);
  matBase.receiveShadow = true;
  root.add(matBase);

  const backWall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 12, 0.4)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.94 }))
  );
  backWall.position.set(0, 5.5, -4.8);
  backWall.receiveShadow = true;
  root.add(backWall);

  // --- HERO WRAPPED KRAFT PARCEL ---
  const parcelGroup = new THREE.Group();
  parcelGroup.position.set(0, 0.05, 0.15);
  const PW = 3.2;
  const PH = 1.24;
  const PD = 2.35;

  const kraftTex = makeKraftTexture(localTextures);
  const kraftMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: kraftTex, roughness: 0.86 }));
  const foldSeamMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x9b754f, roughness: 0.92 }));

  const box = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(PW, PH, PD)), kraftMat);
  box.position.y = PH / 2;
  parcelGroup.add(box);

  // Crisp paper end-fold triangles hinting hand-wrapped craft box
  [-1, 1].forEach((side) => {
    const seam = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.03, PH * 0.65, PD * 0.92)), foldSeamMat);
    seam.position.set(side * (PW / 2 + 0.01), PH / 2, 0);
    parcelGroup.add(seam);
  });

  addContactShadow(ctx, parcelGroup, PW + 0.85, PD + 0.85, 0, 0.006, 0, 0.36);
  ctx.enableShadows(parcelGroup, true, true);
  root.add(parcelGroup);
  ctx.tagVocab(parcelGroup, 'kraft_parcel');

  // --- CINCHING RIBBON STRAPS ("tie up") ---
  const ribbonMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      roughness: 0.34,
      metalness: 0.12,
      clearcoat: 0.45,
      clearcoatRoughness: 0.28,
    })
  );
  const strapGroup = new THREE.Group();
  strapGroup.position.set(0, 0.05, 0.15);

  const strapX = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(PW + 0.12, PH + 0.1, 0.32)), ribbonMat);
  strapX.position.y = PH / 2 + 0.01;
  const strapZ = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.32, PH + 0.1, PD + 0.12)), ribbonMat);
  strapZ.position.y = PH / 2 + 0.01;
  strapGroup.add(strapX, strapZ);
  ctx.enableShadows(strapGroup, true, true);
  root.add(strapGroup);
  ctx.tagVocab(strapGroup, 'ribbon_straps');

  // --- ANIMATED SYMMETRIC BOW & TAILS ("neatly") ---
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.05 + PH + 0.06, 0.15);

  const knot = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.24, 16, 14)), ribbonMat);
  knot.scale.set(1.08, 0.82, 1.0);
  knot.position.y = 0.12;
  bowGroup.add(knot);

  const loopL = new THREE.Group();
  loopL.position.set(-0.12, 0.16, 0);
  const loopMeshL = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.46, 0.12, 12, 24)), ribbonMat);
  loopMeshL.position.set(-0.4, 0.16, 0);
  loopMeshL.scale.set(1.12, 0.72, 1.0);
  loopMeshL.rotation.z = 0.32;
  loopL.add(loopMeshL);

  const loopR = new THREE.Group();
  loopR.position.set(0.12, 0.16, 0);
  const loopMeshR = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.46, 0.12, 12, 24)), ribbonMat);
  loopMeshR.position.set(0.4, 0.16, 0);
  loopMeshR.scale.set(1.12, 0.72, 1.0);
  loopMeshR.rotation.z = -0.32;
  loopR.add(loopMeshR);

  // Gracefully curving trailing ends resting down toward +Z edge
  const tailGeoL = ctx.registerGeo(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.1, 0.12),
        new THREE.Vector3(-0.45, 0.02, 0.56),
        new THREE.Vector3(-0.78, -0.02, 0.94),
      ]),
      14,
      0.085,
      8,
      false
    )
  );
  const tailGeoR = ctx.registerGeo(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.08, 0.1, 0.12),
        new THREE.Vector3(0.48, 0.02, 0.54),
        new THREE.Vector3(0.84, -0.02, 0.9),
      ]),
      14,
      0.085,
      8,
      false
    )
  );
  const tailL = new THREE.Mesh(tailGeoL, ribbonMat);
  const tailR = new THREE.Mesh(tailGeoR, ribbonMat);

  bowGroup.add(loopL, loopR, tailL, tailR);
  ctx.enableShadows(bowGroup, true, true);
  root.add(bowGroup);
  ctx.tagVocab(bowGroup, 'neatly_bow');

  // --- GIFT TAG ("NEATLY TIED ✓") ---
  const tagGroup = new THREE.Group();
  tagGroup.position.set(1.05, 0.05 + PH + 0.04, 0.62);
  tagGroup.rotation.y = -0.32;
  const tagTex = makeTagTexture(localTextures);
  const tagCard = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.1, 0.04, 0.56)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.78 }))
  );
  const stringCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.55, 0.02, -0.22),
    new THREE.Vector3(-0.85, 0.08, -0.38),
    new THREE.Vector3(-1.05, 0.12, -0.45),
  ]);
  const tagString = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(stringCurve, 10, 0.02, 6, false)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }))
  );
  tagGroup.add(tagCard, tagString);
  ctx.enableShadows(tagGroup, true, true);
  root.add(tagGroup);
  ctx.tagVocab(tagGroup, 'parcel_tag');

  // --- WOODEN RIBBON SPOOL (Left: x = -3.35) ---
  const spoolGroup = new THREE.Group();
  spoolGroup.position.set(-3.35, 0.05, -0.35);
  const spoolWood = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c5434, roughness: 0.66 }));
  const flangeGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 22));
  const fBot = new THREE.Mesh(flangeGeo, spoolWood);
  fBot.position.y = 0.06;
  const fTop = new THREE.Mesh(flangeGeo, spoolWood);
  fTop.position.y = 1.06;
  const ribCore = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.88, 22)), ribbonMat);
  ribCore.position.y = 0.56;
  spoolGroup.add(fBot, fTop, ribCore);

  // Unspooling crimson ribbon lead running gently toward the parcel
  const leadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.52, 0.28, 0.15),
    new THREE.Vector3(1.15, 0.06, 0.45),
    new THREE.Vector3(1.72, 0.05, 0.48),
  ]);
  const leadRibbon = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(leadCurve, 14, 0.065, 8, false)),
    ribbonMat
  );
  spoolGroup.add(leadRibbon);

  addContactShadow(ctx, spoolGroup, 1.7, 1.7, 0, 0.006, 0, 0.34);
  ctx.enableShadows(spoolGroup, true, true);
  root.add(spoolGroup);
  ctx.tagVocab(spoolGroup, 'twine_spool');

  // --- CRAFT SCISSORS (Right: x = 3.15) ---
  const scisGroup = new THREE.Group();
  scisGroup.position.set(3.05, 0.09, 0.55);
  scisGroup.rotation.y = 0.45;
  const steelMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 }));
  const brassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.28, metalness: 0.82 }));

  [-0.14, 0.14].forEach((ang, i) => {
    const blade = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.05, 1.25)), steelMat);
    blade.position.set(i === 0 ? -0.02 : 0.02, i === 0 ? 0.03 : 0.06, -0.45);
    blade.rotation.y = ang;
    const handle = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.24, 0.055, 8, 18)), brassMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(i === 0 ? -0.26 : 0.26, 0.05, 0.55);
    const stem = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.05, 0.48)), brassMat);
    stem.position.set(i === 0 ? -0.14 : 0.14, 0.05, 0.22);
    stem.rotation.y = i === 0 ? -0.35 : 0.35;
    scisGroup.add(blade, handle, stem);
  });
  const pivotScrew = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10)), brassMat);
  pivotScrew.position.set(0, 0.06, 0);
  scisGroup.add(pivotScrew);
  addContactShadow(ctx, scisGroup, 1.3, 2.2, 0, -0.03, 0, 0.28);
  ctx.enableShadows(scisGroup, true, true);
  root.add(scisGroup);
  ctx.tagVocab(scisGroup, 'craft_scissors');

  // --- KRAFT PAPER ROLL PROP (Back Right for studio depth) ---
  const rollGroup = new THREE.Group();
  rollGroup.position.set(3.25, 0.34, -1.65);
  rollGroup.rotation.y = -0.22;
  const pRoll = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.34, 0.34, 2.7, 18)),
    kraftMat
  );
  pRoll.rotation.z = Math.PI / 2;
  rollGroup.add(pRoll);
  addContactShadow(ctx, rollGroup, 3.0, 0.9, 0, -0.28, 0, 0.28);
  ctx.enableShadows(rollGroup, true, true);
  root.add(rollGroup);

  // --- FLOATING BADGES ---
  const badgeTry = makeBadge(
    ctx,
    localTextures,
    'TRYING TO TIE IT UP...',
    'kiểu như đang cố buộc gói lại ngay ngắn',
    '#f59e0b'
  );
  badgeTry.position.set(0, 3.45, -0.35);
  root.add(badgeTry);
  ctx.tagVocab(badgeTry, 'ribbon_straps');

  const badgeTied = makeBadge(
    ctx,
    localTextures,
    'TIED UP NEATLY ✓',
    'đã buộc thắt nơ cân đối và gọn gàng',
    '#10b981'
  );
  badgeTied.position.set(0, 3.45, -0.35);
  root.add(badgeTied);
  ctx.tagVocab(badgeTied, 'neatly_bow');

  const update = (progress: number, elapsed: number) => {
    const strapTight = smoothRange(progress, 0.08, 0.48);
    const bowTie = smoothRange(progress, 0.38, 0.84);
    const tagReveal = smoothRange(progress, 0.72, 0.98);

    // Loose straps start wide/lifted & cinch smoothly snug around the kraft parcel
    const looseScale = THREE.MathUtils.lerp(1.16, 1.0, strapTight);
    strapX.scale.set(looseScale, THREE.MathUtils.lerp(1.18, 1.0, strapTight), 1.0);
    strapZ.scale.set(1.0, THREE.MathUtils.lerp(1.18, 1.0, strapTight), looseScale);
    strapGroup.position.y = 0.05 + (1 - strapTight) * Math.sin(elapsed * 3.2) * 0.04;

    // Bow loops bloom symmetrically and settle tight as they're tied neatly
    const bScale = Math.max(0.01, bowTie);
    bowGroup.scale.setScalar(bScale);
    bowGroup.visible = bowTie > 0.02;
    const wiggle = (1 - bowTie) * Math.sin(elapsed * 6) * 0.25;
    loopL.rotation.z = THREE.MathUtils.lerp(-0.45, 0.0, bowTie) + wiggle;
    loopR.rotation.z = THREE.MathUtils.lerp(0.45, 0.0, bowTie) - wiggle;

    // Gift tag pops gently in once neatly tied
    tagGroup.scale.setScalar(Math.max(0.01, tagReveal));
    tagGroup.visible = tagReveal > 0.03;

    // Unspooling ribbon fades away neatly once cut & tied
    leadRibbon.visible = progress < 0.78;

    const isDone = progress >= 0.56;
    badgeTry.visible = !isDone;
    badgeTied.visible = isDone;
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
