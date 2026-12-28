import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

function buildMusicNote(
  ctx: SceneBuildContext,
  color: number
): THREE.Group {
  const g = new THREE.Group();
  const mat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75, roughness: 0.3 })
  );
  const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.14, 10, 8)), mat);
  head.scale.set(1.2, 0.9, 0.65);
  const stem = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6)), mat);
  stem.position.set(0.12, 0.28, 0);
  const flag = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.22, 0.08, 0.04)), mat);
  flag.position.set(0.22, 0.52, 0);
  flag.rotation.z = -0.35;
  g.add(head, stem, flag);
  return g;
}

export function buildChoirHarmonyScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#1f1a24', 0.018);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#1f1a24');

  const hemi = new THREE.HemisphereLight('#ffe5b8', '#2a1f2d', 0.72);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight('#ffecd0', 1.65);
  keyLight.position.set(4, 15, 11);
  if (!ctx.isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  const warmSpot = new THREE.PointLight('#ffd288', 7.2, 22, 1.2);
  warmSpot.position.set(0, 7.2, 2.2);
  root.add(warmSpot);

  const coolAccent = new THREE.DirectionalLight('#8ec5ff', 0.5);
  coolAccent.position.set(-10, 6, -8);
  root.add(coolAccent);

  // --- CONCERT STAGE & STEPPED CHORAL RISERS ---
  const stageGroup = new THREE.Group();
  root.add(stageGroup);

  const woodMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0x7b4c2e, roughness: 0.48, metalness: 0.05 })
  );
  const darkWoodMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0x4e2d1b, roughness: 0.58 })
  );
  const carpetMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x7c1f2e, roughness: 0.92 })
  );

  // Main floor deck
  const mainStage = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(13.2, 0.42, 8.6)), woodMat);
  mainStage.position.set(0, -0.21, -0.4);
  mainStage.receiveShadow = true;
  stageGroup.add(mainStage);

  // Velvet front edge strip
  const frontTrim = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(13.2, 0.08, 0.4)), carpetMat);
  frontTrim.position.set(0, 0.03, 3.7);
  stageGroup.add(frontTrim);

  // 3 Curved/Stepped choral risers for choir rows
  [0, 1, 2].forEach((row) => {
    const riser = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(7.2, 0.34 * (row + 1), 1.15)),
      darkWoodMat
    );
    riser.position.set(0.5, (0.34 * (row + 1)) / 2, -0.8 - row * 1.18);
    riser.receiveShadow = true;
    riser.castShadow = true;
    stageGroup.add(riser);
  });

  // Acoustic warm golden wooden backdrop wall
  const backPanelMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2620, roughness: 0.65 })
  );
  const backWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(13.2, 6.6, 0.32)), backPanelMat);
  backWall.position.set(0, 3.3, -4.55);
  stageGroup.add(backWall);

  // Fluted vertical gold acoustic slats
  const slatMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xc29248, metalness: 0.48, roughness: 0.38 })
  );
  for (let sx = -5.6; sx <= 5.6; sx += 0.93) {
    const slat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.16, 6.0, 0.14)), slatMat);
    slat.position.set(sx, 3.1, -4.34);
    stageGroup.add(slat);
  }
  ctx.tagVocab(stageGroup, 'stage');

  // --- OVERHEAD STAGE LIGHTS ---
  const lightBarGroup = new THREE.Group();
  lightBarGroup.position.set(0, 6.2, 1.4);
  const rigBar = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(9.2, 0.14, 0.14)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e2228, metalness: 0.8, roughness: 0.3 }))
  );
  lightBarGroup.add(rigBar);
  const bulbMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffc668, emissiveIntensity: 2.2 })
  );
  [-3.2, -1.1, 1.1, 3.2].forEach((lx) => {
    const lamp = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.18, 0.28, 0.38, 12)), bulbMat);
    lamp.position.set(lx, -0.22, 0);
    lamp.rotation.x = 0.28;
    lightBarGroup.add(lamp);
  });
  root.add(lightBarGroup);
  ctx.tagVocab(lightBarGroup, 'spotlight');

  // --- CHOIR: 9 SINGERS IN 3 TIERED ROWS ---
  const choirGroup = new THREE.Group();
  root.add(choirGroup);
  const robeMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e3050, roughness: 0.82 }));
  const stoleMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x992b3b, roughness: 0.72 }));
  const skinMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe6bc96, roughness: 0.72 }));
  const hairColors = [0x241914, 0x452b18, 0x1a1715, 0x6b4728];
  const folderMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8f3e6, roughness: 0.85 }));

  const singers: THREE.Group[] = [];
  const folders: THREE.Mesh[] = [];
  const rowCounts = [3, 3, 3];
  rowCounts.forEach((count, row) => {
    const riserTopY = 0.34 * (row + 1);
    const rz = -0.8 - row * 1.18;
    for (let i = 0; i < count; i++) {
      const singer = new THREE.Group();
      const offset = (i - (count - 1) / 2) * 1.65;
      singer.position.set(0.5 + offset, riserTopY, rz);

      const robe = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.24, 0.36, 1.38, 12)), robeMat);
      robe.position.y = 0.69;
      const stole = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.32, 0.56, 0.38)), stoleMat);
      stole.position.set(0, 1.08, 0.04);
      const head = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.2, 12, 10)), skinMat);
      head.position.y = 1.6;
      const hair = new THREE.Mesh(
        ctx.registerGeo(new THREE.SphereGeometry(0.21, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        ctx.registerMat(new THREE.MeshStandardMaterial({ color: hairColors[(row + i) % hairColors.length], roughness: 0.9 }))
      );
      hair.position.set(0, 1.63, -0.02);
      hair.rotation.x = -0.2;

      // Sheet music folder held in front of each singer
      const folder = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.46, 0.32, 0.04)), folderMat);
      folder.position.set(0, 1.08, 0.36);
      folder.rotation.x = -0.58;
      folders.push(folder);

      singer.add(robe, stole, head, hair, folder);
      choirGroup.add(singer);
      singers.push(singer);
    }
  });
  ctx.enableShadows(choirGroup, true, true);
  ctx.tagVocab(choirGroup, 'choir');
  // Tag sheet music folders specifically as well
  folders.forEach((f) => ctx.tagVocab(f, 'sheet_music'));

  // --- CONDUCTOR ON PODIUM (leading everyone in perfect harmony!) ---
  const conductorGroup = new THREE.Group();
  conductorGroup.position.set(0.5, 0, 2.25);
  const podium = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.15, 0.24, 1.0)), darkWoodMat);
  podium.position.y = 0.12;
  const suitMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.7 }));
  const cBody = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.22, 0.28, 1.32, 10)), suitMat);
  cBody.position.y = 0.9;
  const cHead = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.19, 12, 10)), skinMat);
  cHead.position.y = 1.76;
  const cHair = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.85 }))
  );
  cHair.position.set(0, 1.79, 0.02);

  // Right arm holding white baton
  const batonArm = new THREE.Group();
  batonArm.position.set(0.28, 1.44, -0.05);
  const armMesh = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.52, 8)), suitMat);
  armMesh.position.y = -0.22;
  const baton = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.65, 6)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }))
  );
  baton.position.set(0, -0.58, -0.22);
  baton.rotation.x = Math.PI / 2.8;
  batonArm.add(armMesh, baton);
  batonArm.rotation.x = -1.2;

  conductorGroup.add(podium, cBody, cHead, cHair, batonArm);
  addContactShadow(ctx, conductorGroup, 1.4, 1.3, 0, 0.02, 0, 0.35);
  ctx.enableShadows(conductorGroup, true, true);
  root.add(conductorGroup);
  ctx.tagVocab(conductorGroup, 'conductor');

  // --- GRAND PIANO (left side of stage) ---
  const pianoGroup = new THREE.Group();
  pianoGroup.position.set(-4.35, 0, 0.45);
  pianoGroup.rotation.y = 0.52;
  const glossyBlack = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({ color: 0x111317, roughness: 0.14, metalness: 0.12, clearcoat: 1.0 })
  );
  const pBody = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.9, 0.42, 2.35)), glossyBlack);
  pBody.position.y = 0.98;
  const pLid = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.88, 0.07, 2.3)), glossyBlack);
  pLid.position.set(-0.34, 1.56, 0);
  pLid.rotation.z = 0.44;
  const keys = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.72, 0.1, 0.34)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 }))
  );
  keys.position.set(0, 0.96, 1.24);
  [
    [-0.78, 0.95],
    [0.78, 0.95],
    [0, -0.95],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.85, 8)), glossyBlack);
    leg.position.set(lx, 0.425, lz);
    pianoGroup.add(leg);
  });
  pianoGroup.add(pBody, pLid, keys);
  addContactShadow(ctx, pianoGroup, 2.5, 2.9, 0, 0.02, 0, 0.42);
  ctx.enableShadows(pianoGroup, true, true);
  root.add(pianoGroup);
  ctx.tagVocab(pianoGroup, 'piano');

  // --- HARMONY WAVES (separate colorful voice rings converging into PERFECT HARMONY!) ---
  const harmonyGroup = new THREE.Group();
  harmonyGroup.position.set(0.5, 3.65, -1.6);
  root.add(harmonyGroup);

  const voiceColors = [0x38bdf8, 0xfbbf24, 0xfb7185, 0x34d399];
  const waveRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; spreadX: number; idx: number }[] = [];
  voiceColors.forEach((col, i) => {
    const wm = ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    const ring = new THREE.Mesh(ctx.registerGeo(new THREE.TorusGeometry(1.35 + i * 0.28, 0.055, 8, 42)), wm);
    ring.rotation.x = Math.PI / 2;
    harmonyGroup.add(ring);
    waveRings.push({ mesh: ring, mat: wm, spreadX: (i - 1.5) * 1.45, idx: i });
  });
  ctx.tagVocab(harmonyGroup, 'harmony_waves');

  // --- FLOATING 3D MUSIC NOTES ---
  const notesGroup = new THREE.Group();
  root.add(notesGroup);
  const notes: { obj: THREE.Group; baseX: number; baseZ: number; seed: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const note = buildMusicNote(ctx, voiceColors[i % voiceColors.length]);
    const bx = -2.6 + (i / 7) * 6.2;
    const bz = -1.2 - (i % 3) * 0.9;
    note.position.set(bx, 2.8, bz);
    notesGroup.add(note);
    notes.push({ obj: note, baseX: bx, baseZ: bz, seed: i * 0.14 });
  }
  ctx.tagVocab(notesGroup, 'music_notes');

  const _goldColor = new THREE.Color('#fcd34d');

  const update = (progress: number, elapsed: number) => {
    // 0 -> 0.4: voices enter separately | 0.4 -> 0.85: blend together | 0.85 -> 1: perfect golden harmony!
    const syncT = smoothRange(progress, 0.18, 0.86);

    // Conductor sweeps baton smoothly in 4/4 time
    batonArm.rotation.z = Math.sin(elapsed * 2.8) * 0.42;
    batonArm.rotation.x = -1.15 + Math.cos(elapsed * 5.6) * 0.22;

    // Singers sway together — slightly out of phase at start, locked in perfect unison at high progress!
    singers.forEach((s, i) => {
      const phaseOffset = (1 - syncT) * (i * 0.9);
      s.rotation.z = Math.sin(elapsed * 2.8 + phaseOffset) * (0.025 + syncT * 0.032);
    });

    // Separate voice rings smoothly converge into concentric unified golden harmony!
    waveRings.forEach((w) => {
      w.mesh.position.x = THREE.MathUtils.lerp(w.spreadX, 0, syncT);
      w.mesh.position.y = Math.sin(elapsed * 2.4 + (1 - syncT) * w.idx * 1.4) * (0.28 + (1 - syncT) * 0.22);
      w.mesh.rotation.y = elapsed * (0.35 + w.idx * 0.05) * (1 - syncT * 0.7);
      const pulse = 1 + Math.sin(elapsed * 2.8) * 0.08 * syncT;
      w.mesh.scale.setScalar(pulse);
      w.mat.color.setHex(voiceColors[w.idx]).lerp(_goldColor, syncT * 0.72);
      w.mat.opacity = 0.52 + syncT * 0.36;
    });

    // Music notes drift upward gracefully from the choir
    notes.forEach((n) => {
      const cy = (elapsed * 0.34 + n.seed) % 1;
      n.obj.position.set(
        n.baseX + Math.sin(cy * Math.PI * 2 + n.seed * 8) * 0.28,
        2.5 + cy * 3.1,
        n.baseZ
      );
      n.obj.rotation.y = elapsed * 1.1 + n.seed * 6;
      const sc = Math.sin(cy * Math.PI) * (0.75 + syncT * 0.38);
      n.obj.scale.setScalar(Math.max(0.01, sc));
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
