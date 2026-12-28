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
  canvas.width = 600;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(15, 23, 32, 0.92)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    roundRect(g, 14, 14, 572, 100, 22);
    g.fill();
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.arc(52, 64, 11, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#f8fafc';
    g.font = 'bold 33px "Plus Jakarta Sans", system-ui, sans-serif';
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
  sp.scale.set(4.1, 0.9, 1);
  sp.renderOrder = 24;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeSpiceLabelTexture(
  localTextures: THREE.CanvasTexture[],
  initial: string,
  name: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#fdfaf2';
    roundRect(g, 8, 8, 240, 176, 18);
    g.fill();

    g.strokeStyle = accentHex;
    g.lineWidth = 10;
    roundRect(g, 16, 16, 224, 160, 12);
    g.stroke();

    // Big bold initial letter for instant alphabetical scanning
    g.fillStyle = accentHex;
    g.font = '800 84px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(initial, 128, 78);

    g.fillStyle = '#1e293b';
    g.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(name, 128, 146);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeLetterBadge(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  letter: string,
  accentHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = accentHex;
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '800 68px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, 64, 69);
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
  sp.scale.set(0.56, 0.56, 1);
  sp.renderOrder = 18;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeTileBacksplashTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#e5e7eb';
    g.fillRect(0, 0, 512, 256);
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      const offset = row % 2 === 0 ? 0 : 42;
      for (let col = -1; col < 7; col++) {
        const x = col * 85 + offset;
        g.fillStyle = '#faf9f5';
        roundRect(g, x + 2, y + 2, 81, 28, 3);
        g.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

interface SpiceSpec {
  initial: string;
  name: string;
  hex: number;
  accent: string;
  row: number; // 0 = upper (A-D), 1 = lower (G-T)
  col: number; // 0..3
}

export function buildSpicesAlphabeticallyScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm sunlit modern kitchen atmosphere
  const bg = '#efece4';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.015);

  const hemi = new THREE.HemisphereLight('#fffdf8', '#877867', 0.96);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d4', 1.88);
  sun.position.set(8, 14, 10.5);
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

  const coolFill = new THREE.DirectionalLight('#dbeafe', 0.42);
  coolFill.position.set(-8, 6, 2);
  root.add(coolFill);

  // --- KITCHEN COUNTERTOP & SUBWAY TILE BACKSPLASH ---
  const counter = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(46, 34)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xb98d62, roughness: 0.72 }))
  );
  counter.rotation.x = -Math.PI / 2;
  counter.position.y = -0.01;
  counter.receiveShadow = true;
  root.add(counter);

  const tileTex = makeTileBacksplashTexture(localTextures);
  const backsplash = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 12, 0.35)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55 }))
  );
  backsplash.position.set(0, 5.8, -3.1);
  backsplash.receiveShadow = true;
  root.add(backsplash);

  // --- TWO-TIERED WOODEN SPICE RACK ---
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0, 0, -0.75);
  const oakMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7a5131, roughness: 0.64 }));
  const backWoodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.76 }));

  const RACK_W = 6.9;
  const rackBack = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(RACK_W, 3.65, 0.16)), backWoodMat);
  rackBack.position.set(0, 1.825, -0.82);
  rackGroup.add(rackBack);

  // Side cheeks
  [-RACK_W / 2 + 0.1, RACK_W / 2 - 0.1].forEach((sx) => {
    const side = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.2, 3.65, 1.65)), oakMat);
    side.position.set(sx, 1.825, 0);
    rackGroup.add(side);
  });

  // Lower tier plank (forward) & upper tier plank (stepped higher & slightly back)
  const lowerPlank = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(RACK_W, 0.18, 1.56)), oakMat);
  lowerPlank.position.set(0, 0.18, 0.04);
  const upperPlank = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(RACK_W, 0.18, 1.15)), oakMat);
  upperPlank.position.set(0, 1.86, -0.2);

  // Sleek brass front guardrail bars so jars never slip off
  const brassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.25, metalness: 0.85 }));
  const railLow = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.035, RACK_W - 0.3, 10)), brassMat);
  railLow.rotation.z = Math.PI / 2;
  railLow.position.set(0, 0.56, 0.72);
  const railUp = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.035, RACK_W - 0.3, 10)), brassMat);
  railUp.rotation.z = Math.PI / 2;
  railUp.position.set(0, 2.24, 0.3);

  rackGroup.add(lowerPlank, upperPlank, railLow, railUp);
  addContactShadow(ctx, rackGroup, RACK_W + 0.9, 2.4, 0, 0.006, 0, 0.36);
  ctx.enableShadows(rackGroup, true, true);
  root.add(rackGroup);
  ctx.tagVocab(rackGroup, 'spice_rack');

  // --- 8 ALPHABETICALLY ORDERED SPICE JARS (A → B → C → D / G → O → P → T) ---
  const specs: SpiceSpec[] = [
    { initial: 'A', name: 'ANISE', hex: 0x5b3a29, accent: '#6d4530', row: 0, col: 0 },
    { initial: 'B', name: 'BASIL', hex: 0x3b6e3a, accent: '#2f6d31', row: 0, col: 1 },
    { initial: 'C', name: 'CINNAMON', hex: 0x9a4e26, accent: '#a44d21', row: 0, col: 2 },
    { initial: 'D', name: 'DILL', hex: 0x5e8f48, accent: '#4d7c0f', row: 0, col: 3 },
    { initial: 'G', name: 'GINGER', hex: 0xc9933b, accent: '#b45309', row: 1, col: 0 },
    { initial: 'O', name: 'OREGANO', hex: 0x4e6638, accent: '#3f6212', row: 1, col: 1 },
    { initial: 'P', name: 'PAPRIKA', hex: 0xc02626, accent: '#b91c1c', row: 1, col: 2 },
    { initial: 'T', name: 'TURMERIC', hex: 0xeab308, accent: '#ca8a04', row: 1, col: 3 },
  ];

  const jarsRoot = new THREE.Group();
  root.add(jarsRoot);
  const labelsRoot = new THREE.Group();
  root.add(labelsRoot);

  const glassMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.3,
      roughness: 0.08,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const corkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc99c6d, roughness: 0.88 }));

  interface JarEntry {
    group: THREE.Group;
    baseY: number;
    badge: THREE.Sprite;
    ringMat: THREE.MeshBasicMaterial;
    ring: THREE.Mesh;
  }
  const jars: JarEntry[] = [];
  const xs = [-2.25, -0.75, 0.75, 2.25];

  specs.forEach((sp) => {
    const jg = new THREE.Group();
    const jy = sp.row === 0 ? 1.95 : 0.27;
    const jz = sp.row === 0 ? -0.95 : -0.58;
    const jx = xs[sp.col];
    jg.position.set(jx, jy, jz);

    // Inner filled spice powder cylinder
    const fill = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.94, 18)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: sp.hex, roughness: 0.92 }))
    );
    fill.position.y = 0.5;
    jg.add(fill);

    // Outer clear glass jar body
    const glass = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.48, 0.48, 1.18, 20)),
      glassMat
    );
    glass.position.y = 0.6;
    glass.renderOrder = 6;
    jg.add(glass);

    // Bamboo/cork cap on top
    const lid = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.2, 20)),
      corkMat
    );
    lid.position.y = 1.24;
    jg.add(lid);

    // Crisp front alphabetical label
    const lblTex = makeSpiceLabelTexture(localTextures, sp.initial, sp.name, sp.accent);
    const lbl = new THREE.Mesh(
      ctx.registerGeo(new THREE.PlaneGeometry(0.74, 0.56)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.45 }))
    );
    lbl.position.set(0, 0.58, 0.495);
    jg.add(lbl);

    // Glowing highlight ring directly underneath each jar for alphabetical scanning
    const ringMat = ctx.registerMat(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(0.5, 0.62, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    ring.renderOrder = 5;
    jg.add(ring);

    // Floating crisp initial orb badge above lid
    const badge = makeLetterBadge(ctx, localTextures, sp.initial, sp.accent);
    badge.position.set(jx, jy + 1.68, jz + 0.15);
    labelsRoot.add(badge);

    jarsRoot.add(jg);
    jars.push({ group: jg, baseY: jy, badge, ringMat, ring });
  });
  ctx.enableShadows(jarsRoot, true, true);
  jarsRoot.traverse((ch) => {
    if ((ch as THREE.Mesh).isMesh && (ch as THREE.Mesh).material === glassMat) {
      ch.castShadow = false;
    }
  });
  ctx.tagVocab(jarsRoot, 'spice_jars');
  ctx.tagVocab(labelsRoot, 'alphabet_labels');

  // --- GLOWING ALPHABETICAL ORDER GUIDE BAR (A → B → C → D → G → O → P → T) ---
  const guideGroup = new THREE.Group();
  const guideCanvas = document.createElement('canvas');
  guideCanvas.width = 720;
  guideCanvas.height = 84;
  const gg = guideCanvas.getContext('2d');
  if (gg) {
    gg.fillStyle = 'rgba(15, 23, 36, 0.9)';
    roundRect(gg, 6, 8, 708, 68, 16);
    gg.fill();
    gg.strokeStyle = '#10b981';
    gg.lineWidth = 4;
    gg.stroke();
    gg.fillStyle = '#fef08a';
    gg.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    gg.textAlign = 'center';
    gg.textBaseline = 'middle';
    gg.fillText('A  →  B  →  C  →  D   ·   G  →  O  →  P  →  T', 360, 44);
  }
  const guideTex = new THREE.CanvasTexture(guideCanvas);
  guideTex.colorSpace = THREE.SRGBColorSpace;
  guideTex.needsUpdate = true;
  localTextures.push(guideTex);
  const guideMat = ctx.registerMat(
    new THREE.SpriteMaterial({
      map: guideTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  const guideSprite = new THREE.Sprite(guideMat);
  guideSprite.position.set(0, 0.1, 1.35);
  guideSprite.scale.set(5.4, 0.64, 1);
  guideSprite.renderOrder = 22;
  ctx.interactiveMeshes.push(guideSprite);
  guideGroup.add(guideSprite);
  root.add(guideGroup);
  ctx.tagVocab(guideGroup, 'alphabet_guide');

  // --- SIDE KITCHEN PROPS: MORTAR & PESTLE (left) + FRESH HERB POT (right) ---
  const mortarGroup = new THREE.Group();
  mortarGroup.position.set(-4.65, 0, 0.45);
  const stoneMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 }));
  const bowl = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.68, 0.48, 0.72, 16)),
    stoneMat
  );
  bowl.position.y = 0.36;
  const pestle = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.15, 10)),
    stoneMat
  );
  pestle.position.set(0.22, 0.72, 0);
  pestle.rotation.z = -0.45;
  mortarGroup.add(bowl, pestle);
  addContactShadow(ctx, mortarGroup, 1.7, 1.7, 0, 0.005, 0, 0.34);
  ctx.enableShadows(mortarGroup, true, true);
  root.add(mortarGroup);
  ctx.tagVocab(mortarGroup, 'mortar_pestle');

  const herbGroup = new THREE.Group();
  herbGroup.position.set(4.75, 0, 0.35);
  const pot = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.62, 0.45, 0.92, 14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xb45339, roughness: 0.82 }))
  );
  pot.position.y = 0.46;
  const leafMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2f7d42, roughness: 0.76 }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.28, 10, 8)), leafMat);
    leaf.scale.set(1.2, 0.55, 0.85);
    leaf.position.set(Math.cos(a) * 0.28, 1.08 + (i % 2) * 0.16, Math.sin(a) * 0.28);
    leaf.rotation.y = a;
    herbGroup.add(leaf);
  }
  herbGroup.add(pot);
  addContactShadow(ctx, herbGroup, 1.5, 1.5, 0, 0.005, 0, 0.34);
  ctx.enableShadows(herbGroup, true, true);
  root.add(herbGroup);
  ctx.tagVocab(herbGroup, 'herb_pot');

  // --- FLOATING BADGES ---
  const badgeNeat = makeBadge(
    ctx,
    localTextures,
    'NEATLY ORGANIZED SPICES',
    'tất cả gia vị đều xếp rất gọn gàng',
    '#0ea5e9'
  );
  badgeNeat.position.set(0, 4.45, -0.5);
  root.add(badgeNeat);
  ctx.tagVocab(badgeNeat, 'spice_rack');

  const badgeAlpha = makeBadge(
    ctx,
    localTextures,
    'ALPHABETICALLY · A → T ✓',
    'được sắp xếp theo thứ tự bảng chữ cái',
    '#10b981'
  );
  badgeAlpha.position.set(0, 4.45, -0.5);
  root.add(badgeAlpha);
  ctx.tagVocab(badgeAlpha, 'alphabet_labels');

  const update = (progress: number, elapsed: number) => {
    const scanPos = smoothRange(progress, 0.12, 0.88) * (jars.length - 1);
    const showGuide = smoothRange(progress, 0.2, 0.55);

    // Highlight each spice jar sequentially A → B → C → D → G → O → P → T!
    jars.forEach((j, idx) => {
      const dist = Math.abs(idx - scanPos);
      const active = progress > 0.08 ? Math.max(0, 1 - dist * 0.95) : 0;
      const visited = progress >= 0.12 + (idx / jars.length) * 0.76 ? 1 : 0;

      j.group.position.y = j.baseY + active * 0.22 + Math.sin(elapsed * 2.5 + idx) * 0.015 * active;
      j.ringMat.opacity = active * 0.9 + visited * 0.28;
      j.ring.scale.setScalar(1 + active * 0.14);

      const badgeScale = 0.54 + active * 0.2;
      j.badge.scale.set(badgeScale, badgeScale, 1);
      j.badge.position.y = j.baseY + 1.68 + active * 0.24;
    });

    guideSprite.material.opacity = 0.28 + showGuide * 0.72;

    const isAlpha = progress >= 0.42;
    badgeNeat.visible = !isAlpha;
    badgeAlpha.visible = isAlpha;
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
