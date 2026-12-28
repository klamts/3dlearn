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
    g.fillStyle = 'rgba(13, 18, 28, 0.90)';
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
  sp.scale.set(3.15, 0.84, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeInsideOutFabricTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const g = canvas.getContext('2d');
  if (g) {
    // Pale raw cotton reverse side
    g.fillStyle = '#e5e0d5';
    g.fillRect(0, 0, 512, 384);

    // Subtle faded reverse pattern bleed-through
    g.fillStyle = 'rgba(14, 116, 144, 0.14)';
    for (let y = 40; y < 360; y += 64) {
      for (let x = 40; x < 480; x += 64) {
        g.beginPath();
        g.arc(x, y, 16, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Thick exposed raw seam stitching border (classic inside-out cue!)
    g.strokeStyle = '#9ca3af';
    g.lineWidth = 10;
    g.setLineDash([16, 10]);
    g.strokeRect(22, 22, 468, 340);
    g.setLineDash([]);

    g.strokeStyle = '#ef4444';
    g.lineWidth = 4;
    g.setLineDash([10, 12]);
    g.strokeRect(36, 36, 440, 312);
    g.setLineDash([]);

    // Exposed care/wash label tag sewn onto the seam
    g.fillStyle = '#f8fafc';
    g.fillRect(46, 250, 116, 68);
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 2;
    g.strokeRect(46, 250, 116, 68);
    g.fillStyle = '#475569';
    g.font = 'bold 16px system-ui, sans-serif';
    g.fillText('CARE TAG', 60, 278);
    g.font = '13px system-ui, sans-serif';
    g.fillText('WASH 30°C', 60, 300);

    // Clear label cue on the fabric
    g.fillStyle = '#b45309';
    g.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('INSIDE OUT', 268, 178);
    g.fillStyle = '#64748b';
    g.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('đường may & mác lộ ra ngoài', 268, 214);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function makeRightSideOutFabricTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const g = canvas.getContext('2d');
  if (g) {
    // Rich smooth sky-teal printed cotton exterior
    g.fillStyle = '#0ea5e9';
    g.fillRect(0, 0, 512, 384);

    // Soft wave/botanical stripes pattern
    g.fillStyle = '#38bdf8';
    for (let i = -2; i < 10; i++) {
      g.beginPath();
      g.arc(i * 72, 100, 38, 0, Math.PI * 2);
      g.arc(i * 72 + 36, 260, 38, 0, Math.PI * 2);
      g.fill();
    }

    // Crisp cream decorative dots
    g.fillStyle = 'rgba(248, 250, 252, 0.85)';
    for (let y = 52; y < 340; y += 72) {
      for (let x = 52; x < 480; x += 72) {
        g.beginPath();
        g.arc(x, y, 10, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Neat finished cream piped border
    g.strokeStyle = '#f8fafc';
    g.lineWidth = 10;
    g.strokeRect(18, 18, 476, 348);

    // Clean central band highlighting right side out
    g.fillStyle = 'rgba(15, 23, 42, 0.56)';
    g.fillRect(104, 146, 304, 92);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('RIGHT SIDE OUT', 256, 184);
    g.fillStyle = '#a7f3d0';
    g.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('mặt phải hoa văn mịn đẹp', 256, 218);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

export function buildPillowcaseRightSideOutScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Warm sunlit morning bedroom palette
  const bg = '#e8dfd1';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.02);

  const hemi = new THREE.HemisphereLight('#fffaf0', '#8d745a', 0.92);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d6', 1.85);
  sun.position.set(-7, 12, 9);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -8;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  root.add(sun);

  const fill = new THREE.DirectionalLight('#dbeafe', 0.52);
  fill.position.set(8, 6, 8);
  root.add(fill);

  // --- BEDROOM FLOOR, RUG & WALLS ---
  const roomGroup = new THREE.Group();
  root.add(roomGroup);

  const floorMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x9c744f, roughness: 0.78 }));
  const floor = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(12, 0.2, 10)), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const rug = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(6.6, 0.05, 5.2)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.96 }))
  );
  rug.position.set(0, 0.025, 0.8);
  rug.receiveShadow = true;
  roomGroup.add(rug);

  const wallMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.92 }));
  const backWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(12, 5.6, 0.24)), wallMat);
  backWall.position.set(0, 2.8, -4.2);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.24, 5.6, 10)), wallMat);
  leftWall.position.set(-5.8, 2.8, 0.6);
  leftWall.receiveShadow = true;
  roomGroup.add(backWall, leftWall);

  // Morning sunlight window on left wall
  const winFrameMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.5 }));
  const winGlass = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(2.6, 2.1)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xbae6fd }))
  );
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(-5.65, 2.8, -0.6);
  const winSill = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.32, 0.14, 2.9)), winFrameMat);
  winSill.position.set(-5.58, 1.72, -0.6);
  roomGroup.add(winGlass, winSill);

  // Simple framed art on back wall
  const artFrame = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.9, 1.15, 0.08)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.65 }))
  );
  artFrame.position.set(0, 3.35, -4.05);
  const artCanvas = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(1.7, 0.95)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }))
  );
  artCanvas.position.set(0, 3.35, -4.0);
  roomGroup.add(artFrame, artCanvas);

  // --- NIGHTSTAND + LAMP ---
  const standGroup = new THREE.Group();
  standGroup.position.set(-3.15, 0, -2.55);
  const woodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c5334, roughness: 0.68 }));
  const standBody = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.15, 1.05, 0.95)), woodMat);
  standBody.position.y = 0.525;
  const lampBase = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.34, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }))
  );
  lampBase.position.y = 1.22;
  const lampShade = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.38, 14)),
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.35,
        roughness: 0.85,
      })
    )
  );
  lampShade.position.y = 1.56;
  standGroup.add(standBody, lampBase, lampShade);
  addContactShadow(ctx, standGroup, 1.4, 1.2, 0, 0.03, 0, 0.32);
  ctx.enableShadows(standGroup, true, true);
  root.add(standGroup);
  ctx.tagVocab(standGroup, 'nightstand');

  // --- COMPOSITE BED ("make my bed") ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(0, 0, -1.1);
  root.add(bedGroup);

  const frame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.3, 0.52, 4.9)), woodMat);
  frame.position.set(0, 0.42, 0);
  const headboard = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.5, 1.85, 0.24)), woodMat);
  headboard.position.set(0, 1.15, -2.42);
  bedGroup.add(frame, headboard);

  // Corner bed legs
  const legGeo = ctx.registerGeo(new THREE.BoxGeometry(0.22, 0.4, 0.22));
  [
    [-1.95, -2.2],
    [1.95, -2.2],
    [-1.95, 2.2],
    [1.95, 2.2],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.2, lz);
    bedGroup.add(leg);
  });

  // White crisp mattress
  const mattressMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 }));
  const mattress = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.0, 0.46, 4.65)), mattressMat);
  mattress.position.set(0, 0.88, 0.02);
  bedGroup.add(mattress);

  // Neatly folded sage-green duvet covering lower bed
  const duvetMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c8f78, roughness: 0.9 }));
  const duvet = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.12, 0.26, 2.85)), duvetMat);
  duvet.position.set(0, 1.16, 0.95);
  const duvetFold = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.14, 0.2, 0.65)), mattressMat);
  duvetFold.position.set(0, 1.24, -0.35);
  bedGroup.add(duvet, duvetFold);
  ctx.tagVocab(duvet, 'duvet');

  // Already-finished matching teal pillow on the left side for contrast!
  const tealTex = makeRightSideOutFabricTexture(localTextures);
  const donePillow = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.55, 0.34, 1.05)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, map: tealTex, roughness: 0.78 }))
  );
  donePillow.position.set(-1.05, 1.28, -1.62);
  donePillow.rotation.x = 0.22;
  bedGroup.add(donePillow);

  addContactShadow(ctx, bedGroup, 4.8, 5.4, 0, 0.03, 0, 0.36);
  ctx.enableShadows(bedGroup, true, true);
  ctx.tagVocab(bedGroup, 'bed');

  // --- HERO WHITE INNER PILLOW (right side of bed, beside the finished pillow!) ---
  const pillowGroup = new THREE.Group();
  pillowGroup.position.set(1.02, 1.28, -2.72);
  pillowGroup.rotation.x = 0.22;
  const pillowBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.62, 0.36, 1.08)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }))
  );
  // Subtle rounded side puff bolsters so it looks plump & soft
  const puffGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.18, 0.18, 1.06, 12));
  [-0.78, 0.78].forEach((px) => {
    const p = new THREE.Mesh(puffGeo, ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 })));
    p.rotation.x = Math.PI / 2;
    p.position.set(px, 0, 0);
    pillowGroup.add(p);
  });
  pillowGroup.add(pillowBody);
  ctx.enableShadows(pillowGroup, true, true);
  root.add(pillowGroup);
  ctx.tagVocab(pillowGroup, 'pillow');

  // --- HERO ANIMATED PILLOWCASE (flips from INSIDE OUT -> RIGHT SIDE OUT, then slides onto pillow!) ---
  const casePivot = new THREE.Group();
  root.add(casePivot);

  const insideTex = makeInsideOutFabricTexture(localTextures);
  const insideMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: insideTex, roughness: 0.92, side: THREE.FrontSide })
  );
  const rightSideMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: tealTex, roughness: 0.76, side: THREE.FrontSide })
  );
  const sideSeamMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 })
  );
  const sideTealMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.78 })
  );

  // Inner box showing exposed inside-out reverse side (seams + care tag)
  const insideShell = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.74, 0.42, 1.18)),
    [sideSeamMat, sideSeamMat, insideMat, insideMat, sideSeamMat, sideSeamMat]
  );
  // Outer box representing finished smooth patterned right-side-out exterior
  const outsideShell = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.76, 0.44, 1.2)),
    [sideTealMat, sideTealMat, rightSideMat, rightSideMat, sideTealMat, sideTealMat]
  );

  // Exposed white fabric care tag tab poking out on inside-out state
  const careTag = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.18, 0.03, 0.28)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.85 }))
  );
  careTag.position.set(-0.92, 0.0, 0.28);
  insideShell.add(careTag);

  casePivot.add(insideShell, outsideShell);
  ctx.enableShadows(casePivot, true, true);
  ctx.tagVocab(casePivot, 'pillowcase');
  ctx.tagVocab(careTag, 'seams_tag');

  // --- CURVED GOLDEN FLIP ARROWS ("turn ... right side out") ---
  const flipArrowsGroup = new THREE.Group();
  flipArrowsGroup.position.set(0.95, 2.58, -1.65);
  root.add(flipArrowsGroup);

  const arrowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    })
  );
  const arc1 = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(1.18, 0.055, 8, 28, Math.PI * 0.72)), arrowMat);
  arc1.rotation.z = 0.4;
  const tip1 = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.15, 0.34, 8)), arrowMat);
  tip1.position.set(Math.cos(0.4 + Math.PI * 0.72) * 1.18, Math.sin(0.4 + Math.PI * 0.72) * 1.18, 0);
  tip1.rotation.z = 0.4 + Math.PI * 0.72;
  flipArrowsGroup.add(arc1, tip1);

  const arc2 = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(1.18, 0.055, 8, 28, Math.PI * 0.72)), arrowMat);
  arc2.rotation.z = Math.PI + 0.4;
  const tip2 = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.15, 0.34, 8)), arrowMat);
  tip2.position.set(Math.cos(Math.PI + 0.4 + Math.PI * 0.72) * 1.18, Math.sin(Math.PI + 0.4 + Math.PI * 0.72) * 1.18, 0);
  tip2.rotation.z = Math.PI + 0.4 + Math.PI * 0.72;
  flipArrowsGroup.add(arc2, tip2);
  ctx.tagVocab(flipArrowsGroup, 'turn_arrows');

  // --- FLOATING BADGES: INSIDE OUT -> RIGHT SIDE OUT ---
  const badgeInside = makeBadge(ctx, localTextures, 'INSIDE OUT', 'mặt trái lộ đường may', '#f59e0b');
  badgeInside.position.set(0.95, 3.62, -1.65);
  root.add(badgeInside);
  ctx.tagVocab(badgeInside, 'seams_tag');

  const badgeRight = makeBadge(ctx, localTextures, 'RIGHT SIDE OUT', 'đã lộn mặt phải ra ngoài', '#10b981');
  badgeRight.position.set(0.95, 3.62, -1.65);
  root.add(badgeRight);
  ctx.tagVocab(badgeRight, 'pillowcase');

  const update = (progress: number, elapsed: number) => {
    // 0..0.28 inside out hovering | 0.28..0.62 flip 180 deg | 0.62..1.0 slide onto pillow
    const flip = smoothRange(progress, 0.26, 0.62);
    const slide = smoothRange(progress, 0.62, 0.96);

    // Position moves from elevated front-hover (1.02, 2.58, -2.72) -> snugly onto pillow (1.02, 1.28, -2.72)
    const hoverBob = Math.sin(elapsed * 2.4) * 0.06 * (1 - slide);
    const px = 1.02;
    const py = THREE.MathUtils.lerp(2.58, 1.28, slide) + hoverBob;
    const pz = -2.72;
    casePivot.position.set(px, py, pz);

    // Dramatic smooth flip along X axis so learners see the case turn inside out -> right side out!
    const flipRotX = flip * Math.PI * 2;
    const restTiltX = THREE.MathUtils.lerp(0.62, 0.22, slide);
    casePivot.rotation.set(restTiltX + flipRotX, 0, Math.sin(elapsed * 1.6) * 0.04 * (1 - slide));

    // Halfway through the flip, switch from exposed inside-out shell to smooth patterned exterior!
    const isRightSideOut = flip >= 0.5;
    insideShell.visible = !isRightSideOut;
    outsideShell.visible = isRightSideOut;

    // Slight scale tuck/expand during the flip motion
    const flipPulse = 1 + Math.sin(flip * Math.PI) * 0.1;
    casePivot.scale.set(flipPulse, 1, flipPulse);

    // Spin curved golden turn arrows visibly while flipping
    flipArrowsGroup.visible = slide < 0.88;
    flipArrowsGroup.position.set(px, py, pz);
    flipArrowsGroup.rotation.z = -elapsed * 1.35;
    const arrowScale = 0.9 + Math.sin(elapsed * 4) * 0.05;
    flipArrowsGroup.scale.setScalar(arrowScale * (1 - slide * 0.5));

    // Swap floating badges clearly at midpoint of the turn
    badgeInside.visible = !isRightSideOut;
    badgeRight.visible = isRightSideOut;
    badgeInside.position.set(px, py + 1.15, pz);
    badgeRight.position.set(px, py + 1.15, pz);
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
