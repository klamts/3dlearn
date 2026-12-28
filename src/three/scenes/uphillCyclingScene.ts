import * as THREE from 'three';
import {
  addContactShadow,
  buildLeafyTree,
  buildPineTree,
  BuiltScenarioScene,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

function roadHeightAt(x: number): number {
  // Smooth valley approach -> steady steep climb -> gentle summit crest
  const t = THREE.MathUtils.clamp((x + 3.2) / 10.6, 0, 1);
  const smooth = t * t * (3 - 2 * t);
  return smooth * 4.2;
}

function roadSlopeAngleAt(x: number): number {
  const dx = 0.08;
  const dy = roadHeightAt(x + dx) - roadHeightAt(x - dx);
  return Math.atan2(dy, dx * 2);
}

function makeBadge(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  title: string,
  sub: string,
  accent: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 132;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(13, 18, 28, 0.90)';
    g.strokeStyle = accent;
    g.lineWidth = 6;
    const r = 22;
    const x = 14;
    const y = 14;
    const w = 452;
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
    g.font = 'bold 38px "Plus Jakarta Sans", system-ui, sans-serif';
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
  sp.scale.set(3.15, 0.86, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeGradeSignTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#f59e0b';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#111827';
    g.lineWidth = 14;
    g.strokeRect(12, 12, 232, 232);

    // Draw steep slope triangle graphic
    g.fillStyle = '#111827';
    g.beginPath();
    g.moveTo(46, 194);
    g.lineTo(208, 194);
    g.lineTo(208, 118);
    g.closePath();
    g.fill();

    // Upward arrow above ramp
    g.strokeStyle = '#111827';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(54, 152);
    g.lineTo(176, 94);
    g.stroke();

    g.fillStyle = '#111827';
    g.font = 'bold 54px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('12%', 96, 86);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeSummitBannerTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 96);
    // Checkered borders on left & right
    const sq = 16;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
        g.fillRect(c * sq, r * sq, sq, sq);
        g.fillRect(512 - (c + 1) * sq, r * sq, sq, sq);
      }
    }
    g.fillStyle = '#fbbf24';
    g.fillRect(64, 0, 384, 8);
    g.fillRect(64, 88, 384, 8);

    g.fillStyle = '#f8fafc';
    g.font = 'bold 42px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SUMMIT · MAX SPEED', 256, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

interface TubeLink {
  mesh: THREE.Mesh;
}

function createStrut(
  ctx: SceneBuildContext,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material
): TubeLink {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = ctx.registerGeo(new THREE.CylinderGeometry(radius, radius, len, 8));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return { mesh };
}

function buildWheel(
  ctx: SceneBuildContext,
  radius: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  spokeMat: THREE.Material
): THREE.Group {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(radius, 0.048, 10, 24)), tireMat);
  const rim = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(radius - 0.042, 0.022, 8, 24)), rimMat);
  const hub = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10)), rimMat);
  hub.rotation.x = Math.PI / 2;
  wheel.add(tire, rim, hub);

  const spokeGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.008, 0.008, (radius - 0.05) * 2, 5));
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.rotation.z = (i * Math.PI) / 6;
    wheel.add(spoke);
  }
  return wheel;
}

