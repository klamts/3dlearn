import * as THREE from 'three';
import {
  addContactShadow,
  buildLeafyTree,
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
  sp.scale.set(2.95, 0.8, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

interface PlantRig {
  group: THREE.Group;
  leaves: THREE.Mesh[];
  leafMat: THREE.MeshStandardMaterial;
}

function buildPottedPlant(ctx: SceneBuildContext, scale = 1, potHex = 0xc26d43): PlantRig {
  const group = new THREE.Group();
  const potMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: potHex, roughness: 0.86 }));
  const soilMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.96 }));
  const leafMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.72 }));

  const pot = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.32 * scale, 0.22 * scale, 0.48 * scale, 12)),
    potMat
  );
  pot.position.y = 0.24 * scale;
  const rim = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.32 * scale, 0.04 * scale, 6, 14)),
    potMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.48 * scale;
  const soil = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.28 * scale, 0.28 * scale, 0.04 * scale, 10)),
    soilMat
  );
  soil.position.y = 0.46 * scale;
  group.add(pot, rim, soil);

  const leaves: THREE.Mesh[] = [];
  const leafGeo = ctx.registerGeo(new THREE.SphereGeometry(0.18 * scale, 8, 6));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(0.65, 1.85, 0.35);
    leaf.position.set(Math.cos(a) * 0.16 * scale, 0.72 * scale, Math.sin(a) * 0.16 * scale);
    leaf.rotation.set(Math.sin(a) * 0.45, a, -Math.cos(a) * 0.45);
    group.add(leaf);
    leaves.push(leaf);
  }
  ctx.enableShadows(group, true, true);
  return { group, leaves, leafMat };
}

interface PersonRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

function buildPerson(
  ctx: SceneBuildContext,
  shirtHex: number,
  pantsHex: number,
  hasHat = false
): PersonRig {
  const group = new THREE.Group();
  const shirtMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.68 }));
  const pantsMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.78 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6bc98, roughness: 0.68 }));
  const hairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.85 }));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.78, 0);
  const ll = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.068, 0.76, 8)), pantsMat);
  ll.position.y = -0.38;
  leftLeg.add(ll);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.78, 0);
  const rl = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.068, 0.76, 8)), pantsMat);
  rl.position.y = -0.38;
  rightLeg.add(rl);

  const torso = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.46, 0.62, 0.28)), shirtMat);
  torso.position.y = 1.12;

  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.2, 14, 12)), skinMat);
  head.position.y = 1.66;
  const hair = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.21, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    hairMat
  );
  hair.position.y = 1.69;
  group.add(leftLeg, rightLeg, torso, head, hair);

  if (hasHat) {
    const hatMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd9b372, roughness: 0.88 }));
    const brim = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 16)), hatMat);
    brim.position.y = 1.82;
    const crown = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 14)), hatMat);
    crown.position.y = 1.91;
    group.add(brim, crown);
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.29, 1.38, 0);
  const la = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.48, 8)), shirtMat);
  la.position.y = -0.22;
  leftArm.add(la);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.29, 1.38, 0);
  const ra = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.48, 8)), shirtMat);
  ra.position.y = -0.22;
  rightArm.add(ra);

  group.add(leftArm, rightArm);
  addContactShadow(ctx, group, 0.9, 0.9, 0, 0.02, 0, 0.34);
  ctx.enableShadows(group, true, true);
  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

export function buildKeepPlantsAliveWalkScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Fresh sunny morning neighborhood sky
  const sky = '#cde9fb';
  ctx.scene.background = new THREE.Color(sky);
  ctx.scene.fog = new THREE.FogExp2(sky, 0.016);

  const hemi = new THREE.HemisphereLight('#f0f9ff', '#4b7440', 0.94);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff5db', 2.0);
  sun.position.set(10, 16, 12);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
  }
  root.add(sun);

  // --- EXTENDED GREEN LAWN & NEIGHBORHOOD SIDEWALK ---
  const lawn = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(80, 80)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x5d9449, roughness: 0.92 }))
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.04;
  lawn.receiveShadow = true;
  root.add(lawn);

  // Crisp concrete sidewalk running across the foreground
  const sidewalkGroup = new THREE.Group();
  const walkMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 }));
  const walk = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(28, 0.12, 2.35)), walkMat);
  walk.position.set(0, 0.02, 2.35);
  walk.receiveShadow = true;
  sidewalkGroup.add(walk);
  // Expansion joint lines along sidewalk
  const jointMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xa8a29e }));
  for (let x = -12; x <= 12; x += 2.2) {
    const j = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.06, 0.02, 2.3)), jointMat);
    j.position.set(x, 0.085, 2.35);
    sidewalkGroup.add(j);
  }
  root.add(sidewalkGroup);
  ctx.tagVocab(sidewalkGroup, 'sidewalk');

  // --- FRONT PORCH & HOUSE CORNER ---
  const porchGroup = new THREE.Group();
  porchGroup.position.set(-1.5, 0, -2.5);
  const houseMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.86 }));
  const roofMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 }));
  const deckMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8b623f, roughness: 0.82 }));
  const trimMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }));

  const houseWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(7.6, 4.4, 2.6)), houseMat);
  houseWall.position.set(0, 2.2, -1.6);
  const porchDeck = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(7.8, 0.36, 2.2)), deckMat);
  porchDeck.position.set(0, 0.18, 0.65);
  const roof = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(8.2, 0.25, 3.0)), roofMat);
  roof.position.set(0, 3.65, 0.45);
  roof.rotation.x = 0.16;
  const door = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.15, 2.25, 0.12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 }))
  );
  door.position.set(0.2, 1.48, -0.26);
  [-3.4, 3.4].forEach((px) => {
    const col = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.22, 3.3, 0.22)), trimMat);
    col.position.set(px, 1.8, 1.5);
    porchGroup.add(col);
  });
  porchGroup.add(houseWall, porchDeck, roof, door);
  ctx.enableShadows(porchGroup, true, true);
  root.add(porchGroup);
  ctx.tagVocab(porchGroup, 'front_porch');

  // Charming white picket fence along lawn border
  const fenceGroup = new THREE.Group();
  const rail = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(16, 0.1, 0.08)), trimMat);
  rail.position.set(0, 0.65, 0.95);
  fenceGroup.add(rail);
  for (let x = -7.5; x <= 7.5; x += 0.65) {
    if (x > -0.2 && x < 2.2) continue; // walkway gap
    const picket = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.18, 0.95, 0.07)), trimMat);
    picket.position.set(x, 0.475, 0.95);
    fenceGroup.add(picket);
  }
  ctx.enableShadows(fenceGroup, true, true);
  root.add(fenceGroup);

  // Shade tree framing right side
  const tree = buildLeafyTree(ctx, 1.25, 0x3f7a38);
  tree.position.set(5.6, 0, -2.2);
  root.add(tree);

  // --- MAILBOX ON SIDEWALK EDGE ---
  const mailGroup = new THREE.Group();
  mailGroup.position.set(3.1, 0, 1.15);
  const mPost = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.12, 1.15, 0.12)), trimMat);
  mPost.position.y = 0.575;
  const mBox = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.46, 0.3, 0.3)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }))
  );
  mBox.position.y = 1.22;
  mailGroup.add(mPost, mBox);
  ctx.enableShadows(mailGroup, true, true);
  root.add(mailGroup);
  ctx.tagVocab(mailGroup, 'mailbox');

  // --- POTTED PLANTS ("trying to keep these plants alive") ---
  const plantsGroup = new THREE.Group();
  root.add(plantsGroup);
  const plantRigs: PlantRig[] = [];
  const plantSpecs: [number, number, number, number, number][] = [
    [-2.4, 0.36, -1.0, 1.05, 0xc26d43],
    [-1.4, 0.36, -0.95, 0.92, 0x0284c7],
    [-0.55, 0.0, 0.15, 1.12, 0xb45309],
    [-3.3, 0.36, -1.05, 0.88, 0xd97706],
  ];
  plantSpecs.forEach(([px, py, pz, s, hex]) => {
    const pr = buildPottedPlant(ctx, s, hex);
    pr.group.position.set(px, py, pz);
    plantsGroup.add(pr.group);
    plantRigs.push(pr);
  });
  ctx.tagVocab(plantsGroup, 'potted_plants');

  // --- NEIGHBOR A (GARDENER) + WATERING CAN ---
  const gardener = buildPerson(ctx, 0x16a34a, 0x475569, true);
  gardener.group.position.set(-1.3, 0, 0.32);
  gardener.group.rotation.y = Math.PI * 0.18;
  root.add(gardener.group);
  ctx.tagVocab(gardener.group, 'gardener');

  const canGroup = new THREE.Group();
  canGroup.position.set(-0.88, 1.05, 0.42);
  const canMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.2 }));
  const canBody = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.32, 12)), canMat);
  const spout = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.03, 0.055, 0.36, 8)), canMat);
  spout.position.set(0.24, 0.08, 0);
  spout.rotation.z = -1.05;
  canGroup.add(canBody, spout);
  root.add(canGroup);
  ctx.tagVocab(canGroup, 'watering_can');

  // Animated water droplets pouring from watering can onto plants
  const dropMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
  );
  const dropGeo = ctx.registerGeo(new THREE.SphereGeometry(0.045, 6, 6));
  const droplets: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Mesh(dropGeo, dropMat);
    root.add(d);
    droplets.push(d);
  }

  // --- NEIGHBOR B (WALKER strolling past on sidewalk) ---
  const walker = buildPerson(ctx, 0x2563eb, 0x1e293b, false);
  walker.group.rotation.y = -Math.PI / 2;
  walker.group.position.set(3.2, 0.08, 2.35);
  root.add(walker.group);
  ctx.tagVocab(walker.group, 'walker');

  // --- FLOATING BADGES ---
  const lblPlants = makeBadge(ctx, localTextures, 'KEEP PLANTS ALIVE', 'cố giữ cho mấy chậu cây sống tươi', '#10b981');
  lblPlants.position.set(-1.6, 2.75, -0.2);
  root.add(lblPlants);
  ctx.tagVocab(lblPlants, 'potted_plants');

  const lblWalk = makeBadge(ctx, localTextures, 'OUT FOR A WALK', 'ra ngoài đi dạo thư giãn', '#0ea5e9');
  lblWalk.position.set(3.2, 2.58, 2.35);
  root.add(lblWalk);
  ctx.tagVocab(lblWalk, 'walker');

  const dryColor = new THREE.Color(0xca8a04);
  const lushColor = new THREE.Color(0x16a34a);
  const curColor = new THREE.Color();

  const update = (progress: number, elapsed: number) => {
    const watering = smoothRange(progress, 0.25, 0.72);
    const perkUp = smoothRange(progress, 0.35, 0.88);

    // Tilt watering can & animate water droplets down into the hero plant
    const tilt = watering * 0.65;
    canGroup.rotation.z = -tilt;
    gardener.rightArm.rotation.x = -0.8 - tilt * 0.4;
    gardener.leftArm.rotation.z = -0.35 - Math.sin(elapsed * 3.5) * 0.28 * (1 - watering * 0.5);

    droplets.forEach((d, i) => {
      const active = progress > 0.22 && progress < 0.8;
      d.visible = active;
      const life = (elapsed * 2.4 + i * 0.16) % 1;
      d.position.set(
        -0.58 + life * 0.12,
        1.08 - life * 0.62,
        0.38 - life * 0.22
      );
    });

    // Plants perk up from slightly drooping yellow-green to vibrant lush green!
    curColor.copy(dryColor).lerp(lushColor, perkUp);
    plantRigs.forEach((pr, idx) => {
      pr.leafMat.color.copy(curColor);
      pr.leaves.forEach((lf, li) => {
        const a = (li / 5) * Math.PI * 2;
        const droop = (1 - perkUp) * 0.35 + Math.sin(elapsed * 1.8 + idx + li) * 0.04;
        lf.rotation.x = Math.sin(a) * (0.35 + droop);
        lf.rotation.z = -Math.cos(a) * (0.35 + droop);
      });
    });

    // Walker strolls smoothly from right (x = 6.2) past the porch to left (x = -5.2)
    const wx = THREE.MathUtils.lerp(6.2, -5.2, progress);
    walker.group.position.set(wx, 0.08, 2.35);
    const step = Math.sin(elapsed * 5.2) * 0.48;
    walker.leftLeg.rotation.x = step;
    walker.rightLeg.rotation.x = -step;
    walker.leftArm.rotation.x = -step * 0.7;
    // Cheerful wave while passing right beside the gardener!
    const passing = smoothRange(wx, -3.5, -1.5) * (1 - smoothRange(wx, 1.5, 3.5));
    walker.rightArm.rotation.z = 0.2 + passing * (1.8 + Math.sin(elapsed * 7) * 0.3);
    lblWalk.position.set(wx, 2.58, 2.35);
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
