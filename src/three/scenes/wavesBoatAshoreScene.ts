import * as THREE from 'three';
import {
  addContactShadow,
  buildPineTree,
  BuiltScenarioScene,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

function beachHeightAt(x: number): number {
  if (x <= -2.0) return 0;
  const t = THREE.MathUtils.clamp((x + 2.0) / 10.5, 0, 1);
  return t * t * 1.45 + t * 0.45;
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
    g.font = 'bold 40px "Plus Jakarta Sans", system-ui, sans-serif';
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
  sp.scale.set(3.05, 0.84, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function buildWoodenBoat(ctx: SceneBuildContext): THREE.Group {
  const boat = new THREE.Group();

  const woodOuterMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x8b4d2b, roughness: 0.72 })
  );
  const woodInnerMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xb67a4c, roughness: 0.78 })
  );
  const stripeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.48 })
  );
  const trimMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
  );
  const oarMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xd9b382, roughness: 0.65 })
  );
  const ropeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xe5d3b3, roughness: 0.92 })
  );

  // Tapered hull built from curved ExtrudeGeometry rotated flat along +X (bow faces +X)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.45, -0.58);
  hullShape.quadraticCurveTo(0.2, -0.78, 1.65, 0);
  hullShape.quadraticCurveTo(0.2, 0.78, -1.45, 0.58);
  hullShape.closePath();

  const hullGeo = ctx.registerGeo(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    })
  );
  const hull = new THREE.Mesh(hullGeo, woodOuterMat);
  hull.rotation.x = Math.PI / 2;
  hull.position.y = 0.5;
  boat.add(hull);

  // Recessed inner deck floor
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-1.3, -0.46);
  deckShape.quadraticCurveTo(0.18, -0.62, 1.38, 0);
  deckShape.quadraticCurveTo(0.18, 0.62, -1.3, 0.46);
  deckShape.closePath();
  const deck = new THREE.Mesh(
    ctx.registerGeo(new THREE.ExtrudeGeometry(deckShape, { depth: 0.08, bevelEnabled: false })),
    woodInnerMat
  );
  deck.rotation.x = Math.PI / 2;
  deck.position.y = 0.58;
  boat.add(deck);

  // Side white & crimson gunwale stripes
  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.6, 0.09, 0.08)), trimMat);
    rail.position.set(-0.08, 0.56, side * 0.62);
    rail.rotation.y = side * -0.06;
    boat.add(rail);

    const accent = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.2, 0.08, 0.06)), stripeMat);
    accent.position.set(-0.05, 0.36, side * 0.64);
    accent.rotation.y = side * -0.05;
    boat.add(accent);
  });

  // Two cross bench seats (thwarts)
  [-0.58, 0.32].forEach((bx) => {
    const bench = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.28, 0.07, 1.12)), woodInnerMat);
    bench.position.set(bx, 0.57, 0);
    boat.add(bench);
  });

  // Raised wooden bow cap & coiled mooring rope
  const bowCap = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.08, 0.58)), trimMat);
  bowCap.position.set(1.12, 0.59, 0);
  const rope = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(0.14, 0.045, 7, 16)), ropeMat);
  rope.rotation.x = Math.PI / 2;
  rope.position.set(1.12, 0.66, 0);
  boat.add(bowCap, rope);

  // Two wooden oars resting diagonally inside/across sides
  [-0.38, 0.38].forEach((oz) => {
    const shaft = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.75, 6)), oarMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.rotation.y = oz > 0 ? -0.14 : 0.14;
    shaft.position.set(-0.22, 0.63, oz);
    const blade = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.42, 0.03, 0.14)), oarMat);
    blade.position.set(-1.05, 0.63, oz + (oz > 0 ? -0.12 : 0.12));
    blade.rotation.y = oz > 0 ? -0.14 : 0.14;
    boat.add(shaft, blade);
  });

  addContactShadow(ctx, boat, 3.2, 1.5, 0, 0.02, 0, 0.34);
  ctx.enableShadows(boat, true, true);
  return boat;
}

export function buildWavesBoatAshoreScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Bright coastal daylight atmosphere with warm sunlight & cool horizon sky
  const skyColor = '#b9def6';
  ctx.scene.background = new THREE.Color(skyColor);
  ctx.scene.fog = new THREE.FogExp2(skyColor, 0.015);

  const hemi = new THREE.HemisphereLight('#e0f2fe', '#c2a679', 0.92);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff5db', 2.05);
  sun.position.set(11, 16, 10);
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

  const rim = new THREE.DirectionalLight('#bae6fd', 0.45);
  rim.position.set(-12, 6, -10);
  root.add(rim);

  // --- EXTENDED OCEAN SURFACE (left side extending to horizon) ---
  const oceanGeo = ctx.registerGeo(new THREE.PlaneGeometry(54, 60, 28, 12));
  const oceanMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e7490,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    })
  );
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(-22, 0.02, 0);
  ocean.receiveShadow = true;
  root.add(ocean);
  ctx.tagVocab(ocean, 'ocean');

  // --- ROLLING 3D WAVES & WHITE FOAM CRESTS ---
  const wavesGroup = new THREE.Group();
  root.add(wavesGroup);
  const waveBodyMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0891b2,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
      clearcoat: 0.85,
    })
  );
  const foamMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
  );

  interface WaveRig {
    group: THREE.Group;
    baseX: number;
    phase: number;
  }
  const waveRigs: WaveRig[] = [];
  [-7.8, -5.2, -2.6, -0.5].forEach((bx, idx) => {
    const wg = new THREE.Group();
    const crest = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.42, 0.62, 13.5, 12, 1)),
      waveBodyMat
    );
    crest.rotation.x = Math.PI / 2;
    crest.scale.set(1.25, 1, 0.72);
    crest.position.y = 0.24;

    // White breaking foam curl along leading edge of wave
    const foam = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.16, 0.22, 13.4, 8)),
      foamMat
    );
    foam.rotation.x = Math.PI / 2;
    foam.position.set(0.32, 0.44, 0);

    wg.add(crest, foam);
    wg.position.set(bx, 0, 0);
    wavesGroup.add(wg);
    waveRigs.push({ group: wg, baseX: bx, phase: idx * 1.15 });
  });
  ctx.tagVocab(wavesGroup, 'waves');

  // Animated surf wash strip sliding onto the wet sand margin
  const surfMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.78 })
  );
  const surfEdge = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(1.15, 18)), surfMat);
  surfEdge.rotation.x = -Math.PI / 2;
  surfEdge.position.set(-0.6, 0.16, 0);
  root.add(surfEdge);
  ctx.tagVocab(surfEdge, 'foam_line');

  // --- SLOPED SANDY SHORE & COASTAL LAND ---
  const shoreGroup = new THREE.Group();
  root.add(shoreGroup);

  const sandW = 24;
  const sandD = 38;
  const sandGeo = ctx.registerGeo(new THREE.PlaneGeometry(sandW, sandD, 32, 12));
  const sp = sandGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const worldX = sp.getX(i) + 9.2;
    const worldZ = sp.getY(i);
    const waveLineCurve = Math.sin(worldZ * 0.16) * 0.55;
    const h = beachHeightAt(worldX + waveLineCurve);
    sp.setZ(i, h);
  }
  sandGeo.computeVertexNormals();
  const sandMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6c78c,
      roughness: 0.94,
    })
  );
  const sandMesh = new THREE.Mesh(sandGeo, sandMat);
  sandMesh.rotation.x = -Math.PI / 2;
  sandMesh.position.set(9.2, -0.02, 0);
  sandMesh.receiveShadow = true;
  shoreGroup.add(sandMesh);

  // Darker wet sand band along the waterline
  const wetSandMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xb9945c,
      roughness: 0.45,
      transparent: true,
      opacity: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const wetStrip = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(2.6, 30)), wetSandMat);
  wetStrip.rotation.x = -Math.PI / 2;
  wetStrip.position.set(0.2, 0.21, 0);
  shoreGroup.add(wetStrip);
  ctx.tagVocab(shoreGroup, 'sandy_shore');

  // --- BEACH PROPS: Striped Umbrella, Towel, Rocks, Coastal Pines ---
  const umbGroup = new THREE.Group();
  const umbX = 5.6;
  const umbZ = -3.4;
  umbGroup.position.set(umbX, beachHeightAt(umbX), umbZ);
  const umbPole = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.045, 0.055, 2.2, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }))
  );
  umbPole.position.y = 1.05;
  umbPole.rotation.z = -0.14;
  const canopy = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(1.45, 0.65, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.72 }))
  );
  canopy.position.set(0.16, 2.15, 0);
  canopy.rotation.z = -0.14;
  const towel = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.5, 0.04, 0.95)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.92 }))
  );
  towel.position.set(-0.6, 0.06, 0.8);
  towel.rotation.z = 0.14;
  umbGroup.add(umbPole, canopy, towel);
  addContactShadow(ctx, umbGroup, 2.2, 2.2, 0.1, 0.04, 0, 0.3);
  ctx.enableShadows(umbGroup, true, true);
  root.add(umbGroup);
  ctx.tagVocab(umbGroup, 'beach_umbrella');

  // Natural coastal boulders & driftwood along the upper beach
  const rockMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 }));
  [
    [6.4, 3.6, 0.9],
    [7.2, 4.4, 0.65],
    [7.8, -5.8, 1.05],
  ].forEach(([rx, rz, rs]) => {
    const r = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(0.65 * rs, 0)), rockMat);
    r.position.set(rx, beachHeightAt(rx) + 0.15 * rs, rz);
    r.rotation.set(rx, rz, 0.3);
    r.castShadow = true;
    r.receiveShadow = true;
    root.add(r);
  });

  // Driftwood log resting on upper sand
  const woodLog = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c6a55, roughness: 0.95 }))
  );
  woodLog.position.set(4.8, beachHeightAt(4.8) + 0.08, 3.2);
  woodLog.rotation.set(0.12, 0.55, Math.PI / 2 - 0.12);
  woodLog.castShadow = true;
  root.add(woodLog);
  ctx.tagVocab(woodLog, 'driftwood');

  // Coastal pine trees framing the distant shoreline
  [
    [9.4, -7.2, 1.15],
    [10.8, -4.6, 0.95],
    [10.2, 5.8, 1.1],
  ].forEach(([tx, tz, ts]) => {
    const p = buildPineTree(ctx, ts, 0x2f6845);
    p.position.set(tx, beachHeightAt(tx) - 0.08, tz);
    root.add(p);
  });

  // --- HERO WOODEN BOAT ---
  const boat = buildWoodenBoat(ctx);
  root.add(boat);
  ctx.tagVocab(boat, 'wooden_boat');

  // --- CORAL MOTION ARROW SHOWING "ASHORE" (water -> land) ---
  const arrowGroup = new THREE.Group();
  root.add(arrowGroup);
  const arrowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, 0.55, 2.2),
    new THREE.Vector3(-1.4, 0.65, 2.2),
    new THREE.Vector3(1.6, beachHeightAt(1.6) + 0.42, 2.2),
  ]);
  const arrowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );
  const arrowTube = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(arrowCurve, 24, 0.09, 8, false)),
    arrowMat
  );
  const arrowHead = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(0.28, 0.62, 10)),
    arrowMat
  );
  arrowHead.rotation.z = -Math.PI / 2 + 0.14;
  arrowHead.position.set(1.88, beachHeightAt(1.88) + 0.44, 2.2);
  arrowGroup.add(arrowTube, arrowHead);
  ctx.tagVocab(arrowGroup, 'ashore_arrow');

  // --- FLOATING BADGES ---
  const lblAshore = makeBadge(ctx, localTextures, 'ASHORE →', 'từ dưới nước lên bờ', '#f43f5e');
  lblAshore.position.set(-0.2, 2.65, 2.2);
  root.add(lblAshore);
  ctx.tagVocab(lblAshore, 'ashore_arrow');

  const lblShore = makeBadge(ctx, localTextures, 'SHORE', 'bãi cát sát mép nước', '#0ea5e9');
  lblShore.position.set(3.2, beachHeightAt(3.2) + 2.35, -2.6);
  root.add(lblShore);
  ctx.tagVocab(lblShore, 'sandy_shore');

  const update = (progress: number, elapsed: number) => {
    const pushPhase = smoothRange(progress, 0.12, 0.85);
    const landed = smoothRange(progress, 0.72, 0.96);

    // Move boat from offshore (-5.4) across breaking foam onto sandy shore (+2.35)
    const boatX = THREE.MathUtils.lerp(-5.4, 2.35, pushPhase);
    const groundY = beachHeightAt(boatX);
    const bob = Math.sin(elapsed * 2.8) * 0.12 * (1 - landed);
    const surgeLift = Math.sin(progress * Math.PI) * 0.28 * (1 - landed);
    boat.position.set(boatX, Math.max(0.06, groundY) + bob + surgeLift, 0);

    // Boat rocks forward/backward in waves, then rests tilted naturally on sloped sand
    const pitchWave = Math.cos(elapsed * 2.8) * 0.08 * (1 - landed);
    const slopeTilt = landed * 0.14 + Math.sin(progress * Math.PI) * 0.12 * (1 - landed);
    const rollTilt = Math.sin(elapsed * 2.2) * 0.07 * (1 - landed) + landed * 0.18;
    boat.rotation.set(rollTilt, -0.1 * landed, pitchWave + slopeTilt);

    // Rolling wave ridges march toward shore and gently reset
    waveRigs.forEach((w, idx) => {
      const march = ((elapsed * 1.15 + w.phase) % 4.5) - 1.2;
      const wx = w.baseX + march * 0.85;
      const waveFade = smoothRange(wx, -10, -7) * (1 - smoothRange(wx, -0.4, 1.4));
      w.group.position.set(wx, -0.05 + Math.sin(elapsed * 2.6 + idx) * 0.08, 0);
      w.group.scale.y = 0.55 + waveFade * 0.85;
    });

    // Surf foam line washes up and recedes along wet sand
    const wash = Math.sin(elapsed * 1.9 + progress * 3.0) * 0.65;
    surfEdge.position.x = -0.35 + wash + Math.sin(progress * Math.PI) * 0.7;
    surfEdge.position.y = beachHeightAt(surfEdge.position.x) + 0.06;
    surfMat.opacity = 0.55 + Math.sin(elapsed * 1.9) * 0.2;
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
