import * as THREE from 'three';
import {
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
  sp.scale.set(3.45, 0.9, 1);
  sp.renderOrder = 20;
  ctx.interactiveMeshes.push(sp);
  return sp;
}

function makeAltimeterBoardTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(15, 23, 42, 0.88)';
    g.fillRect(0, 0, 256, 512);
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 8;
    g.strokeRect(6, 6, 244, 500);

    g.fillStyle = '#38bdf8';
    g.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('ALTITUDE', 128, 46);

    const marks = [
      { y: 110, label: '19,000 FT', color: '#94a3b8' },
      { y: 185, label: '18,000 FT', color: '#10b981' },
      { y: 260, label: '17,000 FT', color: '#fbbf24' },
      { y: 335, label: '16,000 FT', color: '#f97316' },
      { y: 410, label: '15,000 FT', color: '#ef4444' },
    ];
    marks.forEach((m) => {
      g.strokeStyle = m.color;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(22, m.y);
      g.lineTo(68, m.y);
      g.stroke();

      g.fillStyle = m.color;
      g.font = 'bold 26px "Plus Jakarta Sans", system-ui, sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(m.label, 80, m.y);
    });

    g.fillStyle = '#cbd5e1';
    g.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('TARGET: 18k FT', 128, 470);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

function buildCloudPuff(
  ctx: SceneBuildContext,
  colorHex: number,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const mat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.96 }));
  const geo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const offsets: [number, number, number, number][] = [
    [0, 0, 0, 1.05],
    [-0.95, -0.15, 0.25, 0.78],
    [0.95, -0.12, -0.15, 0.82],
    [0.15, 0.48, -0.2, 0.72],
    [-0.35, 0.35, 0.35, 0.65],
  ];
  offsets.forEach(([ox, oy, oz, r], i) => {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(r * scale * 1.15, r * scale * 0.65, r * scale);
    m.position.set(ox * scale, oy * scale, oz * scale);
    m.rotation.set(i * 0.4, i * 0.9, 0);
    g.add(m);
  });
  return g;
}

export function buildPilotSpeedAltitudeScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // High-altitude stormy dusk atmosphere for crisp speed/altitude contrast
  const skyColor = '#1e2f47';
  ctx.scene.background = new THREE.Color(skyColor);
  ctx.scene.fog = new THREE.FogExp2(skyColor, 0.017);

  const hemi = new THREE.HemisphereLight('#93c5fd', '#1e293b', 0.85);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fde68a', 1.8);
  keyLight.position.set(12, 16, 10);
  if (!ctx.isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  const coolFill = new THREE.DirectionalLight('#60a5fa', 0.65);
  coolFill.position.set(-10, -4, 8);
  root.add(coolFill);

  // --- DISTANT MOUNTAIN RANGE & CLOUD SEA BELOW (high altitude read) ---
  const mountainGroup = new THREE.Group();
  root.add(mountainGroup);
  const peakMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x26354a, roughness: 0.94 }));
  const snowCapMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.82 }));
  [
    [-11, -3.5, -13, 6.2, 6.5],
    [-3.5, -3.8, -15, 7.6, 7.2],
    [5.2, -3.4, -14, 7.0, 6.8],
    [13, -3.9, -12, 6.5, 6.2],
    [-8, -4.4, 7, 5.5, 4.8],
    [9, -4.6, 8, 5.8, 4.4],
  ].forEach(([mx, my, mz, r, h]) => {
    const peak = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(r, h, 7)), peakMat);
    peak.position.set(mx, my + h * 0.4, mz);
    const cap = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(r * 0.34, h * 0.34, 7)), snowCapMat);
    cap.position.set(mx, my + h * 0.74, mz);
    mountainGroup.add(peak, cap);
  });

  // Lower rolling cloud deck
  const cloudDeck = new THREE.Group();
  root.add(cloudDeck);
  const deckClouds: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const cx = -13 + (i % 5) * 6.5 + (i >= 5 ? 2.5 : 0);
    const cz = i < 5 ? -4.5 : 4.2;
    const puff = buildCloudPuff(ctx, i % 2 === 0 ? 0x64748b : 0x475569, 1.45 + (i % 3) * 0.35);
    puff.position.set(cx, -1.2 + (i % 3) * 0.45, cz);
    cloudDeck.add(puff);
    deckClouds.push(puff);
  }
  ctx.tagVocab(cloudDeck, 'cloud_deck');

  // --- STORM / TURBULENCE CLOUDS AHEAD ---
  const stormGroup = new THREE.Group();
  root.add(stormGroup);
  const stormCell1 = buildCloudPuff(ctx, 0x1e293b, 1.75);
  stormCell1.position.set(6.2, 5.2, -2.8);
  const stormCell2 = buildCloudPuff(ctx, 0x334155, 1.55);
  stormCell2.position.set(-4.2, 6.4, -3.6);
  stormGroup.add(stormCell1, stormCell2);
  ctx.tagVocab(stormGroup, 'storm_gusts');

  // --- TARGET FLIGHT CORRIDOR (emerald reference line + rings at y = 4.6) ---
  const corridorGroup = new THREE.Group();
  root.add(corridorGroup);
  const targetY = 4.6;
  const corridorMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.72 })
  );
  // Dashed emerald altitude line spanning flight path
  for (let x = -7.5; x <= 7.5; x += 1.4) {
    const dash = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.8, 0.06, 0.06)), corridorMat);
    dash.position.set(x, targetY, 0);
    corridorGroup.add(dash);
  }
  // Subtle target rings marking safe flight path
  [-5.2, 0.0, 5.2].forEach((rx) => {
    const ring = new THREE.Mesh(
      ctx.registerGeo(new THREE.TorusGeometry(1.15, 0.045, 8, 28)),
      ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.35 }))
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.set(rx, targetY, 0);
    corridorGroup.add(ring);
  });
  ctx.tagVocab(corridorGroup, 'target_corridor');

  // --- VERTICAL ALTIMETER REFERENCE BOARD (left side) ---
  const altGroup = new THREE.Group();
  altGroup.position.set(-6.4, 3.8, -1.6);
  const altTex = makeAltimeterBoardTexture(localTextures);
  const altBoard = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(2.3, 4.6, 0.14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: altTex, roughness: 0.38 }))
  );
  altGroup.add(altBoard);

  // Dynamic altitude pointer bar moving up/down along the board
  const altPointerMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  const altPointer = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(2.58, 0.14, 0.22)),
    altPointerMat
  );
  altPointer.position.set(0, 0.8, 0.06);
  altGroup.add(altPointer);
  root.add(altGroup);
  ctx.tagVocab(altGroup, 'altitude_meter');

  // --- FLOATING BADGES: AIRSPEED & ALTITUDE ---
  const speedBadge = makeBadge(ctx, localTextures, 'SPEED · 220 KT', 'duy trì tốc độ bay', '#38bdf8');
  speedBadge.position.set(4.8, 6.45, 0.8);
  root.add(speedBadge);
  ctx.tagVocab(speedBadge, 'airspeed_gauge');

  // --- COMPOSITE TWIN-PROP AIRCRAFT + VISIBLE PILOT ---
  const planeRoot = new THREE.Group();
  planeRoot.position.set(0, targetY, 0);
  root.add(planeRoot);

  const fuselageMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.25,
      roughness: 0.26,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
    })
  );
  const stripeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.38, metalness: 0.2 })
  );
  const darkTrimMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 })
  );
  const canopyMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0,
    })
  );

  // Main cylindrical fuselage aligned along +X (nose facing +X)
  const body = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.46, 0.36, 3.6, 16)), fuselageMat);
  body.rotation.z = Math.PI / 2;
  const nose = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.46, 16, 12)), fuselageMat);
  nose.scale.set(1.55, 0.92, 0.92);
  nose.position.set(1.85, -0.02, 0);
  const tailCone = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.36, 1.45, 14)), fuselageMat);
  tailCone.rotation.z = Math.PI / 2;
  tailCone.position.set(-2.5, 0.04, 0);
  const stripe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.5, 0.12, 0.94)), stripeMat);
  stripe.position.set(0.0, -0.05, 0);
  planeRoot.add(body, nose, tailCone, stripe);

  // Cockpit canopy glass dome with visible pilot inside
  const canopy = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    canopyMat
  );
  canopy.scale.set(1.55, 0.92, 0.88);
  canopy.position.set(1.02, 0.32, 0);
  canopy.renderOrder = 10;
  planeRoot.add(canopy);

  const pilotGroup = new THREE.Group();
  pilotGroup.position.set(0.98, 0.25, 0);
  const pilotBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.28, 0.24, 0.28)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }))
  );
  const pilotHead = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.14, 10, 10)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe5b892, roughness: 0.65 }))
  );
  pilotHead.position.y = 0.22;
  const headset = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.15, 0.025, 6, 12, Math.PI)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }))
  );
  headset.position.y = 0.22;
  pilotGroup.add(pilotBody, pilotHead, headset);
  planeRoot.add(pilotGroup);
  ctx.tagVocab(pilotGroup, 'pilot');

  // Swept main wings with nav lights & winglets
  const wing = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.15, 0.1, 6.2)), fuselageMat);
  wing.position.set(0.1, 0.05, 0);
  const leftWinglet = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.55, 0.55, 0.08)), stripeMat);
  leftWinglet.position.set(0.05, 0.32, -3.1);
  const rightWinglet = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.55, 0.55, 0.08)), stripeMat);
  rightWinglet.position.set(0.05, 0.32, 3.1);
  // Navigation lights (Red = port/-Z, Green = starboard/+Z)
  const portLight = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.09, 8, 8)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
  );
  portLight.position.set(0.45, 0.08, -3.12);
  const starLight = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.09, 8, 8)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }))
  );
  starLight.position.set(0.45, 0.08, 3.12);
  planeRoot.add(wing, leftWinglet, rightWinglet, portLight, starLight);

  // Horizontal & vertical tail stabilizers
  const tailFin = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.95, 1.35, 0.1)), stripeMat);
  tailFin.position.set(-2.3, 0.72, 0);
  tailFin.rotation.z = 0.25;
  const hStab = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.68, 0.08, 2.35)), fuselageMat);
  hStab.position.set(-2.35, 0.25, 0);
  planeRoot.add(tailFin, hStab);

  // Twin wing-mounted turboprop nacelles & spinning propellers
  const propellers: THREE.Group[] = [];
  [-1.38, 1.38].forEach((ez) => {
    const nacelle = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.22, 0.19, 1.25, 12)), darkTrimMat);
    nacelle.rotation.z = Math.PI / 2;
    nacelle.position.set(0.48, -0.14, ez);
    planeRoot.add(nacelle);

    const prop = new THREE.Group();
    prop.position.set(1.16, -0.14, ez);
    const hub = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.11, 0.24, 10)), stripeMat);
    hub.rotation.z = -Math.PI / 2;
    const bladeGeo = ctx.registerGeo(new THREE.BoxGeometry(0.03, 1.22, 0.12));
    const b1 = new THREE.Mesh(bladeGeo, darkTrimMat);
    const b2 = new THREE.Mesh(bladeGeo, darkTrimMat);
    b2.rotation.x = Math.PI / 2;
    prop.add(hub, b1, b2);
    planeRoot.add(prop);
    propellers.push(prop);
  });

  ctx.enableShadows(planeRoot, true, true);
  ctx.tagVocab(planeRoot, 'aircraft');
  // Re-tag pilot so clicking pilot inside canopy specifically selects 'pilot'
  ctx.tagVocab(pilotGroup, 'pilot');

  // --- TURBULENCE WIND STREAKS / AIRFLOW ---
  const windGroup = new THREE.Group();
  root.add(windGroup);
  const windMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
  );
  const gusts: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const streak = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.75, 0.06, 0.06)), windMat);
    windGroup.add(streak);
    gusts.push(streak);
  }
  ctx.tagVocab(windGroup, 'turbulence_wind');

  const update = (progress: number, elapsed: number) => {
    // 0..0.25 cruise steady, 0.25..0.72 turbulence drop & wobble, 0.72..1 fighting back up
    const stormIn = smoothRange(progress, 0.18, 0.42);
    const recoverOut = smoothRange(progress, 0.68, 0.96);
    const struggle = stormIn * (1 - recoverOut * 0.72);

    // Dip below target altitude (4.6) when struggling with downdraft
    const wobbleY = Math.sin(elapsed * 5.2) * 0.34 * struggle;
    const planeY = targetY - struggle * 1.45 + wobbleY;
    const planeX = THREE.MathUtils.lerp(-2.2, 2.2, progress);
    planeRoot.position.set(planeX, planeY, Math.sin(elapsed * 2.4) * 0.25 * struggle);

    // Pitch & bank angle reflect the pilot fighting turbulence
    const nosePitch =
      -struggle * 0.22 + recoverOut * 0.14 + Math.cos(elapsed * 5.2) * 0.08 * struggle;
    const bankRoll = Math.sin(elapsed * 3.8) * 0.22 * struggle;
    planeRoot.rotation.set(bankRoll, 0, nosePitch);

    // Pilot braces forward slightly while fighting yoke
    pilotGroup.rotation.z = -0.15 * struggle;

    // Twin propellers spin hard (faster surge when recovering speed)
    const propSpeed = 16 + recoverOut * 8 + struggle * 4 * Math.sin(elapsed * 7);
    propellers.forEach((p, idx) => {
      p.rotation.x = elapsed * propSpeed * (idx === 0 ? 1 : -1);
    });

    // Update altimeter pointer on vertical board (maps planeY 2.4..5.4 -> -1.2..+1.35)
    const normAlt = THREE.MathUtils.clamp((planeY - 2.4) / 3.0, 0, 1);
    altPointer.position.y = THREE.MathUtils.lerp(-1.25, 1.35, normAlt);
    if (struggle > 0.55) {
      altPointerMat.color.setHex(0xef4444);
    } else if (struggle > 0.22) {
      altPointerMat.color.setHex(0xfbbf24);
    } else {
      altPointerMat.color.setHex(0x10b981);
    }

    // Drift cloud deck smoothly leftward for speed illusion
    deckClouds.forEach((c, i) => {
      c.position.x -= 0.03 * (1 + recoverOut * 0.4);
      if (c.position.x < -16) c.position.x = 16;
      c.position.y = -1.2 + (i % 3) * 0.45 + Math.sin(elapsed * 0.8 + i) * 0.08;
    });

    // Airflow / turbulence wind streaks shift from cyan to warning amber/red
    windMat.color.setHex(struggle > 0.48 ? 0xf97316 : struggle > 0.2 ? 0xfbbf24 : 0x38bdf8);
    windMat.opacity = 0.35 + struggle * 0.45 + Math.sin(elapsed * 9) * 0.1;
    gusts.forEach((s, i) => {
      const px = 8 - ((elapsed * (7 + struggle * 4) + i * 2.1) % 16);
      const py = planeY + ((i % 4) - 1.5) * 0.95;
      s.position.set(px, py, (i % 2 === 0 ? -1 : 1) * 1.45);
      s.rotation.z = struggle * 0.22; // tilted downdraft when struggling!
      s.scale.x = 0.8 + struggle * 0.7;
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
