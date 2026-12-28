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
    g.font = 'bold 36px "Plus Jakarta Sans", system-ui, sans-serif';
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

function makeClockFaceTexture(localTextures: THREE.CanvasTexture[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#0f172a';
    g.lineWidth = 10;
    g.stroke();

    // Hour ticks
    g.strokeStyle = '#475569';
    g.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88);
      g.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
      g.stroke();
    }
    // Hands
    g.strokeStyle = '#ef4444';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(128 + 56, 128 - 44);
    g.stroke();

    g.strokeStyle = '#0f172a';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(128 - 10, 128 - 72);
    g.stroke();

    g.fillStyle = '#ef4444';
    g.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('ASAP', 128, 186);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  localTextures.push(tex);
  return tex;
}

interface SortableItem {
  mesh: THREE.Object3D;
  messyPos: THREE.Vector3;
  messyRot: THREE.Euler;
  tidyPos: THREE.Vector3;
  tidyRot: THREE.Euler;
}

export function buildSortOutMessyDrawerScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  // Clean sunlit home-office atmosphere
  const bg = '#e9e4da';
  ctx.scene.background = new THREE.Color(bg);
  ctx.scene.fog = new THREE.FogExp2(bg, 0.018);

  const hemi = new THREE.HemisphereLight('#fffbf5', '#7c6a55', 0.94);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff2d6', 1.9);
  sun.position.set(8, 15, 10);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -10;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  root.add(sun);

  // Warm wooden tabletop surface underneath the organizer drawer
  const desk = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(40, 30)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xa6805c, roughness: 0.82 }))
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.02;
  desk.receiveShadow = true;
  root.add(desk);

  // --- HERO WIDE OPEN DESK DRAWER ---
  const drawerGroup = new THREE.Group();
  root.add(drawerGroup);
  const oakMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7a5434, roughness: 0.7 }));
  const linerMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.9 }));
  const metalMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }));

  const W = 7.4;
  const D = 4.6;
  const H = 0.82;
  const T = 0.16;

  const floor = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(W, 0.14, D)), linerMat);
  floor.position.y = 0.07;
  const frontW = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(W + 0.2, H, T)), oakMat);
  frontW.position.set(0, H / 2, D / 2);
  const backW = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(W + 0.2, H, T)), oakMat);
  backW.position.set(0, H / 2, -D / 2);
  const leftW = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(T, H, D)), oakMat);
  leftW.position.set(-W / 2, H / 2, 0);
  const rightW = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(T, H, D)), oakMat);
  rightW.position.set(W / 2, H / 2, 0);
  // Chrome front handle
  const handle = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.8, 0.12, 0.12)), metalMat);
  handle.position.set(0, H * 0.5, D / 2 + 0.18);
  drawerGroup.add(floor, frontW, backW, leftW, rightW, handle);

  addContactShadow(ctx, drawerGroup, W + 1.0, D + 1.0, 0, 0.01, 0, 0.36);
  ctx.enableShadows(drawerGroup, true, true);
  ctx.tagVocab(drawerGroup, 'desk_drawer');

  // --- SLIDING ORGANIZER DIVIDERS (lock neatly into 3 compartments!) ---
  const divGroup = new THREE.Group();
  drawerGroup.add(divGroup);
  const divMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  const div1 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.58, D - 0.32)), divMat);
  div1.position.set(-1.35, 0.42, 0);
  const div2 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.58, D - 0.32)), divMat);
  div2.position.set(1.45, 0.42, 0);
  divGroup.add(div1, div2);
  ctx.tagVocab(divGroup, 'dividers');

  // --- SORTABLE EVERYDAY ITEMS (animate smoothly from MESSY -> SORTED!) ---
  const items: SortableItem[] = [];

  // 1) 4 Pens/Markers -> Left Compartment (x = -2.55)
  const penColors = [0x0ea5e9, 0xef4444, 0xfacc15, 0x10b981];
  const penMess: [[number, number, number], [number, number, number]][] = [
    [[0.6, 0.24, 1.15], [Math.PI / 2, 0.4, 0.8]],
    [[-1.8, 0.24, -0.6], [Math.PI / 2, -0.2, 1.4]],
    [[2.1, 0.26, -0.8], [Math.PI / 2, 0.3, -0.7]],
    [[-0.4, 0.24, -1.2], [Math.PI / 2, -0.1, 2.2]],
  ];
  const pensGroup = new THREE.Group();
  root.add(pensGroup);
  penColors.forEach((col, i) => {
    const pen = new THREE.Mesh(
      ctx.registerGeo(new THREE.CylinderGeometry(0.085, 0.085, 1.9, 10)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }))
    );
    pensGroup.add(pen);
    items.push({
      mesh: pen,
      messyPos: new THREE.Vector3(...penMess[i][0]),
      messyRot: new THREE.Euler(...penMess[i][1]),
      tidyPos: new THREE.Vector3(-3.05 + i * 0.36, 0.24, 0),
      tidyRot: new THREE.Euler(Math.PI / 2, 0, 0),
    });
  });
  ctx.tagVocab(pensGroup, 'pens_group');

  // 2) 3 Sticky Notes & Notebooks -> Center Compartment (x = 0.05)
  const noteColors = [0xfde047, 0x38bdf8, 0xfb7185];
  const noteDims: [number, number, number][] = [
    [1.45, 0.24, 1.15],
    [1.25, 0.22, 1.05],
    [1.05, 0.22, 0.95],
  ];
  const noteMess: [[number, number, number], [number, number, number]][] = [
    [[-2.1, 0.28, 0.95], [0, 0.55, 0.12]],
    [[2.2, 0.28, 0.5], [0, -0.72, -0.08]],
    [[-0.35, 0.44, 0.2], [0.1, 0.95, 0]],
  ];
  const notesGroup = new THREE.Group();
  root.add(notesGroup);
  noteColors.forEach((col, i) => {
    const [nw, nh, nd] = noteDims[i];
    const pad = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(nw, nh, nd)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 }))
    );
    notesGroup.add(pad);
    items.push({
      mesh: pad,
      messyPos: new THREE.Vector3(...noteMess[i][0]),
      messyRot: new THREE.Euler(...noteMess[i][1]),
      tidyPos: new THREE.Vector3(0.05, 0.28, -1.15 + i * 1.18),
      tidyRot: new THREE.Euler(0, 0, 0),
    });
  });
  ctx.tagVocab(notesGroup, 'sticky_notes');

  // 3) Tape Roll, Cable Coil & USB Case -> Right Compartment (x = 2.55)
  const accGroup = new THREE.Group();
  root.add(accGroup);

  const tape = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.45, 0.16, 10, 20)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 }))
  );
  accGroup.add(tape);
  items.push({
    mesh: tape,
    messyPos: new THREE.Vector3(-0.9, 0.34, -0.35),
    messyRot: new THREE.Euler(Math.PI / 2 - 0.22, 0.1, 0.2),
    tidyPos: new THREE.Vector3(2.55, 0.32, -1.05),
    tidyRot: new THREE.Euler(Math.PI / 2, 0, 0),
  });

  const cableCoil = new THREE.Mesh(
    ctx.registerGeo(new THREE.TorusGeometry(0.38, 0.085, 8, 20)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }))
  );
  accGroup.add(cableCoil);
  items.push({
    mesh: cableCoil,
    messyPos: new THREE.Vector3(1.1, 0.32, -1.15),
    messyRot: new THREE.Euler(Math.PI / 2 + 0.35, 0.2, 0.5),
    tidyPos: new THREE.Vector3(2.55, 0.26, 0.18),
    tidyRot: new THREE.Euler(Math.PI / 2, 0, 0),
  });

  const usbBox = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.95, 0.26, 0.55)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 }))
  );
  accGroup.add(usbBox);
  items.push({
    mesh: usbBox,
    messyPos: new THREE.Vector3(0.45, 0.29, 1.38),
    messyRot: new THREE.Euler(0, -0.65, 0.15),
    tidyPos: new THREE.Vector3(2.55, 0.28, 1.25),
    tidyRot: new THREE.Euler(0, 0, 0),
  });
  ctx.tagVocab(accGroup, 'accessories');

  ctx.enableShadows(pensGroup, true, true);
  ctx.enableShadows(notesGroup, true, true);
  ctx.enableShadows(accGroup, true, true);

  // --- MINI DESK CLOCK ("as soon as I can") ---
  const clockGroup = new THREE.Group();
  clockGroup.position.set(4.85, 0, -1.65);
  const cBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.76, 0.76, 0.32, 20)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }))
  );
  cBody.rotation.x = Math.PI / 2 - 0.25;
  cBody.position.y = 0.85;
  const cFaceTex = makeClockFaceTexture(localTextures);
  const cFace = new THREE.Mesh(
    ctx.registerGeo(new THREE.CircleGeometry(0.68, 20)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ map: cFaceTex }))
  );
  cFace.position.set(0, 0.89, 0.17);
  cFace.rotation.x = -0.25;
  clockGroup.add(cBody, cFace);
  addContactShadow(ctx, clockGroup, 1.5, 0.9, 0, 0.02, 0, 0.32);
  ctx.enableShadows(clockGroup, true, true);
  root.add(clockGroup);
  ctx.tagVocab(clockGroup, 'clock_asap');

  // --- FLOATING BADGES: MESSY -> SORT OUT -> TIDY ---
  const lblMessy = makeBadge(ctx, localTextures, 'MESSY DRAWER', 'lộn xộn chưa phân loại', '#ef4444');
  lblMessy.position.set(0, 2.35, -1.4);
  root.add(lblMessy);
  ctx.tagVocab(lblMessy, 'desk_drawer');

  const lblTidy = makeBadge(ctx, localTextures, 'SORTED OUT · TIDY!', 'đã sắp xếp gọn gàng ngăn nắp', '#10b981');
  lblTidy.position.set(0, 2.35, -1.4);
  root.add(lblTidy);
  ctx.tagVocab(lblTidy, 'dividers');

  const update = (progress: number, elapsed: number) => {
    const divDrop = smoothRange(progress, 0.18, 0.42);
    const sortT = smoothRange(progress, 0.28, 0.82);

    // White organizer divider walls slide down into place cleanly
    divGroup.position.y = THREE.MathUtils.lerp(1.2, 0.0, divDrop);
    divGroup.scale.y = Math.max(0.02, divDrop);
    divGroup.visible = divDrop > 0.04;

    // Arc every item gracefully from messy pile -> exact tidy slot!
    const hop = Math.sin(sortT * Math.PI) * 0.72;
    items.forEach((it, idx) => {
      it.mesh.position.lerpVectors(it.messyPos, it.tidyPos, sortT);
      it.mesh.position.y += hop * (0.65 + (idx % 3) * 0.2);

      it.mesh.rotation.x = THREE.MathUtils.lerp(it.messyRot.x, it.tidyRot.x, sortT);
      it.mesh.rotation.y = THREE.MathUtils.lerp(it.messyRot.y, it.tidyRot.y, sortT);
      it.mesh.rotation.z = THREE.MathUtils.lerp(it.messyRot.z, it.tidyRot.z, sortT);
    });

    // Subtle attention bounce on ASAP clock while still messy
    clockGroup.position.y = (1 - sortT) * Math.abs(Math.sin(elapsed * 4)) * 0.08;

    const isTidy = sortT >= 0.62;
    lblMessy.visible = !isTidy;
    lblTidy.visible = isTidy;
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
