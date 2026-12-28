import * as THREE from 'three';
import {
  addContactShadow,
  buildCompositeCar,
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
  sp.scale.set(3.25, 0.86, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeGarageSignTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 112);
    g.strokeStyle = '#facc15';
    g.lineWidth = 10;
    g.strokeRect(8, 8, 496, 96);
    g.fillStyle = '#facc15';
    g.font = 'bold 48px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('AUTO GARAGE', 256, 58);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeDrivewayTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#475569';
    g.fillRect(0, 0, 384, 256);
    g.strokeStyle = '#e2e8f0';
    g.lineWidth = 8;
    g.setLineDash([18, 12]);
    g.strokeRect(20, 20, 344, 216);
    g.setLineDash([]);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('EMPTY SPOT', 192, 118);
    g.fillStyle = '#fca5a5';
    g.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText("TRUCK ISN'T HOME", 192, 160);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

export function buildTruckGarageFixedScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Crisp cool morning sky fading softly at horizon
  const sky = '#d2e2f2';
  ctx.scene.background = new THREE.Color(sky);
  ctx.scene.fog = new THREE.FogExp2(sky, 0.015);

  const hemi = new THREE.HemisphereLight('#eff6ff', '#4b5563', 0.9);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff3d4', 1.9);
  sun.position.set(-10, 16, 12);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
  }
  root.add(sun);

  // Base ground
  const ground = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(70, 60)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 }))
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  root.add(ground);

  // --- LEFT SIDE: EMPTY MORNING DRIVEWAY & WAITING LUGGAGE ---
  const driveGroup = new THREE.Group();
  driveGroup.position.set(-4.3, 0, 0.4);
  root.add(driveGroup);

  const driveTex = makeDrivewayTexture(localTextures);
  const drivePad = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(4.4, 0.1, 3.1)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: driveTex, roughness: 0.88 }))
  );
  drivePad.position.y = 0.05;
  drivePad.receiveShadow = true;
  driveGroup.add(drivePad);
  ctx.tagVocab(driveGroup, 'empty_driveway');

  // Waiting travel bags & cooler box ("We couldn't go this morning")
  const bagsGroup = new THREE.Group();
  bagsGroup.position.set(-4.4, 0.1, 2.35);
  const suit1 = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.65, 0.48)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.55 }))
  );
  suit1.position.set(-0.55, 0.325, 0);
  const suit2 = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.76, 0.54, 0.52)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }))
  );
  suit2.position.set(0.42, 0.27, 0.08);
  const coolerLid = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.8, 0.1, 0.56)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }))
  );
  coolerLid.position.set(0.42, 0.56, 0.08);
  bagsGroup.add(suit1, suit2, coolerLid);
  addContactShadow(ctx, bagsGroup, 2.2, 1.0, -0.1, 0.02, 0, 0.34);
  ctx.enableShadows(bagsGroup, true, true);
  root.add(bagsGroup);
  ctx.tagVocab(bagsGroup, 'packed_bags');

  // --- RIGHT SIDE: AUTO REPAIR GARAGE BAY ---
  const garageGroup = new THREE.Group();
  garageGroup.position.set(2.8, 0, -0.3);
  root.add(garageGroup);

  const wallMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
  const floorMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 }));
  const yellowMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }));

  const bayFloor = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.8, 0.14, 5.4)), floorMat);
  bayFloor.position.y = 0.07;
  bayFloor.receiveShadow = true;
  const backWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.8, 4.4, 0.28)), wallMat);
  backWall.position.set(0, 2.2, -2.56);
  const roof = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(7.2, 0.32, 5.8)), wallMat);
  roof.position.set(0, 4.4, 0);
  // Open front steel pillars
  [-3.25, 3.25].forEach((px) => {
    const col = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.28, 4.4, 0.28)), yellowMat);
    col.position.set(px, 2.2, 2.52);
    garageGroup.add(col);
  });

  // Overhead "AUTO GARAGE" sign
  const signTex = makeGarageSignTexture(localTextures);
  const signBoard = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(4.2, 0.92, 0.14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }))
  );
  signBoard.position.set(0, 4.95, 2.58);
  garageGroup.add(bayFloor, backWall, roof, signBoard);

  // Red rolling mechanic's tool chest against back wall
  const toolGroup = new THREE.Group();
  toolGroup.position.set(2.35, 0.14, -1.65);
  const chestMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.35 }));
  const chest = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.35, 1.32, 0.72)), chestMat);
  chest.position.y = 0.66;
  const drawerLineMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
  [0.32, 0.62, 0.92, 1.15].forEach((dy) => {
    const h = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.12, 0.05, 0.06)), drawerLineMat);
    h.position.set(0, dy, 0.37);
    toolGroup.add(h);
  });
  garageGroup.add(toolGroup);
  ctx.tagVocab(toolGroup, 'tool_chest');

  // Spare tire stack on left back corner
  const tireMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 }));
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.32, 0.13, 8, 16)), tireMat);
    t.rotation.x = Math.PI / 2;
    t.position.set(-2.45, 0.28 + i * 0.26, -1.65);
    garageGroup.add(t);
  }

  // Hydraulic two-post yellow lift arms beneath truck
  const liftGroup = new THREE.Group();
  liftGroup.position.set(-0.2, 0.14, 0.2);
  [-1.2, 1.2].forEach((lx) => {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.24, 3.2, 0.24)), yellowMat);
    post.position.set(0, 1.6, lx);
    liftGroup.add(post);
  });
  const liftPlatform = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(3.8, 0.14, 1.85)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.42 }))
  );
  liftPlatform.position.y = 0.25;
  liftGroup.add(liftPlatform);
  garageGroup.add(liftGroup);

  // Warm overhead garage work light
  const bayLight = new THREE.PointLight('#fde68a', 3.2, 12, 1.2);
  bayLight.position.set(0, 3.6, 0.4);
  garageGroup.add(bayLight);

  ctx.enableShadows(garageGroup, true, true);
  ctx.tagVocab(garageGroup, 'repair_garage');

  // --- COMPOSITE TRUCK ON LIFT ---
  const truckRig = buildCompositeCar(ctx, 0x2563eb, true);
  truckRig.group.position.set(2.6, 0.46, -0.1);
  root.add(truckRig.group);
  ctx.tagVocab(truckRig.group, 'truck_on_lift');

  // --- MECHANIC + ANIMATED WRENCH ---
  const mechGroup = new THREE.Group();
  mechGroup.position.set(0.65, 0.14, 1.15);
  const coverallMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.72 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6bc98, roughness: 0.68 }));
  const legs = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.36, 0.78, 0.26)), coverallMat);
  legs.position.y = 0.39;
  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.46, 0.62, 0.28)), coverallMat);
  torso.position.y = 1.08;
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.2, 12, 10)), skinMat);
  head.position.y = 1.62;
  const cap = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }))
  );
  cap.position.y = 1.76;

  const armPivot = new THREE.Group();
  armPivot.position.set(0.28, 1.32, 0);
  const arm = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.48, 8)), coverallMat);
  arm.position.y = -0.22;
  const wrench = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.46, 0.05)), yellowMat);
  wrench.position.set(0.06, -0.45, 0.14);
  armPivot.add(arm, wrench);
  mechGroup.add(legs, torso, head, cap, armPivot);
  mechGroup.rotation.y = Math.PI * 0.25;
  addContactShadow(ctx, mechGroup, 0.9, 0.9, 0, 0.02, 0, 0.36);
  ctx.enableShadows(mechGroup, true, true);
  root.add(mechGroup);
  ctx.tagVocab(mechGroup, 'mechanic');

  // --- DASHED AMBER CONNECTOR ARROW FROM EMPTY DRIVEWAY -> GARAGE ---
  const connCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.4, 0.95, 0.4),
    new THREE.Vector3(-0.7, 1.85, 0.6),
    new THREE.Vector3(0.85, 1.45, 0.1),
  ]);
  const connMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72 })
  );
  const connTube = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(connCurve, 24, 0.055, 8, false)),
    connMat
  );
  root.add(connTube);

  // --- FLOATING BADGES ---
  const lblMiss = makeBadge(ctx, localTextures, "COULDN'T GO · 8 AM", 'sáng nay phải ở nhà chờ', '#ef4444');
  lblMiss.position.set(-4.3, 2.55, 0.4);
  root.add(lblMiss);
  ctx.tagVocab(lblMiss, 'empty_driveway');

  const lblFix = makeBadge(ctx, localTextures, 'BEING FIXED', 'xe tải vẫn đang sửa ở gara', '#facc15');
  lblFix.position.set(2.6, 3.65, 0.1);
  root.add(lblFix);
  ctx.tagVocab(lblFix, 'truck_on_lift');

  const update = (progress: number, elapsed: number) => {
    const lifted = smoothRange(progress, 0.25, 0.68);

    // Raise hydraulic platform & truck smoothly inside the garage bay
    const liftY = lifted * 0.48;
    liftPlatform.position.y = 0.25 + liftY;
    truckRig.group.position.y = 0.46 + liftY;

    // Flash brake/hazard lights while truck is being serviced
    const flash = Math.sin(elapsed * 7) > 0;
    truckRig.brakeMat.emissiveIntensity = flash ? 1.5 : 0.15;

    // Mechanic waves wrench actively while fixing truck
    armPivot.rotation.x = -1.1 + Math.sin(elapsed * 5.2) * 0.35;
    connMat.opacity = 0.35 + lifted * 0.55 + Math.sin(elapsed * 4) * 0.1;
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
