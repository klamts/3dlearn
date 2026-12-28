import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  SceneBuildContext,
} from '../helpers';

const _tempNormal = new THREE.Color('#34d399');
const _tempLowFever = new THREE.Color('#f59e0b');
const _cheekNormal = new THREE.Color('#e8be9b');
const _cheekWarm = new THREE.Color('#e8998d');

function makeFeverBoardTexture(ctx: SceneBuildContext, localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 300;
  const g = canvas.getContext('2d');
  if (g) {
    // Dark matte medical monitor frame
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 300);

    // Subtle grid lines
    g.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    g.lineWidth = 2;
    [70, 145, 220].forEach((gy) => {
      g.beginPath();
      g.moveTo(42, gy);
      g.lineTo(480, gy);
      g.stroke();
    });

    // Reference labels (°F)
    g.fillStyle = '#cbd5e1';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText('100°', 6, 76);
    g.fillText('99°', 12, 151);
    g.fillText('98.7°', 4, 226);

    // Title
    g.fillStyle = '#f8fafc';
    g.font = 'bold 22px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('FEVER TRACKER (°F)', 44, 34);

    // Key annotation labels
    g.fillStyle = '#34d399';
    g.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('DROPPED ↓', 180, 268);

    g.fillStyle = '#f59e0b';
    g.fillText('GONE BACK UP ↑', 310, 118);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

export function buildLowGradeFeverScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#dde6f0', 0.014);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#dde6f0');

  const hemi = new THREE.HemisphereLight('#fff8eb', '#a69682', 0.92);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff1d4', 2.05);
  sun.position.set(8, 13, 10);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
  }
  root.add(sun);

  // --- BEDROOM FLOOR & SOFT WALLS (Corner Diorama) ---
  const floorMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0xb9926b, roughness: 0.72 })
  );
  const floor = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(10.5, 0.24, 9.0)), floorMat);
  floor.position.set(0, -0.12, 0);
  floor.receiveShadow = true;
  root.add(floor);

  const rug = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(5.6, 0.04, 4.2)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.rug, color: 0xe8dfd1, roughness: 0.95 }))
  );
  rug.position.set(-0.2, 0.02, 0.4);
  rug.receiveShadow = true;
  root.add(rug);

  const wallMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.plaster, color: 0xebe4d8, roughness: 0.92 })
  );
  const backWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(10.5, 5.2, 0.26)), wallMat);
  backWall.position.set(0, 2.6, -4.37);
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.26, 5.2, 9.0)), wallMat);
  leftWall.position.set(-5.12, 2.6, 0);
  leftWall.receiveShadow = true;
  root.add(backWall, leftWall);

  // --- MORNING WINDOW (warm sunlight streaming in) ---
  const winGroup = new THREE.Group();
  winGroup.position.set(-4.95, 2.7, -0.4);
  const frameMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const winFrame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 2.4, 2.8)), frameMat);
  const skyPane = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.18, 2.1, 2.5)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xcbe8ff }))
  );
  const mullionH = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.2, 0.08, 2.5)), frameMat);
  const mullionV = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.2, 2.1, 0.08)), frameMat);
  winGroup.add(winFrame, skyPane, mullionH, mullionV);
  root.add(winGroup);
  ctx.tagVocab(winGroup, 'window');

  // --- COZY BED ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-0.6, 0.04, -1.35);
  const bedWood = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6f4b30, roughness: 0.78 }));
  const mattressMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8f9fb, roughness: 0.9 }));
  const blanketMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c8ab5, roughness: 0.88 }));
  const pillowMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }));

  const bedFrame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.2, 0.48, 4.4)), bedWood);
  bedFrame.position.y = 0.24;
  const headboard = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.35, 1.8, 0.22)), bedWood);
  headboard.position.set(0, 0.9, -2.18);
  const mattress = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.0, 0.36, 4.15)), mattressMat);
  mattress.position.y = 0.62;
  const blanket = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.08, 0.4, 2.85)), blanketMat);
  blanket.position.set(0, 0.74, 0.62);
  const p1 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.24, 0.76)), pillowMat);
  p1.position.set(-0.58, 0.92, -1.55);
  p1.rotation.x = 0.2;
  const p2 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.24, 0.76)), pillowMat);
  p2.position.set(0.58, 0.92, -1.55);
  p2.rotation.x = 0.16;
  bedGroup.add(bedFrame, headboard, mattress, blanket, p1, p2);
  addContactShadow(ctx, bedGroup, 3.8, 4.9, 0, 0.01, 0, 0.32);
  ctx.enableShadows(bedGroup, true, true);
  root.add(bedGroup);
  ctx.tagVocab(bedGroup, 'bed');

  // --- RESTING PATIENT (running a low-grade fever!) ---
  const patient = new THREE.Group();
  patient.position.set(-0.6, 0.94, -1.55);
  const pjsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe8be9b, roughness: 0.72 }));
  const hairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x2d221c, roughness: 0.9 }));

  const shoulders = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.92, 0.36, 0.56)), pjsMat);
  shoulders.position.set(0, 0.06, 0.34);
  shoulders.rotation.x = 0.25;
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.28, 16, 14)), skinMat);
  head.position.set(0, 0.34, -0.02);
  const hair = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.29, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat
  );
  hair.position.set(0, 0.36, -0.08);
  hair.rotation.x = -0.35;
  patient.add(shoulders, head, hair);
  ctx.enableShadows(patient, true, true);
  root.add(patient);
  ctx.tagVocab(patient, 'patient');

  // Cool damp compress towel on patient's forehead
  const towel = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.08, 0.16)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.85 }))
  );
  towel.position.set(-0.6, 1.48, -1.42);
  towel.rotation.x = 0.42;
  root.add(towel);
  ctx.tagVocab(towel, 'cool_towel');

  // --- BEDSIDE NIGHTSTAND WITH THERMOMETER, WARM TEA & TISSUE BOX ---
  const standGroup = new THREE.Group();
  standGroup.position.set(2.0, 0.04, -2.5);
  const standBody = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.3, 0.96, 1.05)), bedWood);
  standBody.position.y = 0.48;
  const knob = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.06, 8, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 }))
  );
  knob.position.set(0, 0.62, 0.55);
  standGroup.add(standBody, knob);
  addContactShadow(ctx, standGroup, 1.65, 1.35, 0, 0.01, 0, 0.32);
  ctx.enableShadows(standGroup, true, true);
  root.add(standGroup);

  // Digital Thermometer resting on nightstand
  const thermGroup = new THREE.Group();
  thermGroup.position.set(1.75, 1.04, -2.25);
  thermGroup.rotation.y = 0.4;
  const tBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.06, 0.76)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }))
  );
  const tTipMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x34d399, emissiveIntensity: 0.9 })
  );
  const tScreen = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.025, 0.24)), tTipMat);
  tScreen.position.set(0, 0.036, 0.04);
  thermGroup.add(tBody, tScreen);
  root.add(thermGroup);
  ctx.tagVocab(thermGroup, 'thermometer');

  // Warm herbal tea mug + softly rising steam puffs
  const mugGroup = new THREE.Group();
  mugGroup.position.set(2.3, 1.0, -2.65);
  const mugBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.3, 14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe8a87c, roughness: 0.38 }))
  );
  mugBody.position.y = 0.15;
  const teaTop = new THREE.Mesh(
    ctx.registerGeo(new THREE.CircleGeometry(0.14, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.2 }))
  );
  teaTop.rotation.x = -Math.PI / 2;
  teaTop.position.y = 0.285;
  mugGroup.add(mugBody, teaTop);

  const steamPuffs: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const sm = ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45 })
    );
    const puff = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.065, 8, 8)), sm);
    mugGroup.add(puff);
    steamPuffs.push({ mesh: puff, mat: sm, phase: i * 0.33 });
  }
  root.add(mugGroup);
  ctx.tagVocab(mugGroup, 'tea_mug');

  // Neat tissue box ("not tons of coughing or anything")
  const tissueGroup = new THREE.Group();
  tissueGroup.position.set(2.25, 1.0, -2.18);
  const box = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.22, 0.28)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xbfdbfe, roughness: 0.65 }))
  );
  box.position.y = 0.11;
  const paper = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(0.1, 0.2, 5)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }))
  );
  paper.position.y = 0.26;
  tissueGroup.add(box, paper);
  root.add(tissueGroup);
  ctx.tagVocab(tissueGroup, 'tissue_box');

  // --- WALL FEVER TRACKER MONITOR (Shows DROP to 98.7 -> GONE BACK UP to 99°F!) ---
  const boardGroup = new THREE.Group();
  boardGroup.position.set(1.85, 2.75, -4.18);
  const boardTex = makeFeverBoardTexture(ctx, localTextures);
  const screen = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(3.85, 2.25, 0.12)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ map: boardTex }))
  );
  const bezel = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(4.05, 2.45, 0.08)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }))
  );
  bezel.position.z = -0.05;
  boardGroup.add(bezel, screen);

  // 3D curve plotted right across the monitor screen:
  // Starts near 100°F -> DROPS to 98.7°F -> GONE BACK UP to 99.0°F!
  const feverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.45, 0.56, 0.09), // 100.0°F
    new THREE.Vector3(-0.75, 0.05, 0.09), // dropping
    new THREE.Vector3(-0.08, -0.52, 0.09), // 98.7°F (dropped!)
    new THREE.Vector3(0.55, -0.46, 0.09), // steadies briefly
    new THREE.Vector3(1.12, -0.05, 0.09), // rising back up!
    new THREE.Vector3(1.55, 0.06, 0.09), // 99.0°F (gone back up!)
  ]);
  const curveTube = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(feverCurve, 42, 0.048, 8, false)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.85 }))
  );
  boardGroup.add(curveTube);

  // Glowing animated marker dot traveling along the temperature curve!
  const markerMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.8 })
  );
  const markerDot = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.115, 14, 12)), markerMat);
  boardGroup.add(markerDot);

  root.add(boardGroup);
  ctx.tagVocab(boardGroup, 'fever_chart');

  const tmpPt = new THREE.Vector3();

  const update = (progress: number, elapsed: number) => {
    // Move glowing dot cleanly across the fever curve matching the story timeline!
    feverCurve.getPointAt(Math.min(0.99, Math.max(0.01, progress)), tmpPt);
    markerDot.position.copy(tmpPt);
    markerDot.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.14);

    // Color shifts green around the 98.7°F trough (0.35–0.58) and warm amber when gone back up to 99°F!
    const lowFeverZone = Math.min(1, Math.max(0, Math.abs(progress - 0.44) / 0.28));
    markerMat.color.copy(_tempNormal).lerp(_tempLowFever, lowFeverZone);
    markerMat.emissive.copy(_tempNormal).lerp(_tempLowFever, lowFeverZone);
    tTipMat.color.copy(_tempNormal).lerp(_tempLowFever, lowFeverZone);
    tTipMat.emissive.copy(_tempNormal).lerp(_tempLowFever, lowFeverZone);
    skinMat.color.copy(_cheekNormal).lerp(_cheekWarm, lowFeverZone * 0.55);

    // Gentle calm breathing motion on patient's shoulders (no heavy coughing!)
    patient.position.y = 0.94 + Math.sin(elapsed * 1.45) * 0.018;

    // Gentle rising tea steam puffs
    steamPuffs.forEach((p) => {
      const cy = (elapsed * 0.42 + p.phase) % 1;
      p.mesh.position.set(Math.sin(cy * 5 + p.phase * 6) * 0.04, 0.34 + cy * 0.48, 0);
      p.mesh.scale.setScalar(0.55 + cy * 1.15);
      p.mat.opacity = (1 - cy) * 0.45;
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