export function buildUphillCyclingScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Crisp alpine morning atmosphere
  const skyColor = '#cde4f7';
  ctx.scene.background = new THREE.Color(skyColor);
  ctx.scene.fog = new THREE.FogExp2(skyColor, 0.016);

  const hemi = new THREE.HemisphereLight('#e0f2fe', '#3a5a3c', 0.9);
  root.add(hemi);

  const sunKey = new THREE.DirectionalLight('#fff5de', 2.0);
  sunKey.position.set(10, 18, 11);
  if (!ctx.isSoftwareGl) {
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(2048, 2048);
    sunKey.shadow.camera.left = -16;
    sunKey.shadow.camera.right = 16;
    sunKey.shadow.camera.top = 14;
    sunKey.shadow.camera.bottom = -12;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.025;
  }
  root.add(sunKey);

  const rimLight = new THREE.DirectionalLight('#b4d7fb', 0.55);
  rimLight.position.set(-12, 8, -10);
  root.add(rimLight);

  // --- CONTOURED ALPINE HILL & ASPHALT ROAD ("going uphill") ---
  const slopeGroup = new THREE.Group();
  root.add(slopeGroup);

  const segX = 44;
  const xMin = -11;
  const xMax = 12;
  const hillDepth = 18;
  const hillGeo = ctx.registerGeo(new THREE.PlaneGeometry(xMax - xMin, hillDepth, segX, 16));
  const posAttr = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i) + (xMin + xMax) * 0.5;
    const py = posAttr.getY(i); // rotated -PI/2 around X later, so +localY => -worldZ (background)
    const baseY = roadHeightAt(px);
    const edgeDist = Math.max(0, Math.abs(py) - 2.3);
    const sideBank = py > 2.3 ? edgeDist * 0.28 + Math.sin(px * 0.45) * 0.35 : -edgeDist * 0.14;
    posAttr.setZ(i, baseY + sideBank);
  }
  hillGeo.computeVertexNormals();
  const hillMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.grass,
      color: 0x4f7f44,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const hillMesh = new THREE.Mesh(hillGeo, hillMat);
  hillMesh.rotation.x = -Math.PI / 2;
  hillMesh.position.set((xMin + xMax) * 0.5, -0.05, 0);
  hillMesh.receiveShadow = true;
  slopeGroup.add(hillMesh);

  // Extended distant ground skirt fading into fog so terrain never floats
  const skirtMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x456e3f, roughness: 0.95 })
  );
  const skirt = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(90, 90)), skirtMat);
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(0, -0.65, 0);
  skirt.receiveShadow = true;
  root.add(skirt);

  // Distant mountain ridges in background for depth
  const ridgeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x6b879e, roughness: 0.95 })
  );
  [
    [-11, 2.2, -16, 7.5, 7.5],
    [-1.5, 3.8, -19, 9.2, 9.5],
    [10, 4.8, -16, 8.6, 10.5],
  ].forEach(([mx, my, mz, r, h]) => {
    const peak = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(r, h, 6)), ridgeMat);
    peak.position.set(mx, my, mz);
    peak.rotation.y = mx * 0.3;
    root.add(peak);
  });

  // Curved asphalt road slab following roadHeightAt(x)
  const roadGeo = ctx.registerGeo(new THREE.PlaneGeometry(xMax - xMin, 3.6, segX, 1));
  const rPos = roadGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const px = rPos.getX(i) + (xMin + xMax) * 0.5;
    rPos.setZ(i, roadHeightAt(px) + 0.04);
  }
  roadGeo.computeVertexNormals();
  const roadMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f3640,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set((xMin + xMax) * 0.5, 0, 0);
  roadMesh.receiveShadow = true;
  slopeGroup.add(roadMesh);

  // Dashed yellow centerline & road shoulder white edges
  const dashMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  const edgeMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  for (let x = -9.5; x <= 10.2; x += 1.45) {
    const y = roadHeightAt(x) + 0.055;
    const ang = roadSlopeAngleAt(x);
    const dash = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.75, 0.02, 0.1)), dashMat);
    dash.position.set(x, y, 0);
    dash.rotation.z = ang;
    slopeGroup.add(dash);
  }
  [-1.62, 1.62].forEach((ez) => {
    for (let x = -10.2; x <= 11.2; x += 0.9) {
      const y = roadHeightAt(x) + 0.052;
      const ang = roadSlopeAngleAt(x);
      const curb = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.92, 0.025, 0.1)), edgeMat);
      curb.position.set(x, y, ez);
      curb.rotation.z = ang;
      slopeGroup.add(curb);
    }
  });

  // Guardrail posts along front edge of steep climb
  const postMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 }));
  for (let x = -4.0; x <= 8.0; x += 2.0) {
    const post = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.8, 8)), postMat);
    post.position.set(x, roadHeightAt(x) + 0.35, 2.05);
    post.castShadow = true;
    slopeGroup.add(post);
  }

  ctx.tagVocab(slopeGroup, 'uphill_slope');

  // --- TREES & NATURAL ALPINE ROCKS ---
  const rockMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 }));
  [
    [-7.5, -4.4, 0.85],
    [-1.2, -4.8, 1.05],
    [3.8, -5.2, 0.95],
    [8.2, -4.2, 1.15],
  ].forEach(([rx, rz, rs]) => {
    const r = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(0.55 * rs, 0)), rockMat);
    const ry = roadHeightAt(rx) + Math.max(0, Math.abs(rz) - 2.3) * 0.25;
    r.position.set(rx, ry + 0.18 * rs, rz);
    r.rotation.set(rx, rz, 0.3);
    r.castShadow = true;
    r.receiveShadow = true;
    root.add(r);
  });

  const treeSpots: [number, number, number, boolean][] = [
    [-8.8, -5.6, 1.05, true],
    [-5.8, -6.4, 0.92, false],
    [-3.1, -6.8, 1.18, true],
    [0.5, -7.2, 1.08, true],
    [3.6, -6.6, 0.95, false],
    [6.6, -7.0, 1.22, true],
    [9.4, -5.8, 1.0, true],
  ];
  treeSpots.forEach(([tx, tz, ts, isPine]) => {
    const tree = isPine ? buildPineTree(ctx, ts, 0x2b5839) : buildLeafyTree(ctx, ts, 0x4b7d3f);
    const ty = roadHeightAt(tx) + Math.max(0, Math.abs(tz) - 2.3) * 0.27;
    tree.position.set(tx, ty - 0.12, tz);
    root.add(tree);
  });

  // --- 12% UPHILL GRADE SIGN ---
  const signGroup = new THREE.Group();
  const signX = -2.2;
  signGroup.position.set(signX, roadHeightAt(signX), -2.45);
  const signPole = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 8)),
    postMat
  );
  signPole.position.y = 1.175;
  const signTex = makeGradeSignTexture(localTextures);
  const signPlate = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.12, 1.12, 0.06)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 }))
  );
  signPlate.position.set(0, 2.25, 0.04);
  signPlate.rotation.z = Math.PI / 4; // Classic diamond warning sign
  signGroup.add(signPole, signPlate);
  addContactShadow(ctx, signGroup, 0.9, 0.9, 0, 0.02, 0, 0.3);
  ctx.enableShadows(signGroup, true, true);
  root.add(signGroup);
  ctx.tagVocab(signGroup, 'grade_sign');

  // --- SUMMIT FINISH ARCH (x = 7.4) ---
  const summitGroup = new THREE.Group();
  const archX = 7.4;
  const archY = roadHeightAt(archX);
  summitGroup.position.set(archX, archY, 0);
  const archPoleMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.32 })
  );
  [-2.05, 2.05].forEach((az) => {
    const p = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 10)), archPoleMat);
    p.position.set(0, 1.8, az);
    summitGroup.add(p);
  });
  const bannerTex = makeSummitBannerTexture(localTextures);
  const banner = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.18, 0.78, 4.3)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 }))
  );
  banner.position.set(0, 3.35, 0);
  summitGroup.add(banner);
  ctx.enableShadows(summitGroup, true, true);
  root.add(summitGroup);
  ctx.tagVocab(summitGroup, 'summit_arch');

  const lblSummit = makeBadge(ctx, localTextures, 'MAX SPEED · UPHILL', 'duy trì tốc độ tối đa', '#f59e0b');
  lblSummit.position.set(archX, archY + 4.45, 0);
  root.add(lblSummit);
  ctx.tagVocab(lblSummit, 'max_speed');

  // --- HERO COMPOSITE ROAD BIKE + CYCLIST ---
  const riderRoot = new THREE.Group();
  root.add(riderRoot);

  const bikeGroup = new THREE.Group();
  riderRoot.add(bikeGroup);

  const frameMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      metalness: 0.55,
      roughness: 0.24,
      clearcoat: 0.9,
      clearcoatRoughness: 0.15,
    })
  );
  const darkMetalMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 })
  );
  const tireMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 }));
  const rimMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 }));
  const spokeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 }));

  const wheelRadius = 0.46;
  const rearWheel = buildWheel(ctx, wheelRadius, tireMat, rimMat, spokeMat);
  rearWheel.position.set(-0.68, wheelRadius, 0);
  const frontWheel = buildWheel(ctx, wheelRadius, tireMat, rimMat, spokeMat);
  frontWheel.position.set(0.68, wheelRadius, 0);
  bikeGroup.add(rearWheel, frontWheel);

  // Diamond racing frame joints
  const bb = new THREE.Vector3(-0.08, 0.42, 0); // bottom bracket
  const seatCluster = new THREE.Vector3(-0.3, 1.04, 0);
  const headTop = new THREE.Vector3(0.46, 1.08, 0);
  const headBot = new THREE.Vector3(0.5, 0.9, 0);
  const rearAxle = new THREE.Vector3(-0.68, wheelRadius, 0);
  const frontAxle = new THREE.Vector3(0.68, wheelRadius, 0);

  bikeGroup.add(
    createStrut(ctx, bb, seatCluster, 0.032, frameMat).mesh,
    createStrut(ctx, seatCluster, headTop, 0.03, frameMat).mesh,
    createStrut(ctx, bb, headBot, 0.036, frameMat).mesh,
    createStrut(ctx, headBot, headTop, 0.034, frameMat).mesh,
    createStrut(ctx, rearAxle, bb, 0.02, frameMat).mesh,
    createStrut(ctx, rearAxle, seatCluster, 0.018, frameMat).mesh,
    createStrut(ctx, frontAxle, headBot, 0.024, darkMetalMat).mesh
  );

  // Seatpost + saddle
  const seatTop = new THREE.Vector3(-0.34, 1.24, 0);
  bikeGroup.add(createStrut(ctx, seatCluster, seatTop, 0.022, darkMetalMat).mesh);
  const saddle = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.28, 0.06, 0.14)), tireMat);
  saddle.position.set(-0.34, 1.26, 0);
  bikeGroup.add(saddle);

  // Stem & curved drop handlebars
  const stemEnd = new THREE.Vector3(0.58, 1.15, 0);
  bikeGroup.add(createStrut(ctx, headTop, stemEnd, 0.022, darkMetalMat).mesh);
  const bar = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.54, 8)), tireMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.copy(stemEnd);
  bikeGroup.add(bar);
  // Brake hoods
  [-0.24, 0.24].forEach((bz) => {
    const hood = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.11, 0.11, 0.05)), tireMat);
    hood.position.set(stemEnd.x + 0.07, stemEnd.y + 0.02, bz);
    bikeGroup.add(hood);
  });

  // --- PEDALS & CRANKSET ("pedal harder") ---
  const crankGroup = new THREE.Group();
  crankGroup.position.copy(bb);
  const chainring = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 16)),
    rimMat
  );
  chainring.rotation.x = Math.PI / 2;
  chainring.position.z = 0.085;
  crankGroup.add(chainring);

  const armGeo = ctx.registerGeo(new THREE.BoxGeometry(0.24, 0.045, 0.025));
  const pedalGeo = ctx.registerGeo(new THREE.BoxGeometry(0.11, 0.032, 0.12));
  const leftCrank = new THREE.Group();
  const lArm = new THREE.Mesh(armGeo, darkMetalMat);
  lArm.position.set(-0.11, 0, -0.11);
  const leftPedal = new THREE.Mesh(pedalGeo, rimMat);
  leftPedal.position.set(-0.22, 0, -0.16);
  leftCrank.add(lArm, leftPedal);

  const rightCrank = new THREE.Group();
  const rArm = new THREE.Mesh(armGeo, darkMetalMat);
  rArm.position.set(0.11, 0, 0.11);
  const rightPedal = new THREE.Mesh(pedalGeo, rimMat);
  rightPedal.position.set(0.22, 0, 0.16);
  rightCrank.add(rArm, rightPedal);
  crankGroup.add(leftCrank, rightCrank);
  bikeGroup.add(crankGroup);

  // Glowing torque/power rings around the pedals showing harder pedaling force!
  const torqueMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const torqueRing1 = new THREE.Mesh(
    ctx.registerGeo(new THREE.RingGeometry(0.26, 0.34, 24, 1, 0, Math.PI * 1.15)),
    torqueMat
  );
  torqueRing1.position.set(bb.x, bb.y, 0.22);
  const torqueRing2 = new THREE.Mesh(
    ctx.registerGeo(new THREE.RingGeometry(0.39, 0.45, 24, 1, Math.PI * 0.85, Math.PI * 1.05)),
    torqueMat
  );
  torqueRing2.position.set(bb.x, bb.y, 0.22);
  bikeGroup.add(torqueRing1, torqueRing2);

  ctx.tagVocab(bikeGroup, 'road_bike');
  ctx.tagVocab(crankGroup, 'pedals');
  ctx.tagVocab(torqueRing1, 'pedals');

  // --- CYCLIST FIGURE ---
  const cyclistGroup = new THREE.Group();
  riderRoot.add(cyclistGroup);

  const jerseyMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }));
  const shortsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xdba982, roughness: 0.68 }));
  const helmetMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.1, clearcoat: 0.85 })
  );
  const shoeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));

  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(-0.28, 1.32, 0);
  cyclistGroup.add(hipsGroup);

  const pelvis = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.24, 0.2, 0.28)), shortsMat);
  hipsGroup.add(pelvis);

  const torso = new THREE.Group();
  torso.position.set(0.05, 0.08, 0);
  torso.rotation.z = -0.92; // Aero forward lean
  const chest = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.26, 0.58, 0.34)), jerseyMat);
  chest.position.y = 0.28;
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.16, 12, 10)), skinMat);
  head.position.set(0.08, 0.7, 0);
  head.rotation.z = 0.65;
  const helmet = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.175, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    helmetMat
  );
  helmet.position.set(0.06, 0.72, 0);
  helmet.rotation.z = 0.45;
  // Glasses visor accent
  const glasses = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.09, 0.06, 0.22)), tireMat);
  glasses.position.set(0.19, 0.68, 0);
  glasses.rotation.z = 0.65;
  torso.add(chest, head, helmet, glasses);
  hipsGroup.add(torso);

  // Arms reaching forward to handlebars
  [-0.19, 0.19].forEach((az) => {
    const arm = createStrut(
      ctx,
      new THREE.Vector3(0.45, 0.46, az),
      new THREE.Vector3(0.84, -0.14, az * 1.1),
      0.048,
      skinMat
    ).mesh;
    hipsGroup.add(arm);
  });

  // Animated legs
  function makeLeg(zOffset: number) {
    const legPivot = new THREE.Group();
    legPivot.position.set(0, -0.02, zOffset);
    const thigh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.075, 0.06, 0.48, 8)), shortsMat);
    thigh.position.y = -0.22;
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    const calf = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.055, 0.042, 0.46, 8)), skinMat);
    calf.position.y = -0.22;
    const shoe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.22, 0.08, 0.1)), shoeMat);
    shoe.position.set(0.05, -0.46, 0);
    knee.add(calf, shoe);
    legPivot.add(thigh, knee);
    hipsGroup.add(legPivot);
    return { legPivot, knee };
  }
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);

  addContactShadow(ctx, riderRoot, 2.0, 0.9, 0, 0.03, 0, 0.36);
  ctx.enableShadows(cyclistGroup, true, true);
  ctx.enableShadows(bikeGroup, true, true);
  ctx.tagVocab(cyclistGroup, 'cyclist');

  // --- AERODYNAMIC SPEED TRAIL STREAKS ---
  const trailGroup = new THREE.Group();
  root.add(trailGroup);
  const trailMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
  );
  const streaks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.35, 0.055, 0.07)), trailMat);
    trailGroup.add(s);
    streaks.push(s);
  }
  ctx.tagVocab(trailGroup, 'speed_trail');

  const update = (progress: number, elapsed: number) => {
    const x = THREE.MathUtils.lerp(-7.6, 8.0, progress);
    const y = roadHeightAt(x);
    const slopeAng = roadSlopeAngleAt(x);
    const climbFactor = smoothRange(slopeAng, 0.06, 0.36);

    riderRoot.position.set(x, y + 0.04, 0);
    riderRoot.rotation.z = slopeAng;

    // Rider rises slightly out of saddle during steep climb and pumps harder
    hipsGroup.position.y = 1.32 + climbFactor * 0.14 + Math.abs(Math.sin(elapsed * 8.5)) * 0.03 * climbFactor;
    hipsGroup.rotation.z = -climbFactor * 0.08 + Math.sin(elapsed * 8.5) * 0.025;

    // Wheel rotation & surging pedal cadence
    const wheelAngle = -x * 2.1 - elapsed * (2.6 + climbFactor * 1.4);
    rearWheel.rotation.z = wheelAngle;
    frontWheel.rotation.z = wheelAngle;

    const cadence = elapsed * (7.2 + climbFactor * 3.8);
    crankGroup.rotation.z = -cadence;
    // Keep pedals level relative to bike
    leftPedal.rotation.z = cadence;
    rightPedal.rotation.z = cadence;

    // Synchronized pedaling leg kinematics
    const pedalSwingL = Math.sin(cadence);
    const pedalSwingR = Math.sin(cadence + Math.PI);
    leftLeg.legPivot.rotation.z = 0.25 + pedalSwingL * 0.58;
    leftLeg.knee.rotation.z = -0.65 - Math.max(0, -Math.cos(cadence)) * 0.65;
    rightLeg.legPivot.rotation.z = 0.25 + pedalSwingR * 0.58;
    rightLeg.knee.rotation.z = -0.65 - Math.max(0, -Math.cos(cadence + Math.PI)) * 0.65;

    // Effort torque rings intensify sharply on the uphill section
    torqueRing1.rotation.z = -cadence * 0.8;
    torqueRing2.rotation.z = cadence * 0.6;
    const effortScale = 0.88 + climbFactor * 0.38 + Math.sin(elapsed * 10) * 0.05;
    torqueRing1.scale.setScalar(effortScale);
    torqueRing2.scale.setScalar(effortScale);
    torqueMat.opacity = 0.18 + climbFactor * 0.68;

    // Slipstream speed streaks follow bike along road angle
    const streakColor = climbFactor > 0.45 ? 0xfbbf24 : 0x38bdf8;
    trailMat.color.setHex(streakColor);
    trailMat.opacity = 0.4 + Math.sin(elapsed * 8) * 0.18;
    streaks.forEach((s, i) => {
      const lag = 1.0 + ((elapsed * 5.2 + i * 0.38) % 2.2);
      const sx = x - Math.cos(slopeAng) * lag;
      const sy = roadHeightAt(sx) + 0.58 + (i % 3) * 0.42;
      s.position.set(sx, sy, (i - 2.5) * 0.22);
      s.rotation.z = roadSlopeAngleAt(sx);
      s.scale.x = 0.72 + (i % 2) * 0.48;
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
