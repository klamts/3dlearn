import * as THREE from 'three';
import {
  BuiltScenarioScene,
  buildPineTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _nearSky = new THREE.Color('#9ec5df');
const _openSeaSky = new THREE.Color('#7ca9c9');
const _tempColor = new THREE.Color();

export function buildCoastlineScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  // Bright coastal atmosphere fading softly into misty open ocean horizon
  const fog = new THREE.FogExp2('#9ec5df', 0.026);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#9ec5df');

  const hemi = new THREE.HemisphereLight('#d6ecff', '#1e5b78', 0.95);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#fff0d2', 2.2);
  sunLight.position.set(16, 18, 12);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 52;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#b4dcfa', 0.65);
  rimLight.position.set(-14, 7, -14);
  root.add(rimLight);

  // --- VAST ANIMATED OCEAN ---
  const oceanGeo = ctx.registerGeo(new THREE.PlaneGeometry(170, 170, 44, 44));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBasePos = (oceanGeo.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;
  const oceanMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e6c8f,
      roughness: 0.14,
      metalness: 0.24,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      bumpMap: ctx.textures.waterNormalLike,
      bumpScale: 0.08,
    })
  );
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = 0;
  ocean.receiveShadow = true;
  root.add(ocean);
  ctx.tagVocab(ocean, 'ocean');

  // --- RECEDING COASTLINE GROUP (moves smoothly into horizon fog!) ---
  const coastGroup = new THREE.Group();
  coastGroup.position.set(0, 0, -5.5);
  root.add(coastGroup);

  // Rolling coastal land mass
  const coastMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.grass,
      color: 0x72915b,
      roughness: 0.92,
    })
  );
  const sandMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3cc9e,
      roughness: 0.94,
    })
  );
  const rockMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b7f82,
      roughness: 0.9,
    })
  );

  // Sandy beach strip curving along shoreline
  const beachGroup = new THREE.Group();
  const beachGeo = ctx.registerGeo(new THREE.CylinderGeometry(11.5, 13.0, 0.72, 24));
  const beachMain = new THREE.Mesh(beachGeo, sandMat);
  beachMain.scale.set(2.3, 1.0, 0.58);
  beachMain.position.set(0, 0.12, -2.5);
  beachMain.receiveShadow = true;
  beachGroup.add(beachMain);

  // Subtle shoreline white foam rim
  const shoreFoam = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(46, 0.85)),
    ctx.registerMat(
      new THREE.MeshBasicMaterial({
        color: 0xeaf6ff,
        transparent: true,
        opacity: 0.55,
      })
    )
  );
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(0, 0.04, 3.8);
  beachGroup.add(shoreFoam);
  coastGroup.add(beachGroup);
  ctx.tagVocab(beachGroup, 'beach');

  // Coastal green hills & rocky headland
  const hillsGroup = new THREE.Group();
  const hillGeo = ctx.registerGeo(new THREE.SphereGeometry(1, 18, 12));
  [
    [-11.5, -4.5, 7.2, 4.1, 4.4, coastMat],
    [-2.5, -6.2, 8.8, 5.2, 4.9, coastMat],
    [8.2, -5.0, 7.6, 4.4, 4.5, coastMat],
    [15.8, -4.2, 6.2, 3.4, 3.8, rockMat],
    [4.6, -1.6, 3.8, 1.85, 3.2, rockMat],
  ].forEach(([hx, hz, sx, sy, sz, mat]) => {
    const h = new THREE.Mesh(hillGeo, mat as THREE.Material);
    h.position.set(hx as number, -0.35, hz as number);
    h.scale.set(sx as number, sy as number, sz as number);
    h.castShadow = true;
    h.receiveShadow = true;
    hillsGroup.add(h);
  });

  // Coastal pines perched along the hills
  [
    [-8.5, -2.5, 0.95],
    [-5.2, -3.2, 1.1],
    [-1.4, -3.0, 0.92],
    [1.4, -3.6, 1.05],
    [7.8, -2.9, 1.0],
    [11.2, -3.2, 1.15],
  ].forEach(([tx, tz, sc]) => {
    const t = buildPineTree(ctx, sc, 0x3b6944);
    t.position.set(tx, 1.1, tz);
    hillsGroup.add(t);
  });
  coastGroup.add(hillsGroup);
  ctx.tagVocab(hillsGroup, 'coastline');

  // Red-and-white striped Lighthouse on the rocky headland
  const lighthouseGroup = new THREE.Group();
  lighthouseGroup.position.set(4.6, 1.45, -1.6);
  const lhWhite = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.6 }));
  const lhRed = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc93a32, roughness: 0.55 }));
  const lhDark = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.4, metalness: 0.7 }));
  const beaconMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xfff0a3 })
  );

  const stripeHeights: [number, number, number, THREE.Material][] = [
    [0.5, 0.85, 0.96, lhWhite],
    [1.5, 0.74, 0.85, lhRed],
    [2.5, 0.63, 0.74, lhWhite],
    [3.5, 0.52, 0.63, lhRed],
  ];
  stripeHeights.forEach(([y, rTop, rBot, mat]) => {
    const cyl = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(rTop, rBot, 1.02, 14)), mat);
    cyl.position.y = y;
    lighthouseGroup.add(cyl);
  });
  const gallery = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.68, 0.62, 0.16, 14)), lhDark);
  gallery.position.y = 4.08;
  const lampRoom = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.62, 12)), beaconMat);
  lampRoom.position.y = 4.46;
  const cap = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.56, 0.58, 12)), lhRed);
  cap.position.y = 5.04;
  lighthouseGroup.add(gallery, lampRoom, cap);

  // Subtle rotating lighthouse light beam cone
  const beamMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xfff3b8, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 4.46;
  const beamCone = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.95, 5.2, 12, 1, true)), beamMat);
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.x = 2.6;
  beamPivot.add(beamCone);
  lighthouseGroup.add(beamPivot);

  ctx.enableShadows(lighthouseGroup, true, true);
  coastGroup.add(lighthouseGroup);
  ctx.tagVocab(lighthouseGroup, 'lighthouse');

  // Wooden pier jutting out from the sandy beach
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-2.6, 0, 1.6);
  const woodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.wood, roughness: 0.8 }));
  const deck = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.45, 0.14, 4.4)), woodMat);
  deck.position.set(0, 0.68, 2.0);
  pierGroup.add(deck);
  const postGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.12, 1.4, 8));
  [-0.6, 0.6].forEach((px) => {
    [0.6, 2.0, 3.6].forEach((pz) => {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 0.35, pz);
      pierGroup.add(post);
    });
  });
  ctx.enableShadows(pierGroup, true, true);
  coastGroup.add(pierGroup);
  ctx.tagVocab(pierGroup, 'pier');

  // --- COMPOSITE MOTORBOAT (facing +Z away from receding coastline!) ---
  const boatGroup = new THREE.Group();
  boatGroup.position.set(0, 0.08, 2.2);
  root.add(boatGroup);

  const hullWhite = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.24, metalness: 0.1, clearcoat: 0.9, clearcoatRoughness: 0.12 })
  );
  const navyMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, roughness: 0.3, metalness: 0.2, clearcoat: 0.85 })
  );
  const teakMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0xc29362, roughness: 0.62 })
  );
  const glassMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x7cb0d8, roughness: 0.08, metalness: 0.72, transparent: true, opacity: 0.82 })
  );
  const metalMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.9, roughness: 0.2 }));

  // Sculpted extruded hull silhouette pointing toward +Z
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.98, -2.0);
  hullShape.lineTo(0.98, -2.0);
  hullShape.quadraticCurveTo(1.12, 0.4, 0, 2.45); // pointed bow at +Z
  hullShape.quadraticCurveTo(-1.12, 0.4, -0.98, -2.0);
  const hullGeo = ctx.registerGeo(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 2,
    })
  );
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullWhite);
  hull.position.y = 0.78;
  boatGroup.add(hull);

  // Navy trim stripe
  const stripe = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.04, 0.14, 2.6)), navyMat);
  stripe.position.set(0, 0.46, -0.55);
  boatGroup.add(stripe);

  // Teak deck floor inside hull
  const deckGeo = ctx.registerGeo(new THREE.BoxGeometry(1.72, 0.08, 3.0));
  const boatDeck = new THREE.Mesh(deckGeo, teakMat);
  boatDeck.position.set(0, 0.76, -0.25);
  boatGroup.add(boatDeck);

  // Cabin console & tinted windshield
  const cabin = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.36, 0.52, 1.38)), hullWhite);
  cabin.position.set(0, 1.05, 0.35);
  const windshield = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.28, 0.42, 0.12)), glassMat);
  windshield.position.set(0, 1.36, 0.86);
  windshield.rotation.x = -0.52;
  const canopy = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.34, 0.08, 1.25)), navyMat);
  canopy.position.set(0, 1.66, 0.25);
  boatGroup.add(cabin, windshield, canopy);

  // Support struts + radar mast
  const strutGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 6));
  [-0.56, 0.56].forEach((sx) => {
    const s = new THREE.Mesh(strutGeo, metalMat);
    s.position.set(sx, 1.36, -0.28);
    boatGroup.add(s);
  });
  const mast = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.65, 8)), metalMat);
  mast.position.set(0, 2.0, 0.2);
  boatGroup.add(mast);

  // Outboard engine mounted at stern (-Z)
  const engine = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.46, 0.62, 0.42)), navyMat);
  engine.position.set(0, 0.52, -2.18);
  boatGroup.add(engine);

  ctx.enableShadows(boatGroup, true, true);
  ctx.tagVocab(boatGroup, 'boat');

  // --- FOAM WAKE (V-shaped trailing spray behind stern toward -Z) ---
  const wakeGroup = new THREE.Group();
  wakeGroup.position.set(0, 0.04, 0.05);
  root.add(wakeGroup);

  const wakeMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({
      color: 0xeef8ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const wakeWingGeo = ctx.registerGeo(new THREE.PlaneGeometry(0.42, 6.2));
  wakeWingGeo.rotateX(-Math.PI / 2);

  const leftWake = new THREE.Mesh(wakeWingGeo, wakeMat);
  leftWake.position.set(-1.18, 0.02, -3.1);
  leftWake.rotation.y = 0.28;

  const rightWake = new THREE.Mesh(wakeWingGeo, wakeMat);
  rightWake.position.set(1.18, 0.02, -3.1);
  rightWake.rotation.y = -0.28;

  const centerTrail = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(0.95, 5.4)).rotateX(-Math.PI / 2),
    ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.45, depthWrite: false })
    )
  );
  centerTrail.position.set(0, 0.015, -2.7);
  wakeGroup.add(leftWake, rightWake, centerTrail);
  ctx.tagVocab(wakeGroup, 'wake');

  // --- SOARING SEABIRDS & HORIZON TARGET (clickable vocab: horizon) ---
  const horizonGroup = new THREE.Group();
  root.add(horizonGroup);

  const birdMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xf8fbff, side: THREE.DoubleSide }));
  const wingGeo = ctx.registerGeo(new THREE.PlaneGeometry(0.42, 0.14));
  const birds: { group: THREE.Group; leftW: THREE.Mesh; rightW: THREE.Mesh; phase: number; radius: number; height: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.2;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.2;
    bg.add(lw, rw);
    horizonGroup.add(bg);
    birds.push({ group: bg, leftW: lw, rightW: rw, phase: i * 1.6, radius: 5.5 + i * 2.2, height: 5.8 + (i % 2) * 1.6 });
  }

  // Soft horizon sky band target so clicking distant skyline/horizon selects "horizon"
  const skyBand = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(100, 18)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xaed0e8, transparent: true, opacity: 0.01, depthWrite: false }))
  );
  skyBand.position.set(0, 6.5, -26);
  horizonGroup.add(skyBand);
  ctx.tagVocab(horizonGroup, 'horizon');

  // Drifting clouds
  const cloudMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.95 }));
  const cloudGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const clouds: THREE.Group[] = [];
  [
    [-12, 10.2, -18, 1.4],
    [10, 11.4, -22, 1.6],
    [4, 9.6, -12, 1.05],
  ].forEach(([cx, cy, cz, sc]) => {
    const cg = new THREE.Group();
    [
      [0, 0, 0, 1.2],
      [-1.0, -0.15, 0.2, 0.85],
      [1.05, -0.1, -0.1, 0.9],
    ].forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.position.set(px * sc, py * sc, pz * sc);
      m.scale.set(r * sc * 1.2, r * sc * 0.6, r * sc * 0.85);
      cg.add(m);
    });
    cg.position.set(cx, cy, cz);
    root.add(cg);
    clouds.push(cg);
  });

  // Track scrolled offset cleanly
  let seaScroll = 0;

  const update = (progress: number, elapsed: number, delta: number) => {
    const speedT = smoothRange(progress, 0.14, 0.72);
    const recedeT = smoothRange(progress, 0.18, 0.96);

    // Accelerate water scrolling as boat picks up speed!
    const speedFactor = THREE.MathUtils.lerp(0.65, 3.8, speedT);
    seaScroll = (seaScroll + delta * 0.16 * speedFactor) % 1;
    ctx.textures.waterNormalLike.offset.y = -seaScroll;
    ctx.textures.waterNormalLike.offset.x = Math.sin(elapsed * 0.3) * 0.04;

    // Gentle ocean wave undulation
    const oAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
    const amp = THREE.MathUtils.lerp(0.08, 0.16, speedT);
    for (let i = 0; i < oAttr.count; i++) {
      const bx = oceanBasePos[i * 3];
      const bz = oceanBasePos[i * 3 + 2];
      oAttr.setY(i, Math.sin(bz * 0.28 - elapsed * (1.6 + speedFactor * 0.8) + bx * 0.12) * amp);
    }
    oAttr.needsUpdate = true;

    // Boat hydroplane pitch lift & wave bounce
    boatGroup.position.y = 0.08 + Math.sin(elapsed * 3.8) * (0.04 + speedT * 0.05) + speedT * 0.08;
    boatGroup.rotation.x = -speedT * 0.1 + Math.sin(elapsed * 4.2) * 0.025;
    boatGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.032;

    // Foam wake fans out wider and brighter as speed picks up
    const wakeScale = THREE.MathUtils.lerp(0.38, 1.35, speedT);
    wakeGroup.scale.set(wakeScale, 1, THREE.MathUtils.lerp(0.45, 1.65, speedT));
    wakeMat.opacity = THREE.MathUtils.lerp(0.35, 0.82, speedT);

    // Coastline physically recedes deep into the horizon fog until invisible!
    const coastZ = THREE.MathUtils.lerp(-5.2, -74, recedeT * recedeT);
    coastGroup.position.z = coastZ;
    coastGroup.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.56, recedeT));
    coastGroup.visible = recedeT < 0.99;

    // Lighthouse beacon rotation
    beamPivot.rotation.y = elapsed * 1.4;

    // Soaring seabirds circling gracefully
    birds.forEach((b) => {
      const angle = elapsed * 0.48 + b.phase;
      b.group.position.set(
        Math.cos(angle) * b.radius,
        b.height + Math.sin(elapsed * 1.2 + b.phase) * 0.45,
        Math.sin(angle) * b.radius - 6
      );
      b.group.rotation.y = -angle;
      const flap = Math.sin(elapsed * 6.5 + b.phase) * 0.45;
      b.leftW.rotation.z = flap;
      b.rightW.rotation.z = -flap;
    });

    // Horizon fog density increases gently so coastline disappears cleanly at 100%
    fog.density = THREE.MathUtils.lerp(0.017, 0.039, recedeT);
    _tempColor.copy(_nearSky).lerp(_openSeaSky, recedeT);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);

    clouds.forEach((cg, i) => {
      cg.position.x += delta * (0.25 + i * 0.08);
      if (cg.position.x > 22) cg.position.x = -22;
    });
  };

  return {
    root,
    update,
    dispose: () => {
      ctx.scene.remove(root);
      ctx.scene.fog = null;
    },
  };
}
