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
  sp.scale.set(3.2, 0.85, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function buildDrawerShell(
  ctx: SceneBuildContext,
  width: number,
  height: number,
  depth: number,
  boxMat: THREE.Material,
  frontMat: THREE.Material,
  handleMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const wallT = 0.08;
  // Bottom
  const bot = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(width, wallT, depth)), boxMat);
  bot.position.y = wallT / 2;
  // Sides
  [-1, 1].forEach((s) => {
    const side = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(wallT, height, depth)), boxMat);
    side.position.set(s * (width / 2 - wallT / 2), height / 2, 0);
    g.add(side);
  });
  // Back
  const back = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(width, height, wallT)), boxMat);
  back.position.set(0, height / 2, -depth / 2 + wallT / 2);
  // Front face + handle bar
  const front = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(width + 0.14, height + 0.06, 0.1)), frontMat);
  front.position.set(0, height / 2, depth / 2 + 0.04);
  const handle = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.08, 0.08)), handleMat);
  handle.position.set(0, height / 2, depth / 2 + 0.16);
  g.add(bot, back, front, handle);
  ctx.enableShadows(g, true, true);
  return g;
}

export function buildClothesFoldedDrawerScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm airy sunlit bedroom palette
  const bg = '#ece4d8';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.02);

  const hemi = new THREE.HemisphereLight('#fffbf5', '#877059', 0.94);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d6', 1.85);
  sun.position.set(8, 14, 11);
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

  // --- FLOOR & WALL ---
  const floor = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(40, 30)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xa47d56, roughness: 0.82 }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  root.add(floor);

  const backWall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(16, 6.2, 0.24)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf7f2ea, roughness: 0.92 }))
  );
  backWall.position.set(0, 3.1, -2.55);
  backWall.receiveShadow = true;
  root.add(backWall);

  // --- DOUBLE-COLUMN WOODEN DRESSER ("the drawer") ---
  const dresserGroup = new THREE.Group();
  dresserGroup.position.set(0, 0, -1.0);
  root.add(dresserGroup);

  const oakMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8f6640, roughness: 0.68 }));
  const drawerWoodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd4b48c, roughness: 0.78 }));
  const frontMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  const metalMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }));

  // Main outer carcass & tabletop
  const body = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.8, 2.5, 2.3)), oakMat);
  body.position.y = 1.48;
  const topSlab = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(7.1, 0.16, 2.55)), oakMat);
  topSlab.position.y = 2.8;
  // Legs
  const legGeo = ctx.registerGeo(new THREE.BoxGeometry(0.24, 0.26, 0.24));
  [
    [-3.15, -0.95],
    [3.15, -0.95],
    [-3.15, 0.95],
    [3.15, 0.95],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, oakMat);
    leg.position.set(lx, 0.13, lz);
    dresserGroup.add(leg);
  });

  // Closed lower drawers for realistic furniture mass
  [-1.65, 1.65].forEach((dx) => {
    const lowerFront = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.05, 0.95, 0.1)), frontMat);
    lowerFront.position.set(dx, 0.9, 1.18);
    const lh = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.08, 0.08)), metalMat);
    lh.position.set(dx, 0.9, 1.28);
    dresserGroup.add(lowerFront, lh);
  });

  dresserGroup.add(body, topSlab);
  addContactShadow(ctx, dresserGroup, 7.6, 3.2, 0, 0.02, 0, 0.36);
  ctx.enableShadows(dresserGroup, true, true);
  ctx.tagVocab(dresserGroup, 'dresser');

  // --- LEFT OPEN DRAWER: MESSY "SHOVED INTO" CLOTHES ---
  const leftDrawer = buildDrawerShell(ctx, 2.9, 0.85, 1.95, drawerWoodMat, frontMat, metalMat);
  leftDrawer.position.set(-1.65, 1.62, 0.95);
  dresserGroup.add(leftDrawer);

  const messyGroup = new THREE.Group();
  leftDrawer.add(messyGroup);
  const fabricColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xf43f5e, 0x0ea5e9];
  const crumpleGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(0.38, 1));
  const lumpSpecs: [number, number, number, number, number, number, number][] = [
    [-0.75, 0.42, -0.25, 1.15, 0.82, 0.95, 0.3],
    [-0.08, 0.56, 0.05, 1.25, 0.72, 1.1, -0.45],
    [0.68, 0.48, -0.18, 1.05, 0.9, 0.9, 0.62],
    [-0.45, 0.78, 0.32, 0.95, 0.65, 1.15, -0.25],
    [0.35, 0.82, 0.38, 1.1, 0.58, 0.95, 0.5],
    [-0.85, 0.68, 0.48, 0.85, 0.62, 0.9, -0.7],
    [0.08, 0.92, -0.32, 1.0, 0.55, 0.85, 0.15],
  ];
  lumpSpecs.forEach(([x, y, z, sx, sy, sz, ry], idx) => {
    const m = new THREE.Mesh(
      crumpleGeo,
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: fabricColors[idx], roughness: 0.94 }))
    );
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.rotation.set(idx * 0.6, ry, idx * 0.4);
    messyGroup.add(m);
  });
  // Stray sleeve hanging clumsily over the front edge!
  const straySleeve = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.38, 0.52, 0.12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.92 }))
  );
  straySleeve.position.set(-0.22, 0.72, 1.05);
  straySleeve.rotation.set(-0.45, 0.1, 0.25);
  messyGroup.add(straySleeve);
  ctx.enableShadows(messyGroup, true, true);
  ctx.tagVocab(leftDrawer, 'shoved_drawer');
  ctx.tagVocab(messyGroup, 'messy_clothes');

  // Downward coral shove arrow pulsing over the messy pile
  const shoveArrow = new THREE.Group();
  const arrowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );
  const aShaft = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8)), arrowMat);
  aShaft.position.y = 0.28;
  const aTip = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.24, 0.42, 10)), arrowMat);
  aTip.rotation.z = Math.PI;
  shoveArrow.add(aShaft, aTip);
  shoveArrow.position.set(-1.65, 3.65, 0.85);
  root.add(shoveArrow);
  ctx.tagVocab(shoveArrow, 'shove_arrow');

  // --- RIGHT OPEN DRAWER: NEAT "FOLDED NEATLY" CLOTHES STACKS ---
  const rightDrawer = buildDrawerShell(ctx, 2.9, 0.85, 1.95, drawerWoodMat, frontMat, metalMat);
  rightDrawer.position.set(1.65, 1.62, 0.95);
  dresserGroup.add(rightDrawer);

  const neatGroup = new THREE.Group();
  rightDrawer.add(neatGroup);
  const stackColors = [0x2563eb, 0x0d9488, 0xf8fafc, 0xf59e0b, 0xec4899];
  // 5 crisp uniform vertical folded clothing slabs lined up neatly (KonMari style!)
  for (let i = 0; i < 5; i++) {
    const slab = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(0.46, 0.56, 1.52)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: stackColors[i], roughness: 0.86 }))
    );
    slab.position.set(-1.02 + i * 0.51, 0.38, -0.02);
    // Crisp crease strip on top of each folded shirt
    const crease = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(0.47, 0.04, 1.53)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.35, roughness: 0.9 }))
    );
    crease.position.set(0, 0.28, 0);
    slab.add(crease);
    neatGroup.add(slab);
  }
  ctx.enableShadows(neatGroup, true, true);
  ctx.tagVocab(rightDrawer, 'folded_drawer');
  ctx.tagVocab(neatGroup, 'folded_stacks');

  // --- ANIMATED FOLDING SHIRT ABOVE RIGHT DRAWER ---
  const foldPivot = new THREE.Group();
  root.add(foldPivot);
  const shirtMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.84 }));
  const centerPanel = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.54, 0.08, 1.1)), shirtMat);
  const leftFlap = new THREE.Group();
  leftFlap.position.set(-0.27, 0, 0);
  const lfMesh = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.52, 0.075, 1.1)), shirtMat);
  lfMesh.position.set(-0.26, 0, 0);
  leftFlap.add(lfMesh);
  const rightFlap = new THREE.Group();
  rightFlap.position.set(0.27, 0, 0);
  const rfMesh = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.52, 0.075, 1.1)), shirtMat);
  rfMesh.position.set(0.26, 0, 0);
  rightFlap.add(rfMesh);
  foldPivot.add(centerPanel, leftFlap, rightFlap);
  ctx.enableShadows(foldPivot, true, true);
  ctx.tagVocab(foldPivot, 'folding_shirt');

  // --- FLOATING BADGES ---
  const lblShove = makeBadge(ctx, localTextures, '✕ SHOVED INTO', 'nhét bừa lộn xộn vào ngăn kéo', '#ef4444');
  lblShove.position.set(-1.65, 4.35, 0.5);
  root.add(lblShove);
  ctx.tagVocab(lblShove, 'shoved_drawer');

  const lblFold = makeBadge(ctx, localTextures, '✓ FOLDED NEATLY', 'gấp vuông vức ngay ngắn', '#10b981');
  lblFold.position.set(1.65, 4.35, 0.5);
  root.add(lblFold);
  ctx.tagVocab(lblFold, 'folded_drawer');

  const update = (progress: number, elapsed: number) => {
    const foldAmt = smoothRange(progress, 0.25, 0.68);
    const settle = smoothRange(progress, 0.68, 0.96);

    // Drawers subtly open further as timeline highlights each side
    leftDrawer.position.z = THREE.MathUtils.lerp(0.85, 1.38, smoothRange(progress, 0.02, 0.3));
    rightDrawer.position.z = THREE.MathUtils.lerp(0.85, 1.38, smoothRange(progress, 0.25, 0.55));

    // Shove arrow pumps downward over messy clothes on left
    shoveArrow.position.y = 3.55 - Math.abs(Math.sin(elapsed * 4.5)) * 0.38;

    // Animated shirt smoothly folds both side flaps inward (0 -> ~PI), then lowers above neat stack
    leftFlap.rotation.z = -foldAmt * Math.PI * 0.96;
    rightFlap.rotation.z = foldAmt * Math.PI * 0.96;
    foldPivot.position.set(
      1.65,
      THREE.MathUtils.lerp(3.55, 2.75, settle) + Math.sin(elapsed * 2.2) * 0.05 * (1 - settle),
      THREE.MathUtils.lerp(0.4, 0.35, settle)
    );
    foldPivot.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.85, settle));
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
