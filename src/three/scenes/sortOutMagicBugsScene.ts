import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _vTmp = new THREE.Vector3();
const _vStart = new THREE.Vector3();
const _vEnd = new THREE.Vector3();
const _vMid = new THREE.Vector3();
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
  canvas.width = 560;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(18, 16, 30, 0.92)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    roundRect(g, 14, 14, 532, 100, 22);
    g.fill();
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.arc(52, 64, 11, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#f8fafc';
    g.font = 'bold 35px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(title, 80, 49);

    g.fillStyle = '#d4d4d8';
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
  sp.scale.set(3.8, 0.9, 1);
  sp.renderOrder = 24;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeLetterTileTexture(
  localTextures: THREE.CanvasTexture[],
  letter: string,
  accentHex: string,
  bgHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = bgHex;
    roundRect(g, 8, 8, 240, 240, 32);
    g.fill();

    g.strokeStyle = accentHex;
    g.lineWidth = 14;
    roundRect(g, 18, 18, 220, 220, 24);
    g.stroke();

    g.fillStyle = accentHex;
    g.font = '800 164px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeLetterOrbSprite(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  letter: string,
  colorHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = colorHex;
    g.beginPath();
    g.arc(80, 80, 66, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 10;
    g.stroke();

    g.fillStyle = '#ffffff';
    g.font = '800 88px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, 80, 85);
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
  sp.scale.set(0.76, 0.76, 1);
  sp.renderOrder = 18;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeSpellPageTexture(
  localTextures: THREE.CanvasTexture[],
  isRight: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#f5ead2';
    g.fillRect(0, 0, 256, 320);

    g.strokeStyle = '#a16207';
    g.lineWidth = 6;
    g.strokeRect(14, 14, 228, 292);

    if (!isRight) {
      g.strokeStyle = '#7c3aed';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(128, 120, 56, 0, Math.PI * 2);
      g.stroke();
      // Star glyph
      g.fillStyle = '#eab308';
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 44 : 18;
        if (i === 0) g.moveTo(128 + Math.cos(a) * r, 120 + Math.sin(a) * r);
        else g.lineTo(128 + Math.cos(a) * r, 120 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();

      g.fillStyle = '#5b21b6';
      g.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('MAGIC', 128, 222);
      g.fillStyle = '#78716c';
      g.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
      g.fillText('SPELLBOOK', 128, 256);
    } else {
      g.fillStyle = '#57534e';
      g.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('A · B · C', 128, 92);

      g.fillStyle = '#94a3b8';
      for (let i = 0; i < 6; i++) {
        g.fillRect(42, 134 + i * 24, i % 2 === 0 ? 172 : 140, 8);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

interface BugRig {
  group: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  letterSprite: THREE.Sprite;
  messyAnchor: THREE.Vector3;
  fidgetAnchor: THREE.Vector3;
  tidyAnchor: THREE.Vector3;
  phaseOffset: number;
  arcSign: number;
}

function buildMagicBug(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  letter: string,
  shellHex: number,
  accentHex: number,
  badgeHex: string,
  variant: 'spots' | 'lantern' | 'stripes'
): Omit<BugRig, 'messyAnchor' | 'fidgetAnchor' | 'tidyAnchor' | 'phaseOffset' | 'arcSign'> {
  const group = new THREE.Group();

  const shellMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: shellHex,
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
    })
  );
  const darkMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.65, metalness: 0.15 })
  );
  const accentMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.35,
      metalness: 0.4,
      emissive: variant === 'lantern' ? accentHex : 0x000000,
      emissiveIntensity: variant === 'lantern' ? 0.65 : 0,
    })
  );
  const wingMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: accentHex,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.56,
      roughness: 0.15,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const eyeWhiteMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
  );

  // Primary abdomen / shell
  const body = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.46, 20, 16)),
    shellMat
  );
  body.scale.set(0.95, 0.72, 1.24);
  body.position.set(0, 0.1, -0.06);
  group.add(body);

  // Center wing seam line
  const seam = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.035, 0.08, 0.95)),
    darkMat
  );
  seam.position.set(0, 0.39, -0.1);
  group.add(seam);

  // Variant decoration
  if (variant === 'spots') {
    const spotGeo = ctx.registerGeo(new THREE.SphereGeometry(0.085, 10, 8));
    [
      [-0.22, 0.34, 0.08],
      [0.22, 0.34, 0.08],
      [-0.26, 0.28, -0.24],
      [0.26, 0.28, -0.24],
    ].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(spotGeo, darkMat);
      sp.scale.set(1, 0.45, 1);
      sp.position.set(sx, sy, sz);
      group.add(sp);
    });
  } else if (variant === 'lantern') {
    const tailBulb = new THREE.Mesh(
      ctx.registerGeo(new THREE.SphereGeometry(0.24, 14, 12)),
      accentMat
    );
    tailBulb.position.set(0, 0.06, -0.58);
    group.add(tailBulb);
  } else {
    [-0.18, 0.06].forEach((sz) => {
      const band = new THREE.Mesh(
        ctx.registerGeo(new THREE.TorusGeometry(0.37, 0.065, 8, 18)),
        accentMat
      );
      band.position.set(0, 0.1, sz);
      band.scale.set(1.06, 0.84, 1);
      group.add(band);
    });
  }

  // Collar + Head (facing +Z toward viewer)
  const collar = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.26, 0.31, 0.2, 14)),
    darkMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.06, 0.42);
  group.add(collar);

  const head = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.27, 16, 14)),
    darkMat
  );
  head.position.set(0, 0.1, 0.62);
  group.add(head);

  // Glossy eyes
  const eyeGeo = ctx.registerGeo(new THREE.SphereGeometry(0.085, 12, 10));
  const pupilGeo = ctx.registerGeo(new THREE.SphereGeometry(0.045, 8, 8));
  [-0.13, 0.13].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(ex, 0.16, 0.82);
    group.add(eye);
    const pupil = new THREE.Mesh(pupilGeo, darkMat);
    pupil.position.set(ex, 0.16, 0.89);
    group.add(pupil);
  });

  // Curved antennae
  const tipGeo = ctx.registerGeo(new THREE.SphereGeometry(0.055, 8, 8));
  [-1, 1].forEach((s) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.1, 0.3, 0.66),
      new THREE.Vector3(s * 0.24, 0.56, 0.78),
      new THREE.Vector3(s * 0.36, 0.66, 0.9),
    ]);
    const ant = new THREE.Mesh(
      ctx.registerGeo(new THREE.TubeGeometry(curve, 10, 0.024, 6, false)),
      darkMat
    );
    group.add(ant);
    const tip = new THREE.Mesh(tipGeo, accentMat);
    tip.position.set(s * 0.36, 0.66, 0.9);
    group.add(tip);
  });

  // 6 tiny legs tucked under shell
  const legGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.03, 0.024, 0.24, 6));
  [-0.26, 0.0, 0.22].forEach((lz) => {
    [-1, 1].forEach((s) => {
      const leg = new THREE.Mesh(legGeo, darkMat);
      leg.position.set(s * 0.34, -0.17, lz);
      leg.rotation.z = s * -0.45;
      group.add(leg);
    });
  });

  // Translucent fluttering wing pivots
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.45, 0.36, 0.88, 0.12);
  wingShape.quadraticCurveTo(0.92, -0.22, 0.35, -0.28);
  wingShape.quadraticCurveTo(0.08, -0.18, 0, 0);
  const wingGeo = ctx.registerGeo(new THREE.ShapeGeometry(wingShape, 12));

  const wingL = new THREE.Group();
  wingL.position.set(-0.14, 0.36, 0.14);
  const meshWL = new THREE.Mesh(wingGeo, wingMat);
  meshWL.scale.x = -1;
  meshWL.rotation.x = -Math.PI / 2;
  meshWL.renderOrder = 8;
  wingL.add(meshWL);
  group.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.14, 0.36, 0.14);
  const meshWR = new THREE.Mesh(wingGeo, wingMat);
  meshWR.rotation.x = -Math.PI / 2;
  meshWR.renderOrder = 8;
  wingR.add(meshWR);
  group.add(wingR);

  // Floating A / B / C orb badge right above the bug
  const letterSprite = makeLetterOrbSprite(ctx, localTextures, letter, badgeHex);
  letterSprite.position.set(0, 1.08, 0.15);
  group.add(letterSprite);

  ctx.enableShadows(group, true, true);
  // Keep translucent wings shadow-free so they look crisp
  meshWL.castShadow = false;
  meshWR.castShadow = false;

  return { group, wingL, wingR, letterSprite };
}

export function buildSortOutMagicBugsScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm sunlit enchanted study room atmosphere
  const bg = '#ece4d5';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.017);

  const hemi = new THREE.HemisphereLight('#fffbf0', '#6d5e7a', 0.96);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff0c8', 1.85);
  sun.position.set(7.5, 14, 9.5);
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

  const magicFill = new THREE.DirectionalLight('#c4b5fd', 0.55);
  magicFill.position.set(-8, 6, -4);
  root.add(magicFill);

  // --- SUNLIT STUDY TABLE & BACK WALL ---
  const desk = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(44, 34)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x9f7a53, roughness: 0.8 }))
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.01;
  desk.receiveShadow = true;
  root.add(desk);

  const backWall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 12, 0.4)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd8dfd3, roughness: 0.94 }))
  );
  backWall.position.set(0, 5.5, -5.8);
  backWall.receiveShadow = true;
  root.add(backWall);

  const wainscot = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 1.35, 0.5)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x705136, roughness: 0.78 }))
  );
  wainscot.position.set(0, 0.65, -5.65);
  root.add(wainscot);

  // --- UNTIDY STUDY PROPS (scattered notes, tilted box, tipped jar & fern) ---
  const untidyGroup = new THREE.Group();
  root.add(untidyGroup);

  const paperColors = [0xfef3c7, 0xe0e7ff, 0xfce7f3, 0xfdf2e9];
  const noteConfigs: [number, number, number, number, number][] = [
    [-4.1, 0.025, 1.85, 0.42, 1.15],
    [-1.4, 0.025, 2.35, -0.35, 0.95],
    [1.65, 0.025, 2.25, 0.58, 1.05],
    [4.25, 0.025, 1.65, -0.48, 1.2],
    [0.25, 0.025, -2.55, 0.25, 1.1],
  ];
  noteConfigs.forEach(([nx, ny, nz, ry, sc], idx) => {
    const sheet = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(0.95 * sc, 0.03, 0.7 * sc)),
      ctx.registerMat(
        new THREE.MeshStandardMaterial({ color: paperColors[idx % paperColors.length], roughness: 0.88 })
      )
    );
    sheet.position.set(nx, ny, nz);
    sheet.rotation.y = ry;
    untidyGroup.add(sheet);
  });

  // Crooked wooden tray lid behind center perch
  const trayWoodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.72 }));
  const tiltedBox = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(2.1, 0.36, 1.2)),
    trayWoodMat
  );
  tiltedBox.position.set(1.5, 0.18, -3.15);
  tiltedBox.rotation.y = -0.32;
  untidyGroup.add(tiltedBox);
  addContactShadow(ctx, untidyGroup, 2.5, 1.5, 1.5, 0.005, -3.15, 0.3);

  // Small tipped glass fairy jar + popped cork on right
  const jarGroup = new THREE.Group();
  jarGroup.position.set(4.9, 0.44, -0.4);
  jarGroup.rotation.z = Math.PI / 2 - 0.18;
  jarGroup.rotation.y = 0.52;
  const jarBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 18)),
    ctx.registerMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc4b5fd,
        transparent: true,
        opacity: 0.38,
        roughness: 0.12,
        clearcoat: 1.0,
        depthWrite: false,
      })
    )
  );
  jarBody.renderOrder = 6;
  const jarRim = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.32, 0.06, 8, 16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45, metalness: 0.65 }))
  );
  jarRim.rotation.x = Math.PI / 2;
  jarRim.position.y = 0.54;
  jarGroup.add(jarBody, jarRim);
  untidyGroup.add(jarGroup);

  const cork = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.26, 0.22, 0.28, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xb48453, roughness: 0.92 }))
  );
  cork.position.set(5.4, 0.22, 0.65);
  cork.rotation.z = 1.25;
  cork.rotation.y = 0.4;
  untidyGroup.add(cork);
  addContactShadow(ctx, untidyGroup, 1.6, 1.0, 4.9, 0.005, -0.4, 0.28);

  // Small potted study fern in back-right corner for depth
  const potGroup = new THREE.Group();
  potGroup.position.set(5.4, 0, -3.2);
  const pot = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.55, 0.4, 0.85, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xb45339, roughness: 0.82 }))
  );
  pot.position.y = 0.425;
  potGroup.add(pot);
  const leafMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x3f7a4c, roughness: 0.78 }));
  const leafGeo = ctx.registerGeo(new THREE.ConeGeometry(0.18, 0.9, 6));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(leafGeo, leafMat);
    frond.position.set(Math.cos(a) * 0.24, 1.08, Math.sin(a) * 0.24);
    frond.rotation.z = -Math.cos(a) * 0.62;
    frond.rotation.x = Math.sin(a) * 0.62;
    potGroup.add(frond);
  }
  addContactShadow(ctx, potGroup, 1.4, 1.4, 0, 0.005, 0, 0.34);
  untidyGroup.add(potGroup);

  ctx.enableShadows(untidyGroup, true, true);
  jarBody.castShadow = false;
  ctx.tagVocab(untidyGroup, 'untidy_study');

  // --- OPEN MAGIC SPELLBOOK + SPARKLE SWIRL ---
  const magicGroup = new THREE.Group();
  magicGroup.position.set(-4.9, 0, -1.6);
  magicGroup.rotation.y = 0.42;
  const coverMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.62 }));
  const spine = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.28, 0.16, 1.85)), coverMat);
  spine.position.y = 0.08;
  const covL = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.12, 1.82)), coverMat);
  covL.position.set(-0.62, 0.12, 0);
  covL.rotation.z = 0.08;
  const covR = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.12, 1.82)), coverMat);
  covR.position.set(0.62, 0.12, 0);
  covR.rotation.z = -0.08;

  const pageTexL = makeSpellPageTexture(localTextures, false);
  const pageTexR = makeSpellPageTexture(localTextures, true);
  const pageL = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.06, 0.14, 1.66)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: pageTexL, roughness: 0.85 }))
  );
  pageL.position.set(-0.58, 0.22, 0);
  pageL.rotation.z = 0.1;
  const pageR = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.06, 0.14, 1.66)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: pageTexR, roughness: 0.85 }))
  );
  pageR.position.set(0.58, 0.22, 0);
  pageR.rotation.z = -0.1;

  magicGroup.add(spine, covL, covR, pageL, pageR);
  addContactShadow(ctx, magicGroup, 2.8, 2.3, 0, 0.005, 0, 0.35);
  ctx.enableShadows(magicGroup, true, true);
  root.add(magicGroup);

  // Instanced magic sparkle motes floating around the room
  const SPARKLE_COUNT = 56;
  const sparkleGeo = ctx.registerGeo(new THREE.OctahedronGeometry(0.085, 0));
  const sparkleMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xa78bfa,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  const sparkleInst = new THREE.InstancedMesh(sparkleGeo, sparkleMat, SPARKLE_COUNT);
  sparkleInst.frustumCulled = false;
  const sparkleSeeds = Array.from({ length: SPARKLE_COUNT }, (_, i) => ({
    angle: (i / SPARKLE_COUNT) * Math.PI * 2,
    radius: 0.85 + (i % 7) * 0.68,
    baseY: 0.7 + ((i * 37) % 100) / 36,
    speed: 0.75 + (i % 5) * 0.22,
    scale: 0.55 + (i % 4) * 0.26,
  }));
  const tint = new THREE.Color();
  for (let i = 0; i < SPARKLE_COUNT; i++) {
    tint.setHex(i % 3 === 0 ? 0xfde047 : i % 3 === 1 ? 0xc4b5fd : 0x67e8f9);
    sparkleInst.setColorAt(i, tint);
  }
  if (sparkleInst.instanceColor) sparkleInst.instanceColor.needsUpdate = true;
  root.add(sparkleInst);
  ctx.tagVocab(magicGroup, 'magic_sparkles');
  ctx.tagVocab(sparkleInst, 'magic_sparkles');

  // --- THREE LETTERED WOODEN PERCHES: A, B, C ---
  const perchesGroup = new THREE.Group();
  root.add(perchesGroup);

  const perchDefs = [
    { letter: 'A', x: -2.8, accent: '#ef4444', hex: 0xef4444, pad: 0xfee2e2 },
    { letter: 'B', x: 0.0, accent: '#3b82f6', hex: 0x3b82f6, pad: 0xdbeafe },
    { letter: 'C', x: 2.8, accent: '#10b981', hex: 0x10b981, pad: 0xd1fae5 },
  ];
  const perchRimMats: THREE.MeshStandardMaterial[] = [];
  const woodDarkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5d3f28, roughness: 0.68 }));
  const brassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.32, metalness: 0.72 }));

  perchDefs.forEach((p) => {
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, 0.2);

    const base = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(2.05, 0.2, 1.75)),
      woodDarkMat
    );
    base.position.y = 0.1;

    const body = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(1.78, 0.74, 1.48)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c5438, roughness: 0.64 }))
    );
    body.position.y = 0.57;

    const pad = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(1.5, 0.1, 1.24)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: p.pad, roughness: 0.92 }))
    );
    pad.position.y = 0.98;

    const rimMat = ctx.registerMat(
      new THREE.MeshStandardMaterial({
        color: p.hex,
        emissive: p.hex,
        emissiveIntensity: 0.15,
        roughness: 0.32,
        metalness: 0.4,
      })
    );
    perchRimMats.push(rimMat);
    const rim = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(1.88, 0.08, 1.58)),
      rimMat
    );
    rim.position.y = 0.93;

    // Corner brass studs
    [-0.78, 0.78].forEach((cx) => {
      [-0.64, 0.64].forEach((cz) => {
        const stud = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8)), brassMat);
        stud.position.set(cx, 0.99, cz);
        pg.add(stud);
      });
    });

    // Front letter tile plate (A / B / C)
    const tileTex = makeLetterTileTexture(localTextures, p.letter, p.accent, '#fdfbf7');
    const tile = new THREE.Mesh(
      ctx.registerGeo(new THREE.PlaneGeometry(0.86, 0.86)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.4 }))
    );
    tile.position.set(0, 0.52, 0.755);

    pg.add(base, body, rim, pad, tile);
    addContactShadow(ctx, pg, 2.5, 2.1, 0, 0.005, 0, 0.38);
    perchesGroup.add(pg);
  });
  ctx.enableShadows(perchesGroup, true, true);
  ctx.tagVocab(perchesGroup, 'alphabet_perches');

  // --- GLOWING LOOP-DE-LOOP FLIGHT TRAILS ("flying about") ---
  const trailsGroup = new THREE.Group();
  root.add(trailsGroup);
  const trailMats: THREE.MeshBasicMaterial[] = [];
  const trailSpecs = [
    {
      color: 0xf87171,
      pts: [
        new THREE.Vector3(-3.4, 2.2, 0.8),
        new THREE.Vector3(-1.4, 4.0, -1.2),
        new THREE.Vector3(1.8, 3.6, 0.4),
        new THREE.Vector3(3.1, 2.8, -0.8),
      ],
    },
    {
      color: 0x60a5fa,
      pts: [
        new THREE.Vector3(-0.9, 1.8, 1.6),
        new THREE.Vector3(1.1, 3.2, 1.3),
        new THREE.Vector3(-0.8, 4.2, -0.2),
        new THREE.Vector3(-2.6, 2.6, 0.9),
      ],
    },
    {
      color: 0x34d399,
      pts: [
        new THREE.Vector3(2.9, 2.0, 1.2),
        new THREE.Vector3(0.4, 3.5, -1.6),
        new THREE.Vector3(-2.8, 3.3, -0.9),
        new THREE.Vector3(-1.8, 2.2, 1.1),
      ],
    },
  ];
  trailSpecs.forEach((tr) => {
    const curve = new THREE.CatmullRomCurve3(tr.pts);
    const mat = ctx.registerMat(
      new THREE.MeshBasicMaterial({
        color: tr.color,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    trailMats.push(mat);
    const tube = new THREE.Mesh(
      ctx.registerGeo(new THREE.TubeGeometry(curve, 32, 0.045, 6, false)),
      mat
    );
    tube.renderOrder = 4;
    trailsGroup.add(tube);
  });
  ctx.tagVocab(trailsGroup, 'flying_trails');

  // --- FIDGETING HOVER RINGS (center & under bugs while restless) ---
  const fidgetGroup = new THREE.Group();
  root.add(fidgetGroup);
  const fidgetMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const fidgetRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      ctx.registerGeo(new THREE.RingGeometry(0.62, 0.72, 24)),
      fidgetMat
    );
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 5;
    fidgetGroup.add(ring);
    fidgetRings.push(ring);
  }
  ctx.tagVocab(fidgetGroup, 'fidgeting_zone');

  // --- THREE NAUGHTY MAGIC BUGS: A, B, C ---
  const bugsRoot = new THREE.Group();
  root.add(bugsRoot);

  const bugAParts = buildMagicBug(ctx, localTextures, 'A', 0xdc2626, 0xfca5a5, '#ef4444', 'spots');
  const bugBParts = buildMagicBug(ctx, localTextures, 'B', 0x2563eb, 0xfef08a, '#3b82f6', 'lantern');
  const bugCParts = buildMagicBug(ctx, localTextures, 'C', 0x059669, 0xfacc15, '#10b981', 'stripes');

  bugsRoot.add(bugAParts.group, bugBParts.group, bugCParts.group);
  ctx.tagVocab(bugsRoot, 'naughty_bugs');

  // Messy scrambled starting positions (C on left, A on right, B hovering high center!)
  const bugs: BugRig[] = [
    {
      ...bugAParts,
      messyAnchor: new THREE.Vector3(2.55, 2.75, -0.45),
      fidgetAnchor: new THREE.Vector3(-0.35, 2.25, 0.9),
      tidyAnchor: new THREE.Vector3(-2.8, 1.28, 0.2),
      phaseOffset: 0.0,
      arcSign: 1,
    },
    {
      ...bugBParts,
      messyAnchor: new THREE.Vector3(-0.25, 3.35, 0.85),
      fidgetAnchor: new THREE.Vector3(1.85, 2.05, 1.15),
      tidyAnchor: new THREE.Vector3(0.0, 1.28, 0.2),
      phaseOffset: 2.1,
      arcSign: -1,
    },
    {
      ...bugCParts,
      messyAnchor: new THREE.Vector3(-2.65, 2.4, -0.2),
      fidgetAnchor: new THREE.Vector3(0.6, 2.65, -0.6),
      tidyAnchor: new THREE.Vector3(2.8, 1.28, 0.2),
      phaseOffset: 4.2,
      arcSign: 1,
    },
  ];

  // --- FLOATING STATE BADGES ---
  const badgeUntidy = makeBadge(
    ctx,
    localTextures,
    'UNTIDY · NAUGHTY BUGS!',
    'bay lung tung & cựa quậy không yên',
    '#f59e0b'
  );
  badgeUntidy.position.set(0, 4.7, -0.8);
  root.add(badgeUntidy);
  ctx.tagVocab(badgeUntidy, 'naughty_bugs');

  const badgeTidy = makeBadge(
    ctx,
    localTextures,
    'SORTED OUT · A, B, C!',
    'đã tự xếp hàng ngay ngắn gọn gàng',
    '#10b981'
  );
  badgeTidy.position.set(0, 3.65, -0.4);
  root.add(badgeTidy);
  ctx.tagVocab(badgeTidy, 'alphabet_perches');

  const update = (progress: number, elapsed: number) => {
    const fidgetBlend = smoothRange(progress, 0.22, 0.45);
    const sortT = smoothRange(progress, 0.42, 0.86);
    const settled = smoothRange(progress, 0.78, 1.0);
    const chaos = 1 - sortT;

    // Update each magic bug smoothly from flying about -> fidgeting -> neat A, B, C perch
    bugs.forEach((b, idx) => {
      _vStart.lerpVectors(b.messyAnchor, b.fidgetAnchor, fidgetBlend);
      _vEnd.copy(b.tidyAnchor);

      // Smooth arc lift when swooping into alphabetical order
      const arcLift = Math.sin(sortT * Math.PI) * (1.25 + idx * 0.2);
      const sideSwoop = Math.sin(sortT * Math.PI) * 0.65 * b.arcSign;

      _vMid.lerpVectors(_vStart, _vEnd, sortT);
      _vMid.y += arcLift;
      _vMid.z += sideSwoop;

      // Wild flying loops + rapid fidget jitter fade out smoothly as they settle
      const ph = elapsed * (2.6 + idx * 0.35) + b.phaseOffset;
      const orbitX = Math.sin(ph) * 0.55 * chaos;
      const orbitY = Math.cos(ph * 1.45) * 0.28 * chaos;
      const orbitZ = Math.sin(ph * 0.85) * 0.38 * chaos;
      const fidgetWiggle = Math.sin(elapsed * 15 + b.phaseOffset) * 0.16 * chaos;

      b.group.position.set(
        _vMid.x + orbitX,
        _vMid.y + orbitY,
        _vMid.z + orbitZ
      );

      // Body banks playfully while flying, then faces cleanly forward (+Z) when settled
      const flyYaw = Math.sin(ph * 0.75) * 0.55 + fidgetWiggle * 1.4;
      b.group.rotation.y = THREE.MathUtils.lerp(flyYaw, 0, sortT);
      b.group.rotation.z = THREE.MathUtils.lerp(
        Math.cos(ph) * 0.28 + fidgetWiggle,
        0,
        sortT
      );
      b.group.rotation.x = THREE.MathUtils.lerp(
        Math.sin(ph * 1.2) * 0.18,
        0,
        sortT
      );

      // Wings flutter fast while airborne, fold gently once perched neatly
      const flapSpeed = THREE.MathUtils.lerp(28, 3.5, settled);
      const flapAmp = THREE.MathUtils.lerp(0.68, 0.08, settled);
      const flap = Math.sin(elapsed * flapSpeed + b.phaseOffset) * flapAmp + 0.22 * (1 - settled);
      b.wingL.rotation.z = -flap;
      b.wingR.rotation.z = flap;

      // Position fidgeting hover ring beneath each restless bug
      const ring = fidgetRings[idx];
      ring.position.set(b.group.position.x, b.group.position.y - 0.36, b.group.position.z);
      const rPulse = 1 + Math.sin(elapsed * 8 + b.phaseOffset) * 0.16;
      ring.scale.setScalar(rPulse);
      ring.visible = chaos > 0.08;
    });

    fidgetMat.opacity = 0.58 * chaos;

    // Trail ribbons fade cleanly as bugs line up
    const trailOpacity = 0.52 * Math.max(0.1, chaos);
    for (const tm of trailMats) {
      tm.opacity = trailOpacity;
    }

    // Perch rim lights glow crisply once bugs land neatly
    for (const rm of perchRimMats) {
      rm.emissiveIntensity = 0.12 + settled * 0.78;
    }

    // Update instanced magic sparkles swirling around the room / settling into a neat halo
    for (let i = 0; i < SPARKLE_COUNT; i++) {
      const s = sparkleSeeds[i];
      const a = s.angle + elapsed * s.speed * THREE.MathUtils.lerp(1.0, 0.32, settled);
      const rad = THREE.MathUtils.lerp(s.radius, 3.6 + (i % 3) * 0.35, settled * 0.55);
      _vTmp.set(
        Math.cos(a) * rad,
        THREE.MathUtils.lerp(s.baseY + Math.sin(elapsed * 2.2 + i) * 0.24, 2.55 + (i % 5) * 0.22, settled * 0.65),
        Math.sin(a) * rad * 0.55 - 0.2
      );
      _dummy.position.copy(_vTmp);
      _dummy.rotation.set(elapsed * 1.4 + i, elapsed * 1.8 + i * 0.5, 0);
      const pulse = s.scale * (0.7 + 0.4 * Math.sin(elapsed * 4.2 + i * 1.3));
      _dummy.scale.setScalar(pulse);
      _dummy.updateMatrix();
      sparkleInst.setMatrixAt(i, _dummy.matrix);
    }
    sparkleInst.instanceMatrix.needsUpdate = true;

    const isSorted = sortT >= 0.72;
    badgeUntidy.visible = !isSorted;
    badgeTidy.visible = isSorted;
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
