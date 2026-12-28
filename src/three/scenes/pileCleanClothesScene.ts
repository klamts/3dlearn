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
  sp.renderOrder = 22;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeFabricTexture(
  localTextures: THREE.CanvasTexture[],
  baseHex: string,
  stripeHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = stripeHex;
    for (let i = 0; i < 128; i += 8) {
      g.fillRect(i, 0, 1, 128);
      g.fillRect(0, i, 128, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeWickerTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#c8a377';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      g.fillStyle = y % 32 === 0 ? '#b89060' : '#d6b48c';
      g.fillRect(0, y, 256, 12);
      g.strokeStyle = '#8b6941';
      g.lineWidth = 2;
      for (let x = (y % 32 === 0 ? 0 : 16); x < 256; x += 32) {
        g.strokeRect(x, y, 30, 14);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

/** Composite folded garment with rounded spine edge and subtle crease layer */
function buildFoldedGarment(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  w: number,
  h: number,
  d: number,
  colorHex: string,
  stripeHex: string,
  seamHex: number
): THREE.Group {
  const g = new THREE.Group();
  const fabTex = makeFabricTexture(localTextures, colorHex, stripeHex);
  const mat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: fabTex,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const seamMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: seamHex, roughness: 0.94 })
  );

  // Main folded rectangle
  const body = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(w, h, d - h)),
    mat
  );
  body.position.set(0, h / 2, 0);
  g.add(body);

  // Rounded front fold spine
  const frontFold = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(h / 2, h / 2, w, 12)),
    mat
  );
  frontFold.rotation.z = Math.PI / 2;
  frontFold.position.set(0, h / 2, (d - h) / 2);
  g.add(frontFold);

  // Rounded back fold edge
  const backFold = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(h / 2, h / 2, w, 12)),
    mat
  );
  backFold.rotation.z = Math.PI / 2;
  backFold.position.set(0, h / 2, -(d - h) / 2);
  g.add(backFold);

  // Subtle folded inner layer crease line running around sides
  const crease = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(w + 0.015, 0.032, d - 0.06)),
    seamMat
  );
  crease.position.set(0, h * 0.5, 0);
  g.add(crease);

  return g;
}

