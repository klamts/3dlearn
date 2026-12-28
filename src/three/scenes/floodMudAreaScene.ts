import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildCompositeCar,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _grassClean = new THREE.Color('#64884c');
const _mudBrown = new THREE.Color('#6a4c32');
const _asphaltClean = new THREE.Color('#3b4048');
const _mudAsphalt = new THREE.Color('#5a4330');
const _skyWet = new THREE.Color('#7f94a8');
const _skyClear = new THREE.Color('#9ab6cb');
const _tempColor = new THREE.Color();

export function buildFloodMudAreaScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#8ca2b5', 0.015);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#8ca2b5');

  const hemi = new THREE.HemisphereLight('#dceaff', '#4d4132', 0.88);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff0d2', 1.95);
  sun.position.set(-12, 16, 11);
  if (!ctx.isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
  }
  root.add(sun);

  const fill = new THREE.DirectionalLight('#b4d0ea', 0.55);
  fill.position.set(12, 8, -10);
  root.add(fill);

  // --- WHOLE NEIGHBORHOOD GROUND (transitions from clean green -> mud-covered brown!) ---
  const lawnGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 32, 32));
  lawnGeo.rotateX(-Math.PI / 2);
  const gAttr = lawnGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gAttr.count; i++) {
    const x = gAttr.getX(i);
    const z = gAttr.getZ(i);
    const d = Math.hypot(x, z);
    const rim = d > 11.5 ? smoothRange(d, 11.5, 32) * (2.1 + Math.sin(x * 0.16) * 0.65) : 0;
    gAttr.setY(i, rim);
  }
  lawnGeo.computeVertexNormals();
  const lawnMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.grass, color: 0x64884c, roughness: 0.9 })
  );
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.receiveShadow = true;
  root.add(lawn);

  // --- WIDE NEIGHBORHOOD ROAD ---
  const streetMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.asphalt,
      color: 0x3b4048,
      roughness: 0.68,
    })
  );
  const street = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(28, 0.08, 4.6)), streetMat);
  street.position.set(0, 0.04, 1.4);
  street.receiveShadow = true;
  root.add(street);

  // Cross street curving into the background
  const crossRoad = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(3.8, 0.075, 22)), streetMat);
  crossRoad.position.set(0.4, 0.038, -2.5);
  crossRoad.receiveShadow = true;
  root.add(crossRoad);
  ctx.tagVocab(street, 'street');
  ctx.tagVocab(crossRoad, 'street');

  // --- BLANKET OF DEPOSITED MUD (visibly revealed over the WHOLE area as water recedes!) ---
  const mudMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      map: ctx.textures.mud,
      color: 0x6f4d30,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.22,
      transparent: true,
      opacity: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const mudGeo = ctx.registerGeo(new THREE.PlaneGeometry(24.5, 19.5));
  mudGeo.rotateX(-Math.PI / 2);
  const mudSheet = new THREE.Mesh(mudGeo, mudMat);
  mudSheet.position.set(0, 0.095, -0.2);
  mudSheet.receiveShadow = true;
  root.add(mudSheet);
  ctx.tagVocab(mudSheet, 'mud_layer');

  // Extra thick textured silt patches around lawns & crossroads
  const patchGeo = ctx.registerGeo(new THREE.CircleGeometry(1, 18));
  patchGeo.rotateX(-Math.PI / 2);
  const mudPatches: THREE.Mesh[] = [];
  [
    [-4.2, 2.2, 2.8, 1.8],
    [3.8, 1.4, 3.1, 2.1],
    [-2.4, -2.8, 2.6, 1.7],
    [4.4, -3.2, 2.9, 1.9],
    [0.4, 4.6, 3.4, 1.5],
  ].forEach(([px, pz, sx, sz]) => {
    const p = new THREE.Mesh(patchGeo, mudMat);
    p.position.set(px, 0.115, pz);
    p.scale.set(sx, 1, sz);
    root.add(p);
    mudPatches.push(p);
  });

  // --- THREE NEIGHBORHOOD HOUSES (showing muddy waterline bands!) ---
  const housesGroup = new THREE.Group();
  root.add(housesGroup);
  const watermarks: THREE.Mesh[] = [];
  const roofMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.roofTile, color: 0x8f4338, roughness: 0.82 })
  );
  const markMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x563c27, roughness: 0.72, transparent: true, opacity: 0.0 })
  );
  const houseSpecs: [number, number, number, number, number][] = [
    [-4.8, -3.4, 3.2, 2.2, 0xe8e0d2],
    [4.8, -3.2, 3.0, 2.05, 0xd8e2e8],
    [-5.4, 5.2, 2.6, 1.9, 0xeadcd2],
  ];
  houseSpecs.forEach(([hx, hz, hw, hh, col]) => {
    const h = new THREE.Group();
    h.position.set(hx, 0.08, hz);
    const body = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(hw, hh, 2.5)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.plaster, color: col, roughness: 0.85 }))
    );
    body.position.y = hh / 2;
    const roof = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(hw * 0.76, 1.25, 4)), roofMat);
    roof.position.y = hh + 0.6;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.0, 1.0, 0.92);
    // Muddy watermark strip left around the bottom of every house wall!
    const mark = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(hw + 0.05, 0.72, 2.55)), markMat);
    mark.position.y = 0.36;
    watermarks.push(mark);
    const door = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(0.6, 1.25, 0.08)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x523624, roughness: 0.75 }))
    );
    door.position.set(0, 0.625, 1.26);
    h.add(body, roof, mark, door);
    addContactShadow(ctx, h, hw + 0.9, 3.3, 0, 0.01, 0, 0.36);
    housesGroup.add(h);
  });
  ctx.enableShadows(housesGroup, true, true);
  ctx.tagVocab(housesGroup, 'houses');

  // --- MUD-STAINED PARKED CAR ---
  const carObj = buildCompositeCar(ctx, 0x3b6fa0, true);
  carObj.group.position.set(2.8, 0.08, 1.9);
  carObj.group.rotation.y = -0.18;
  root.add(carObj.group);
  ctx.tagVocab(carObj.group, 'car');

  // --- TREES (with subtle mud stain on trunks) ---
  const treesGroup = new THREE.Group();
  root.add(treesGroup);
  [
    [-8.2, -0.8, 1.28, 0x4b7444],
    [8.2, -0.6, 1.32, 0x456e3f],
    [6.8, 4.8, 1.12, 0x517a48],
    [-1.8, -5.6, 1.18, 0x487042],
  ].forEach(([tx, tz, sc, col]) => {
    const t = buildLeafyTree(ctx, sc, col);
    t.position.set(tx, 0.06, tz);
    treesGroup.add(t);
  });
  ctx.tagVocab(treesGroup, 'trees');

  // --- DEPOSITED DEBRIS (scattered fallen branches/logs left by floodwater) ---
  const debrisGroup = new THREE.Group();
  const branchMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4d3724, roughness: 0.92 }));
  [
    [-2.1, 0.14, 0.4, 0.6],
    [1.6, 0.14, -1.6, -0.9],
    [4.2, 0.14, 3.8, 1.2],
    [-3.6, 0.14, 3.1, 0.2],
  ].forEach(([dx, dy, dz, rot]) => {
    const log = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.45, 7)), branchMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = rot;
    log.position.set(dx, dy, dz);
    debrisGroup.add(log);
  });
  root.add(debrisGroup);
  ctx.tagVocab(debrisGroup, 'debris');

  // --- LINGERING PUDDLES (shiny mirrors after water recedes!) ---
  const puddlesGroup = new THREE.Group();
  const puddleMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x5c6d7a,
      roughness: 0.08,
      metalness: 0.28,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  [
    [-1.4, 1.8, 1.6, 0.9],
    [1.5, 0.1, 1.25, 0.85],
    [-0.8, -2.1, 1.4, 0.78],
  ].forEach(([px, pz, sx, sz]) => {
    const pd = new THREE.Mesh(ctx.registerGeo(new THREE.CircleGeometry(1, 20)), puddleMat);
    pd.rotation.x = -Math.PI / 2;
    pd.position.set(px, 0.135, pz);
    pd.scale.set(sx, sz, 1);
    puddlesGroup.add(pd);
  });
  root.add(puddlesGroup);
  ctx.tagVocab(puddlesGroup, 'puddles');

  // --- RECEDING FLOODWATERS (covers entire valley at start, drains downward to expose mud!) ---
  const floodGeo = ctx.registerGeo(new THREE.PlaneGeometry(46, 46, 30, 30));
  floodGeo.rotateX(-Math.PI / 2);
  const fBase = floodGeo.attributes.position.array.slice() as Float32Array;
  const floodMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6b5b47,
      roughness: 0.18,
      metalness: 0.1,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.82,
    })
  );
  const floodwaters = new THREE.Mesh(floodGeo, floodMat);
  floodwaters.position.y = 0.82;
  root.add(floodwaters);
  ctx.tagVocab(floodwaters, 'floodwaters');

  const update = (progress: number, elapsed: number) => {
    // 0.0 -> 0.22: high floodwaters | 0.22 -> 0.78: water recedes | 0.78 -> 1.0: mud deposited across whole area!
    const recedeT = smoothRange(progress, 0.14, 0.84);
    const mudT = smoothRange(progress, 0.28, 0.88);
    const puddleT = smoothRange(progress, 0.62, 0.95);

    // Lower floodwater sheet smoothly from y = 0.92 down below ground (-0.08)
    floodwaters.position.y = THREE.MathUtils.lerp(0.92, -0.1, recedeT);
    floodMat.opacity = THREE.MathUtils.lerp(0.84, 0.0, smoothRange(progress, 0.66, 0.92));
    floodwaters.visible = floodMat.opacity > 0.02;

    // Gentle ripples on receding turbid water
    if (floodwaters.visible) {
      const fAttr = floodGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fAttr.count; i++) {
        const bx = fBase[i * 3];
        const bz = fBase[i * 3 + 2];
        fAttr.setY(i, Math.sin(bx * 0.45 + elapsed * 1.8) * 0.055 + Math.cos(bz * 0.4 + elapsed * 1.4) * 0.045);
      }
      fAttr.needsUpdate = true;
    }

    // Reveal glistening mud blanket & watermarks across the WHOLE area!
    mudMat.opacity = mudT * 0.88;
    mudMat.roughness = THREE.MathUtils.lerp(0.18, 0.62, smoothRange(progress, 0.72, 1.0));
    markMat.opacity = mudT * 0.78;
    puddleMat.opacity = puddleT * 0.82;
    debrisGroup.visible = recedeT > 0.32;

    // Blend clean lawn & road toward muddy silt hue across entire scene
    lawnMat.color.copy(_grassClean).lerp(_mudBrown, mudT * 0.62);
    streetMat.color.copy(_asphaltClean).lerp(_mudAsphalt, mudT * 0.75);

    // Sky brightens slightly as flood recedes
    _tempColor.copy(_skyWet).lerp(_skyClear, recedeT * 0.65);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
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
