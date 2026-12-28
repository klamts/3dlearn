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

function makeTitleBanner(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[]
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 680;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(20, 25, 36, 0.92)';
    g.strokeStyle = '#6ca3cf';
    g.lineWidth = 6;
    roundRect(g, 14, 12, 652, 102, 22);
    g.fill();
    g.stroke();

    g.fillStyle = '#f8fafc';
    g.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText("BLOOM'S TAXONOMY (2001)", 340, 46);

    g.fillStyle = '#cbd5e1';
    g.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('6 layers of depth to learning · Remember → Create', 340, 86);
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
  sp.scale.set(5.6, 1.05, 1);
  sp.renderOrder = 22;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makePlaqueTexture(
  localTextures: THREE.CanvasTexture[],
  colorHex: string,
  title: string,
  subtitle: string,
  verbs: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 620;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = colorHex;
    roundRect(g, 0, 4, 620, 120, 14);
    g.fill();

    // Subtle dark border on top/bottom so stacked ribbons stay razor sharp
    g.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    g.lineWidth = 4;
    roundRect(g, 2, 6, 616, 116, 14);
    g.stroke();

    // Left accent bar
    g.fillStyle = 'rgba(15, 23, 42, 0.85)';
    g.fillRect(16, 22, 10, 84);

    g.fillStyle = '#0f172a';
    g.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(`${title.toUpperCase()} — ${subtitle}`, 40, 44);

    g.fillStyle = 'rgba(15, 23, 42, 0.82)';
    g.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(verbs, 40, 86);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeFrontLabelTexture(
  localTextures: THREE.CanvasTexture[],
  label: string,
  isDarkText: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 96;
  const g = canvas.getContext('2d');
  if (g) {
    g.clearRect(0, 0, 320, 96);
    g.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!isDarkText) {
      g.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      g.lineWidth = 8;
      g.strokeText(label, 160, 50);
    }
    g.fillStyle = isDarkText ? '#0f172a' : '#f8fafc';
    g.fillText(label, 160, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

interface TierSpec {
  id: string;
  label: string;
  subtitle: string;
  verbs: string;
  color: string;
  hex: number;
  darkText: boolean;
}

const TIERS: TierSpec[] = [
  {
    id: 'tier_remember',
    label: 'remember',
    subtitle: 'Recall facts & basic concepts',
    verbs: 'define, duplicate, list, memorize, repeat, state',
    color: '#888bc7',
    hex: 0x797cb8,
    darkText: false,
  },
  {
    id: 'tier_understand',
    label: 'understand',
    subtitle: 'Explain ideas or concepts',
    verbs: 'classify, describe, discuss, explain, identify, translate',
    color: '#86b7dc',
    hex: 0x6ca3cf,
    darkText: false,
  },
  {
    id: 'tier_apply',
    label: 'apply',
    subtitle: 'Use info in new situations',
    verbs: 'execute, implement, solve, use, demonstrate, sketch',
    color: '#6ca97f',
    hex: 0x4f9668,
    darkText: false,
  },
  {
    id: 'tier_analyze',
    label: 'analyze',
    subtitle: 'Draw connections among ideas',
    verbs: 'differentiate, organize, compare, contrast, test',
    color: '#a7d17b',
    hex: 0x8fc061,
    darkText: true,
  },
  {
    id: 'tier_evaluate',
    label: 'evaluate',
    subtitle: 'Justify a stand or decision',
    verbs: 'appraise, argue, defend, judge, support, critique',
    color: '#ebd774',
    hex: 0xe0c857,
    darkText: true,
  },
  {
    id: 'tier_create',
    label: 'create',
    subtitle: 'Produce new or original work',
    verbs: 'design, assemble, construct, develop, write, present',
    color: '#de836d',
    hex: 0xd16c55,
    darkText: false,
  },
];

export function buildBloomsTaxonomyScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Crisp bright academic studio atmosphere matching the reference slide
  const bg = '#eaedf0';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.012);

  const hemi = new THREE.HemisphereLight('#ffffff', '#8c96a4', 0.96);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff8eb', 1.75);
  sun.position.set(7, 13, 12);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  root.add(sun);

  const rim = new THREE.DirectionalLight('#cbd5e1', 0.48);
  rim.position.set(-9, 6, -4);
  root.add(rim);

  // --- CLEAN FLOOR & TURNTABLE PLINTH ---
  const floor = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(52, 40)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe1e5ea, roughness: 0.88 }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  root.add(floor);

  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(-2.35, 0, 0);
  const plinthMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.56, metalness: 0.25 })
  );
  const plinth = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(5.6, 0.28, 5.6)),
    plinthMat
  );
  plinth.position.y = 0.14;
  plinthGroup.add(plinth);
  addContactShadow(ctx, plinthGroup, 7.2, 7.2, 0, 0.005, 0, 0.34);
  ctx.enableShadows(plinthGroup, true, true);
  root.add(plinthGroup);

  // --- 6-LAYER 3D BLOOM'S TAXONOMY PYRAMID + RIGHT-SIDE RIBBON PLAQUES ---
  const BASE_HALF = 2.45;
  const TIER_COUNT = TIERS.length;
  const TOTAL_H = 5.88;
  const TIER_H = TOTAL_H / TIER_COUNT; // 0.98 each
  const BASE_Y = 0.28;
  const PYR_X = -2.35;

  interface TierRig {
    group: THREE.Group;
    plaqueGroup: THREE.Group;
    bodyMat: THREE.MeshStandardMaterial;
    plaqueMat: THREE.MeshStandardMaterial;
    baseY: number;
    index: number;
  }
  const tierRigs: TierRig[] = [];

  TIERS.forEach((tier, i) => {
    const fBot = (TIER_COUNT - i) / TIER_COUNT;
    const fTop = (TIER_COUNT - i - 1) / TIER_COUNT;
    // CylinderGeometry with 4 radial segments rotated PI/4 gives flat front/side faces!
    // For a square of side 2*half, circumradius = half * sqrt(2)
    const rBot = BASE_HALF * fBot * Math.SQRT2;
    const rTop = Math.max(0.01, BASE_HALF * fTop * Math.SQRT2);
    const localH = TIER_H - 0.04;
    const cy = BASE_Y + i * TIER_H + TIER_H / 2;

    const tg = new THREE.Group();
    tg.position.set(PYR_X, cy, 0);

    const bodyMat = ctx.registerMat(
      new THREE.MeshStandardMaterial({
        color: tier.hex,
        roughness: 0.42,
        metalness: 0.08,
        emissive: tier.hex,
        emissiveIntensity: 0.0,
      })
    );

    const frustum = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(rTop, rBot, localH, 4, 1)),
      bodyMat
    );
    frustum.rotation.y = Math.PI / 4;
    tg.add(frustum);

    // Subtle dark base seam trim beneath upper layers for crisp stepped look
    if (i > 0) {
      const seam = new THREE.Mesh(
        ctx.registerGeo(new THREE.CylinderGeometry(rBot * 1.008, rBot * 1.008, 0.04, 4, 1)),
        ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }))
      );
      seam.rotation.y = Math.PI / 4;
      seam.position.y = -localH / 2 - 0.01;
      tg.add(seam);
    }

    // Crisp front face verb label (positioned cleanly flush along the sloped +Z face!)
    const midHalf = BASE_HALF * ((fBot + fTop) * 0.5);
    const slopeAngle = Math.atan2(BASE_HALF / TIER_COUNT, TIER_H);
    const lblTex = makeFrontLabelTexture(localTextures, tier.label, tier.darkText);
    const lblPlane = new THREE.Mesh(
      ctx.registerGeo(new THREE.PlaneGeometry(Math.max(1.35, midHalf * 1.5), 0.56)),
      ctx.registerMat(
        new THREE.MeshBasicMaterial({
          map: lblTex,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    lblPlane.position.set(0, i === TIER_COUNT - 1 ? -0.14 : 0, midHalf + 0.06);
    lblPlane.rotation.x = -slopeAngle;
    lblPlane.renderOrder = 10;
    tg.add(lblPlane);

    ctx.enableShadows(tg, true, true);
    lblPlane.castShadow = false;
    root.add(tg);
    ctx.tagVocab(tg, tier.id);

    // --- Matching Right-Side Explanatory Ribbon Plaque (exact slide aesthetic!) ---
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(2.95, cy, -0.15);

    const pTex = makePlaqueTexture(localTextures, tier.color, tier.label, tier.subtitle, tier.verbs);
    const plaqueMat = ctx.registerMat(
      new THREE.MeshStandardMaterial({
        map: pTex,
        roughness: 0.45,
        emissive: tier.hex,
        emissiveIntensity: 0.0,
      })
    );
    const plaqueBox = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(5.15, TIER_H - 0.1, 0.16)),
      plaqueMat
    );
    plaqueGroup.add(plaqueBox);

    // Connector bridge bar linking pyramid tier edge straight to its matching plaque
    const bridgeLeftX = PYR_X + midHalf;
    const plaqueLeftX = 2.95 - 5.15 / 2;
    const connLen = Math.max(0.25, plaqueLeftX - bridgeLeftX + 0.08);
    const connMat = ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: tier.hex, transparent: true, opacity: 0.85 })
    );
    const conn = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(connLen, 0.08, 0.08)), connMat);
    conn.position.set(-5.15 / 2 - connLen / 2 + 0.04, 0, 0);
    plaqueGroup.add(conn);

    ctx.enableShadows(plaqueGroup, true, true);
    root.add(plaqueGroup);
    ctx.tagVocab(plaqueGroup, tier.id);

    tierRigs.push({ group: tg, plaqueGroup, bodyMat, plaqueMat, baseY: cy, index: i });
  });

  // --- GLOWING "DEPTH OF LEARNING" CLIMB BEACON ORB (left slope) ---
  const beaconMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.18,
    })
  );
  const beacon = new THREE.Mesh(ctx.registerGeo(new THREE.OctahedronGeometry(0.26, 0)), beaconMat);
  beacon.position.set(PYR_X - BASE_HALF - 0.55, BASE_Y + 0.5, 0.45);
  root.add(beacon);

  // Subtle upward arrow pillar along far left showing progression bottom -> top
  const axisLine = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.035, TOTAL_H + 0.3, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 }))
  );
  axisLine.position.set(PYR_X - BASE_HALF - 0.55, BASE_Y + TOTAL_H / 2, 0.45);
  const arrowHead = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(0.14, 0.34, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd16c55, roughness: 0.4 }))
  );
  arrowHead.position.set(PYR_X - BASE_HALF - 0.55, BASE_Y + TOTAL_H + 0.25, 0.45);
  root.add(axisLine, arrowHead);

  // --- TOP TITLE BANNER ---
  const banner = makeTitleBanner(ctx, localTextures);
  banner.position.set(0.25, BASE_Y + TOTAL_H + 1.25, -0.2);
  root.add(banner);
  ctx.tagVocab(banner, 'tier_create');

  const update = (progress: number, elapsed: number) => {
    const activeFloat = smoothRange(progress, 0.0, 1.0) * (TIER_COUNT - 1);
    const explodeGap = smoothRange(progress, 0.72, 1.0) * 0.11;

    tierRigs.forEach((rig) => {
      const dist = Math.abs(rig.index - activeFloat);
      const focus = Math.max(0, 1 - dist * 1.15);
      const reached = progress >= rig.index / (TIER_COUNT - 1) - 0.04 ? 1 : 0;

      // Subtle vertical separation reveals each "layer of depth" clearly
      const yLift = rig.index * explodeGap;
      rig.group.position.y = rig.baseY + yLift;
      rig.group.position.z = focus * 0.42;

      rig.plaqueGroup.position.y = rig.baseY + yLift;
      rig.plaqueGroup.position.x = 2.95 + focus * 0.28;
      rig.plaqueGroup.position.z = -0.15 + focus * 0.32;

      const glow = focus * 0.26 + reached * 0.04;
      rig.bodyMat.emissiveIntensity = glow;
      rig.plaqueMat.emissiveIntensity = focus * 0.18;

      const s = 1 + focus * 0.045;
      rig.group.scale.set(s, 1, s);
    });

    // Climbing beacon rises along the left progression axis matching current learning layer
    const beaconY = BASE_Y + 0.48 + smoothRange(progress, 0, 1) * (TOTAL_H - 0.85);
    beacon.position.y = beaconY + Math.sin(elapsed * 3.5) * 0.07;
    beacon.rotation.y = elapsed * 2.1;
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