export function buildPileCleanClothesScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Bright, airy freshly laundered morning light atmosphere
  const bg = '#eaf1f5';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.015);

  const hemi = new THREE.HemisphereLight('#f8fcff', '#8d8170', 0.98);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff6e5', 1.9);
  sun.position.set(8.5, 14, 9.5);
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

  const skyFill = new THREE.DirectionalLight('#bae6fd', 0.5);
  skyFill.position.set(-8, 6, -3);
  root.add(skyFill);

  // --- AIRY ROOM FLOOR & BACK WALL ---
  const floor = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(46, 36)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd4be9f, roughness: 0.8 }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  floor.receiveShadow = true;
  root.add(floor);

  const backWall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(28, 13, 0.4)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6ecf0, roughness: 0.94 }))
  );
  backWall.position.set(0, 5.8, -4.6);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Sunny window frame glow in background wall
  const winGroup = new THREE.Group();
  winGroup.position.set(-2.4, 4.3, -4.36);
  const winGlass = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(4.2, 3.2)),
    ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    )
  );
  const frameMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
  const fTop = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.5, 0.22, 0.16)), frameMat);
  fTop.position.set(0, 1.65, 0.06);
  const fBot = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.65, 0.26, 0.24)), frameMat);
  fBot.position.set(0, -1.65, 0.08);
  const fMidV = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 3.2, 0.12)), frameMat);
  fMidV.position.z = 0.05;
  const fMidH = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.2, 0.14, 0.12)), frameMat);
  fMidH.position.z = 0.05;
  winGroup.add(winGlass, fTop, fBot, fMidV, fMidH);
  root.add(winGroup);

  // --- CLEAN OAK FOLDING TABLE / BENCH ---
  const benchGroup = new THREE.Group();
  const oakMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x9b7248, roughness: 0.68 }));
  const whiteWoodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));

  const TABLE_Y = 1.05;
  const topSlab = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(5.2, 0.18, 3.1)), oakMat);
  topSlab.position.y = TABLE_Y - 0.09;
  benchGroup.add(topSlab);

  // Crisp folded cream linen runner on top of the bench
  const runner = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(4.2, 0.035, 2.55)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.92 }))
  );
  runner.position.y = TABLE_Y + 0.017;
  benchGroup.add(runner);

  // Four sturdy tapered white legs + cross stretcher
  const legGeo = ctx.registerGeo(new THREE.BoxGeometry(0.22, TABLE_Y - 0.18, 0.22));
  [
    [-2.25, -1.2],
    [2.25, -1.2],
    [-2.25, 1.2],
    [2.25, 1.2],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, whiteWoodMat);
    leg.position.set(lx, (TABLE_Y - 0.18) / 2, lz);
    benchGroup.add(leg);
  });
  const stretcher = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.3, 0.12, 0.14)), whiteWoodMat);
  stretcher.position.set(0, 0.34, 0);
  benchGroup.add(stretcher);

  addContactShadow(ctx, benchGroup, 5.8, 3.6, 0, 0.006, 0, 0.36);
  ctx.enableShadows(benchGroup, true, true);
  root.add(benchGroup);
  ctx.tagVocab(benchGroup, 'folding_bench');

  // --- HERO PILE OF 6 NEATLY FOLDED CLEAN CLOTHES ---
  const pileGroup = new THREE.Group();
  pileGroup.position.set(0, TABLE_Y + 0.035, 0);
  root.add(pileGroup);

  const garmentSpecs: [number, number, number, string, string, number][] = [
    [2.55, 0.36, 2.02, '#3b5978', '#334e6a', 0x243b53], // denim jeans
    [2.44, 0.34, 1.94, '#5e8c73', '#527c65', 0x3b5e4b], // sage sweater
    [2.32, 0.32, 1.86, '#f4efe6', '#e7e0d4', 0xcbd5e1], // cream cotton tee
    [2.22, 0.32, 1.78, '#d9776c', '#c6685d', 0x9f4f46], // coral cardigan
    [2.14, 0.30, 1.72, '#60a5fa', '#4d92e8', 0x2563eb], // sky blue shirt
    [2.04, 0.30, 1.66, '#475569', '#3b4759', 0x1e293b], // charcoal joggers
  ];

  let curY = 0;
  garmentSpecs.forEach(([gw, gh, gd, baseHex, stripeHex, seamHex]) => {
    const garment = buildFoldedGarment(ctx, localTextures, gw, gh, gd, baseHex, stripeHex, seamHex);
    garment.position.y = curY;
    pileGroup.add(garment);
    curY += gh;
  });

  addContactShadow(ctx, pileGroup, 3.0, 2.4, 0, 0.006, 0, 0.34);
  ctx.enableShadows(pileGroup, true, true);
  ctx.tagVocab(pileGroup, 'clean_pile');

  // --- HERO ANIMATED TOP FOLDING SHIRT (folds flaps & settles squarely on top!) ---
  const topShirtGroup = new THREE.Group();
  root.add(topShirtGroup);

  const shirtW = 1.94;
  const shirtH = 0.24;
  const shirtD = 1.58;
  const centerTex = makeFabricTexture(localTextures, '#fefefe', '#e2e8f0');
  const whiteClothMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: centerTex, roughness: 0.86 })
  );
  const collarMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.82 })
  );

  // Center core of shirt
  const core = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(shirtW * 0.56, shirtH, shirtD)),
    whiteClothMat
  );
  core.position.y = shirtH / 2;
  topShirtGroup.add(core);

  // Subtle sky-blue collar triangle detail
  const collar = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.62, 0.06, 0.28)),
    collarMat
  );
  collar.position.set(0, shirtH + 0.02, -shirtD * 0.3);
  topShirtGroup.add(collar);

  // Left folding flap hinged along -X edge of core
  const flapW = shirtW * 0.36;
  const leftFlap = new THREE.Group();
  leftFlap.position.set(-shirtW * 0.28, shirtH, 0);
  const leftMesh = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(flapW, shirtH * 0.45, shirtD * 0.96)),
    whiteClothMat
  );
  leftMesh.position.set(-flapW / 2, -shirtH * 0.22, 0);
  leftFlap.add(leftMesh);
  topShirtGroup.add(leftFlap);

  // Right folding flap hinged along +X edge of core
  const rightFlap = new THREE.Group();
  rightFlap.position.set(shirtW * 0.28, shirtH, 0);
  const rightMesh = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(flapW, shirtH * 0.45, shirtD * 0.96)),
    whiteClothMat
  );
  rightMesh.position.set(flapW / 2, -shirtH * 0.22, 0);
  rightFlap.add(rightMesh);
  topShirtGroup.add(rightFlap);

  ctx.enableShadows(topShirtGroup, true, true);
  ctx.tagVocab(topShirtGroup, 'folded_shirt');

  // --- SUBTLE ALIGNMENT GUIDE BRACKET ("neatly folded") ---
  const bracketGroup = new THREE.Group();
  const bracketMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.72,
    })
  );
  const pileTopY = TABLE_Y + 0.035 + curY + shirtH;
  const railH = curY + shirtH + 0.14;
  [-1.52, 1.52].forEach((rx) => {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.055, railH, 0.055)), bracketMat);
    post.position.set(rx, TABLE_Y + railH / 2 + 0.02, 0);
    const capT = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.24, 0.055, 0.055)), bracketMat);
    capT.position.set(rx - Math.sign(rx) * 0.1, TABLE_Y + railH + 0.02, 0);
    bracketGroup.add(post, capT);
  });
  root.add(bracketGroup);

  // --- WOVEN WICKER LAUNDRY BASKET (Left: x = -4.0) ---
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-4.05, 0, 0.35);
  const wickerTex = makeWickerTexture(localTextures);
  const wickerMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: wickerTex, roughness: 0.9, side: THREE.DoubleSide })
  );
  const bBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(1.08, 0.88, 1.48, 20, 1, true)),
    wickerMat
  );
  bBody.position.y = 0.74;
  const bBase = new THREE.Mesh(
    ctx.registerGeo(new THREE.CircleGeometry(0.88, 20)),
    wickerMat
  );
  bBase.rotation.x = -Math.PI / 2;
  bBase.position.y = 0.02;
  const bRim = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(1.08, 0.075, 10, 24)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xa47c4f, roughness: 0.78 }))
  );
  bRim.rotation.x = Math.PI / 2;
  bRim.position.y = 1.48;
  // Soft folded pastel towel peeking over rim
  const peekTowel = buildFoldedGarment(ctx, localTextures, 1.25, 0.24, 0.9, '#93c5fd', '#7db6f8', 0x3b82f6);
  peekTowel.position.set(0.1, 1.3, 0.15);
  peekTowel.rotation.y = 0.32;
  basketGroup.add(bBody, bBase, bRim, peekTowel);
  addContactShadow(ctx, basketGroup, 2.35, 2.35, 0, 0.005, 0, 0.36);
  ctx.enableShadows(basketGroup, true, true);
  root.add(basketGroup);
  ctx.tagVocab(basketGroup, 'wicker_basket');

  // --- WOODEN GARMENT RACK WITH PRESSED SHIRT (Right: x = 4.15) ---
  const rackGroup = new THREE.Group();
  rackGroup.position.set(4.15, 0, -0.35);
  rackGroup.rotation.y = -0.25;
  const rackWood = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c5432, roughness: 0.65 }));
  const metalMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 }));

  [-1.0, 1.0].forEach((px) => {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.065, 0.075, 3.85, 10)), rackWood);
    post.position.set(px, 1.925, 0);
    const foot = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.1, 1.1)), rackWood);
    foot.position.set(px, 0.05, 0);
    rackGroup.add(post, foot);
  });
  const bar = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 12)), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 3.55;
  rackGroup.add(bar);

  // Two clean pressed shirts hanging straight on wooden hangers
  const hangColors: [number, number][] = [
    [-0.42, 0xf8fafc],
    [0.42, 0x38bdf8],
  ];
  hangColors.forEach(([hx, hcol]) => {
    const hook = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.09, 0.018, 6, 12, Math.PI)), metalMat);
    hook.position.set(hx, 3.56, 0);
    const hanger = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.88, 0.06, 0.08)), rackWood);
    hanger.position.set(hx, 3.35, 0);
    const shirt = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(0.76, 1.55, 0.18)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: hcol, roughness: 0.86 }))
    );
    shirt.position.set(hx, 2.55, 0);
    rackGroup.add(hook, hanger, shirt);
  });
  addContactShadow(ctx, rackGroup, 2.6, 1.5, 0, 0.005, 0, 0.32);
  ctx.enableShadows(rackGroup, true, true);
  root.add(rackGroup);
  ctx.tagVocab(rackGroup, 'garment_rack');

  // --- FRESH CLEAN SOAP BUBBLES & GLINTS (InstancedMesh) ---
  const BUBBLE_COUNT = 26;
  const bubGeo = ctx.registerGeo(new THREE.SphereGeometry(0.11, 12, 10));
  const bubMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.56,
      roughness: 0.08,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const bubbles = new THREE.InstancedMesh(bubGeo, bubMat, BUBBLE_COUNT);
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 12;
  const bubSeeds = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
    angle: (i / BUBBLE_COUNT) * Math.PI * 2,
    rad: 1.55 + (i % 4) * 0.42,
    baseY: 1.3 + (i % 6) * 0.38,
    speed: 0.45 + (i % 5) * 0.14,
    scale: 0.55 + (i % 4) * 0.28,
  }));
  root.add(bubbles);
  ctx.tagVocab(bubbles, 'fresh_bubbles');

  // --- FLOATING BADGES ---
  const badgeClean = makeBadge(
    ctx,
    localTextures,
    'PILE OF CLEAN CLOTHES',
    'chồng quần áo sạch sẽ, thơm tho',
    '#0ea5e9'
  );
  badgeClean.position.set(0, pileTopY + 1.45, -0.35);
  root.add(badgeClean);
  ctx.tagVocab(badgeClean, 'clean_pile');

  const badgeFolded = makeBadge(
    ctx,
    localTextures,
    'NEATLY FOLDED ✓',
    'tất cả đều được gấp gọn gàng vuông vức',
    '#10b981'
  );
  badgeFolded.position.set(0, pileTopY + 1.45, -0.35);
  root.add(badgeFolded);
  ctx.tagVocab(badgeFolded, 'folded_shirt');

  const update = (progress: number, elapsed: number) => {
    const foldT = smoothRange(progress, 0.26, 0.62);
    const settleT = smoothRange(progress, 0.58, 0.88);
    const bracketT = smoothRange(progress, 0.68, 0.96);

    // Hero white shirt hovers slightly above while folding flaps inward sharply, then settles flush on stack!
    const restY = TABLE_Y + 0.035 + curY;
    topShirtGroup.position.set(
      0,
      THREE.MathUtils.lerp(restY + 0.95 + Math.sin(elapsed * 2.0) * 0.06, restY, settleT),
      0
    );
    // Negative Z rotates right edge up/left? Verify right-hand rule:
    // leftFlap sits at -X extending toward -X: positive Z rotation swings -X DOWN; negative Z swings -X UP & INWARD over core!
    const flapAngle = foldT * (Math.PI - 0.14);
    leftFlap.rotation.z = -flapAngle;
    rightFlap.rotation.z = flapAngle;

    // Green squareness guide brackets fade in smoothly once shirt lands neatly
    bracketMat.opacity = 0.15 + bracketT * 0.68;
    bracketGroup.visible = bracketT > 0.04;

    // Fresh glistening clean bubbles float softly upward around the stack
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const s = bubSeeds[i];
      const ang = s.angle + elapsed * s.speed * 0.55;
      const by = s.baseY + ((elapsed * s.speed * 0.6 + i * 0.3) % 2.4);
      _dummy.position.set(
        Math.cos(ang) * s.rad,
        by,
        Math.sin(ang) * s.rad * 0.65
      );
      _dummy.scale.setScalar(s.scale * (0.85 + Math.sin(elapsed * 2.4 + i) * 0.15));
      _dummy.updateMatrix();
      bubbles.setMatrixAt(i, _dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;

    const showFolded = progress >= 0.48;
    badgeClean.visible = !showFolded;
    badgeFolded.visible = showFolded;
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
