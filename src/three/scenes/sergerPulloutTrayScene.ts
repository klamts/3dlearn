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
  sp.scale.set(3.15, 0.84, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeTraySpotTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#d4b48c';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#0284c7';
    g.lineWidth = 8;
    g.setLineDash([14, 10]);
    g.strokeRect(20, 20, 216, 216);
    g.setLineDash([]);
    g.fillStyle = '#0f172a';
    g.font = 'bold 26px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SERGER', 128, 112);
    g.fillStyle = '#0369a1';
    g.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('USUALLY SITS HERE', 128, 148);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function buildSergerMachine(
  ctx: SceneBuildContext,
  isGhost = false
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = ctx.registerMat(
    isGhost
      ? new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.28,
          wireframe: true,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xf8fafc,
          roughness: 0.28,
          clearcoat: 0.72,
        })
  );
  const accentMat = ctx.registerMat(
    isGhost
      ? new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.35,
          wireframe: true,
        })
      : new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 })
  );
  const metalMat = ctx.registerMat(
    isGhost
      ? new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3, wireframe: true })
      : new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })
  );

  // Classic boxy wide serger base + tall upright head
  const base = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.26, 0.86)), bodyMat);
  base.position.y = 0.13;
  const tower = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.68, 0.68)), bodyMat);
  tower.position.set(0.08, 0.54, -0.04);
  const face = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.45, 0.34, 0.08)), accentMat);
  face.position.set(0.1, 0.56, 0.32);
  // Handwheel on right side
  const wheel = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 14)), metalMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0.6, 0.52, -0.04);
  // Metal needle plate + presser foot
  const plate = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.04, 0.38)), metalMat);
  plate.position.set(-0.28, 0.27, 0.18);
  g.add(base, tower, face, wheel, plate);

  // Signature 4-cone serger thread stand at the back!
  const spoolColors = [0xf43f5e, 0xfbbf24, 0x38bdf8, 0x10b981];
  const standPole = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.82, 6)), metalMat);
  standPole.position.set(0, 1.05, -0.28);
  const rack = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.06, 0.04, 0.08)), metalMat);
  rack.position.set(0, 1.44, -0.28);
  g.add(standPole, rack);

  for (let i = 0; i < 4; i++) {
    const cx = -0.39 + i * 0.26;
    const coneMat = isGhost
      ? bodyMat
      : ctx.registerMat(new THREE.MeshStandardMaterial({ color: spoolColors[i], roughness: 0.72 }));
    const cone = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.045, 0.085, 0.32, 10)), coneMat);
    cone.position.set(cx, 0.98, -0.28);
    g.add(cone);
  }

  if (!isGhost) {
    ctx.enableShadows(g, true, true);
  }
  return g;
}

export function buildSergerPulloutTrayScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm airy studio backdrop contrasting left home studio vs right repair shop
  const bg = '#e2ddd3';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.017);

  const hemi = new THREE.HemisphereLight('#fffbf5', '#6e5c4a', 0.92);
  root.add(hemi);

  const key = new THREE.DirectionalLight('#fff2d9', 1.85);
  key.position.set(-6, 14, 11);
  if (!ctx.isSoftwareGl) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -14;
    key.shadow.camera.right = 14;
    key.shadow.camera.top = 12;
    key.shadow.camera.bottom = -10;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
  }
  root.add(key);

  // Ground floor
  const floor = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(50, 40)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xb99c7c, roughness: 0.85 }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  root.add(floor);

  // --- LEFT: HOME SEWING STUDIO WALL & PEGBOARD ---
  const backWall = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(8.5, 4.8, 0.24)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf6f1e7, roughness: 0.92 }))
  );
  backWall.position.set(-2.6, 2.4, -2.55);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Pegboard with colorful thread spools
  const pegGroup = new THREE.Group();
  pegGroup.position.set(-2.6, 2.95, -2.38);
  const peg = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(3.2, 1.35, 0.08)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9c7ad, roughness: 0.82 }))
  );
  pegGroup.add(peg);
  const spoolPalette = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xec4899, 0x8b5cf6];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: spoolPalette[i], roughness: 0.65 }))
    );
    sp.rotation.x = Math.PI / 2;
    sp.position.set(-1.15 + i * 0.46, 0.25, 0.14);
    pegGroup.add(sp);
  }
  root.add(pegGroup);

  // --- SEWING CABINET / DESK ("It has this little pull-out tray thing") ---
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-2.6, 0, -0.65);
  root.add(deskGroup);

  const woodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8c623d, roughness: 0.68 }));
  const whiteMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  const railMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }));

  const top = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(5.2, 0.18, 2.35)), woodMat);
  top.position.set(0, 1.56, 0);
  const leftCab = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.55, 1.48, 2.15)), whiteMat);
  leftCab.position.set(-1.72, 0.74, -0.05);
  const rightPanel = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.16, 1.48, 2.15)), woodMat);
  rightPanel.position.set(2.48, 0.74, -0.05);
  const midPanel = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.16, 1.48, 2.15)), woodMat);
  midPanel.position.set(0.35, 0.74, -0.05);
  const shelfBack = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.1, 1.48, 0.12)), woodMat);
  shelfBack.position.set(1.42, 0.74, -1.06);
  deskGroup.add(top, leftCab, rightPanel, midPanel, shelfBack);

  // Regular white sewing machine sitting neatly on the main left tabletop
  const mainMachine = new THREE.Group();
  mainMachine.position.set(-1.1, 1.65, -0.1);
  const smBase = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.45, 0.18, 0.65)), whiteMat);
  smBase.position.y = 0.09;
  const smArm = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.24, 0.42)), whiteMat);
  smArm.position.set(0.08, 0.74, 0);
  const smPillar = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.38, 0.68, 0.44)), whiteMat);
  smPillar.position.set(0.5, 0.42, 0);
  const smSpool = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.65 }))
  );
  smSpool.position.set(0.45, 0.96, 0);
  mainMachine.add(smBase, smArm, smPillar, smSpool);
  deskGroup.add(mainMachine);
  ctx.tagVocab(mainMachine, 'sewing_machine');

  // --- ANIMATED PULL-OUT TRAY ON METAL SLIDES ---
  const trayGroup = new THREE.Group();
  trayGroup.position.set(1.42, 1.02, 0.05);
  deskGroup.add(trayGroup);

  const traySpotTex = makeTraySpotTexture(localTextures);
  const traySlab = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.94, 0.1, 1.72)),
    [woodMat, woodMat, ctx.registerMat(new THREE.MeshStandardMaterial({ map: traySpotTex, roughness: 0.7 })), woodMat, woodMat, woodMat]
  );
  // Metal pull handle bar on the front edge
  const handle = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.76, 0.07, 0.08)), railMat);
  handle.position.set(0, 0, 0.92);
  // Metal side drawer rails
  [-0.99, 0.99].forEach((rx) => {
    const slide = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.05, 0.1, 1.68)), railMat);
    slide.position.set(rx, -0.02, 0);
    trayGroup.add(slide);
  });
  trayGroup.add(traySlab, handle);
  ctx.tagVocab(trayGroup, 'pullout_tray');

  // Translucent cyan ghost outline showing where the serger USUALLY sits
  const sergerGhost = buildSergerMachine(ctx, true);
  sergerGhost.position.set(0, 0.05, -0.05);
  trayGroup.add(sergerGhost);
  ctx.tagVocab(sergerGhost, 'serger_ghost');

  addContactShadow(ctx, deskGroup, 5.8, 3.0, 0, 0.02, 0, 0.36);
  ctx.enableShadows(deskGroup, true, true);
  ctx.tagVocab(deskGroup, 'sewing_desk');

  // --- RIGHT: SEPARATE "REPAIR SHOP" WORKBENCH ---
  const shopGroup = new THREE.Group();
  shopGroup.position.set(3.9, 0, -0.35);
  root.add(shopGroup);

  const shopFloor = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(3.8, 0.12, 3.2)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }))
  );
  shopFloor.position.y = 0.06;
  const bench = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(3.0, 1.15, 1.95)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.58 }))
  );
  bench.position.y = 0.68;
  const benchTop = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(3.12, 0.12, 2.08)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42 }))
  );
  benchTop.position.y = 1.31;
  shopGroup.add(shopFloor, bench, benchTop);

  // Real 4-spool serger currently being repaired!
  const realSerger = buildSergerMachine(ctx, false);
  realSerger.position.set(-0.2, 1.37, 0);
  shopGroup.add(realSerger);
  ctx.tagVocab(realSerger, 'serger_machine');

  // Animated metallic wrench tilting gently beside/above the serger
  const wrenchGroup = new THREE.Group();
  wrenchGroup.position.set(0.88, 2.15, 0.25);
  const wMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.28 }));
  const wShaft = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.88, 0.08)), wMat);
  const wHead = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.18, 0.06, 8, 12, Math.PI * 1.4)), wMat);
  wHead.position.y = 0.48;
  wHead.rotation.z = 0.4;
  wrenchGroup.add(wShaft, wHead);
  shopGroup.add(wrenchGroup);
  ctx.tagVocab(wrenchGroup, 'repair_wrench');

  addContactShadow(ctx, shopGroup, 4.2, 3.6, 0, 0.02, 0, 0.4);
  ctx.enableShadows(shopGroup, true, true);
  ctx.tagVocab(shopGroup, 'repair_shop');

  // --- DASHED AMBER CONNECTOR LINE FROM EMPTY TRAY -> REPAIR SHOP ---
  const connCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.3, 1.55, 0.45),
    new THREE.Vector3(1.2, 2.35, 0.65),
    new THREE.Vector3(2.8, 1.85, -0.1),
  ]);
  const connMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72 })
  );
  const connTube = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(connCurve, 24, 0.045, 8, false)),
    connMat
  );
  root.add(connTube);

  // --- FLOATING BADGES ---
  const lblTray = makeBadge(ctx, localTextures, 'PULL-OUT TRAY', 'khay kéo đặt máy vắt sổ', '#0ea5e9');
  lblTray.position.set(-1.18, 2.85, 0.6);
  root.add(lblTray);
  ctx.tagVocab(lblTray, 'pullout_tray');

  const lblShop = makeBadge(ctx, localTextures, 'BEING REPAIRED', 'máy đang được sửa ngoài tiệm', '#f59e0b');
  lblShop.position.set(3.9, 3.65, -0.35);
  root.add(lblShop);
  ctx.tagVocab(lblShop, 'repair_shop');

  const update = (progress: number, elapsed: number) => {
    // Smoothly slide the pull-out tray out on its rails during 0..0.4
    const pullOut = smoothRange(progress, 0.08, 0.42);
    const ghostFade = smoothRange(progress, 0.34, 0.68);
    const shopFocus = smoothRange(progress, 0.6, 0.92);

    trayGroup.position.z = THREE.MathUtils.lerp(-0.18, 1.15, pullOut);

    // Subtle pulsing cyan ghost serger showing where it usually sits
    sergerGhost.visible = pullOut > 0.25;
    sergerGhost.position.y = 0.05 + Math.sin(elapsed * 2.5) * 0.03 * ghostFade;

    // Wrench rocks rhythmically as the serger is being repaired at the shop
    wrenchGroup.rotation.z = Math.sin(elapsed * 3.8) * 0.32;
    wrenchGroup.scale.setScalar(1 + shopFocus * 0.14);

    // Pulse connector line when highlighting missing spot -> repair shop
    connMat.opacity = 0.3 + shopFocus * 0.6 + Math.sin(elapsed * 5) * 0.12;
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
