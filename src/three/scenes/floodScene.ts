import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

const _stormBg = new THREE.Color('#5a6b7c');
const _clearBg = new THREE.Color('#97aec2');
const _tempColor = new THREE.Color();
const _stormSun = new THREE.Color('#cdd8e6');
const _clearSun = new THREE.Color('#ffe1b5');

export function buildFloodScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  // Atmosphere & 3-point lighting rig
  const fog = new THREE.FogExp2('#97aec2', 0.017);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#97aec2');

  const hemi = new THREE.HemisphereLight('#bfd6ee', '#594b3b', 0.85);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#ffe1b5', 2.0);
  sunLight.position.set(12, 16, 10);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -14;
    sunLight.shadow.camera.right = 14;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -14;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 42;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#b7d5f6', 0.65);
  rimLight.position.set(-10, 8, -12);
  root.add(rimLight);

  // Extended outdoor terrain with subtle valley banks (no floating rectangular box!)
  const terrainGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 40, 40));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);
    // Flat basin near the house, rolling gentle embankments further away
    let h = 0;
    if (dist > 11) {
      const bank = smoothRange(dist, 11, 34);
      h = bank * (1.8 + Math.sin(x * 0.14) * 1.1 + Math.cos(z * 0.16) * 1.0);
    } else if (dist > 6.5) {
      h = smoothRange(dist, 6.5, 11) * 0.18;
    }
    posAttr.setY(i, h);
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.grass,
      color: 0x8d9676,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  // Subtle stone garden path leading to porch
  const pathMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8f8a82, roughness: 0.9 }));
  const stoneGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.46, 0.52, 0.08, 7));
  [
    [-0.1, 4.4],
    [0.2, 5.5],
    [-0.25, 6.6],
    [0.18, 7.8],
    [-0.1, 9.0],
  ].forEach(([sx, sz], i) => {
    const stone = new THREE.Mesh(stoneGeo, pathMat);
    stone.position.set(sx, 0.04, sz);
    stone.rotation.y = i * 0.8;
    stone.scale.set(1.15, 1, 0.85);
    stone.receiveShadow = true;
    root.add(stone);
  });

  // --- HOUSE GROUP (cutaway so interior room & mud are crystal clear) ---
  const houseGroup = new THREE.Group();
  root.add(houseGroup);
  addContactShadow(ctx, houseGroup, 10.6, 8.8, 0, 0, 0.3, 0.45);

  const foundationMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7b7872, roughness: 0.88 }));
  const foundation = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(7.2, 0.32, 5.6)), foundationMat);
  foundation.position.set(0, 0.16, -0.2);
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  houseGroup.add(foundation);

  // Wooden interior floor slightly elevated to prevent Z-fighting
  const floorMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.wood,
      roughness: 0.65,
      metalness: 0.04,
    })
  );
  const floor = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.7, 0.08, 5.1)), floorMat);
  floor.position.set(0, 0.36, -0.2);
  floor.receiveShadow = true;
  houseGroup.add(floor);

  // Woven rug (partially submerged in mud later)
  const rugMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.rug,
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const rug = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(3.2, 2.2)), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-0.35, 0.415, -0.2);
  rug.receiveShadow = true;
  houseGroup.add(rug);

  // Plaster walls (back wall + left wall + low cutaway rim on right & front)
  const wallMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.plaster,
      roughness: 0.88,
      color: 0xf4eee2,
    })
  );
  const trimMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.72 }));

  // Back wall
  const backWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.9, 3.2, 0.26)), wallMat);
  backWall.position.set(0, 1.92, -2.75);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  houseGroup.add(backWall);

  // Left wall
  const leftWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.26, 3.2, 5.3)), wallMat);
  leftWall.position.set(-3.32, 1.92, -0.2);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  houseGroup.add(leftWall);

  // Partial right cutaway corner stub (shows depth without blocking view)
  const rightStub = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.26, 3.2, 1.35)), wallMat);
  rightStub.position.set(3.32, 1.92, -2.18);
  rightStub.castShadow = true;
  rightStub.receiveShadow = true;
  houseGroup.add(rightStub);

  // Partial front cutaway left wall segment beside doorway
  const frontLeftWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.9, 3.2, 0.24)), wallMat);
  frontLeftWall.position.set(-2.35, 1.92, 2.38);
  frontLeftWall.castShadow = true;
  frontLeftWall.receiveShadow = true;
  houseGroup.add(frontLeftWall);

  // Baseboards
  const backBase = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.7, 0.22, 0.08)), trimMat);
  backBase.position.set(0, 0.5, -2.59);
  houseGroup.add(backBase);

  const leftBase = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.08, 0.22, 5.05)), trimMat);
  leftBase.position.set(-3.16, 0.5, -0.2);
  houseGroup.add(leftBase);

  // Interior flood watermark stain (becomes clearer after waters recede)
  const stainMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c422a,
      transparent: true,
      opacity: 0.72,
      roughness: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const backStain = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(6.55, 0.96)), stainMat);
  backStain.position.set(0, 0.88, -2.605);
  houseGroup.add(backStain);

  const leftStain = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(5.05, 0.96)), stainMat);
  leftStain.rotation.y = Math.PI / 2;
  leftStain.position.set(-3.175, 0.88, -0.2);
  houseGroup.add(leftStain);

  // Door frame next to porch
  const doorPostL = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 2.2, 0.28)), trimMat);
  doorPostL.position.set(-1.38, 1.48, 2.38);
  houseGroup.add(doorPostL);
  const doorPostR = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 2.2, 0.28)), trimMat);
  doorPostR.position.set(-0.22, 1.48, 2.38);
  houseGroup.add(doorPostR);
  const doorHeader = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.3, 0.16, 0.28)), trimMat);
  doorHeader.position.set(-0.8, 2.52, 2.38);
  houseGroup.add(doorHeader);
  // Partially swung-open wooden door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.32, 0.4, 2.32);
  doorPivot.rotation.y = 0.85;
  const doorLeaf = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.04, 2.04, 0.08)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7b4f32, roughness: 0.68 }))
  );
  doorLeaf.position.set(0.52, 1.02, 0);
  const knob = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.06, 10, 10)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xd4a948, metalness: 0.9, roughness: 0.2 }))
  );
  knob.position.set(0.92, 0.95, 0.07);
  doorPivot.add(doorLeaf, knob);
  houseGroup.add(doorPivot);

  // Back wall window with glowing exterior sky pane
  const winGroup = new THREE.Group();
  winGroup.position.set(1.55, 2.05, -2.6);
  const winGlassMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xaed0ee,
      emissive: 0x7fb3d8,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.3,
    })
  );
  const winGlass = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(1.45, 1.15)), winGlassMat);
  winGroup.add(winGlass);
  const frameBarH = ctx.registerGeo(new THREE.BoxGeometry(1.62, 0.1, 0.12));
  const frameBarV = ctx.registerGeo(new THREE.BoxGeometry(0.1, 1.25, 0.12));
  const fTop = new THREE.Mesh(frameBarH, trimMat);
  fTop.position.y = 0.6;
  const fBot = new THREE.Mesh(frameBarH, trimMat);
  fBot.position.y = -0.6;
  const fL = new THREE.Mesh(frameBarV, trimMat);
  fL.position.x = -0.76;
  const fR = new THREE.Mesh(frameBarV, trimMat);
  fR.position.x = 0.76;
  const fMidV = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.05, 1.15, 0.08)), trimMat);
  const fMidH = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.45, 0.05, 0.08)), trimMat);
  winGroup.add(fTop, fBot, fL, fR, fMidV, fMidH);
  houseGroup.add(winGroup);

  // Framed painting on back wall
  const artFrame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.18, 0.82, 0.08)), trimMat);
  artFrame.position.set(-1.35, 2.25, -2.59);
  const artCanvas = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(1.0, 0.64)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x6b8f9e, roughness: 0.75 }))
  );
  artCanvas.position.set(-1.35, 2.25, -2.54);
  houseGroup.add(artFrame, artCanvas);

  // Front Porch deck + steps + corner post
  const porch = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.2, 0.26, 1.45)), floorMat);
  porch.position.set(-1.3, 0.15, 3.18);
  porch.receiveShadow = true;
  porch.castShadow = true;
  houseGroup.add(porch);

  const step1 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.6, 0.14, 0.52)), foundationMat);
  step1.position.set(-0.8, 0.07, 4.12);
  step1.receiveShadow = true;
  houseGroup.add(step1);

  const porchPost = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.18, 3.15, 0.18)), trimMat);
  porchPost.position.set(0.65, 1.82, 3.72);
  porchPost.castShadow = true;
  houseGroup.add(porchPost);

  const porchBeam = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(4.2, 0.18, 0.22)), trimMat);
  porchBeam.position.set(-1.3, 3.35, 3.72);
  houseGroup.add(porchBeam);

  // --- ROOF GROUP (cutaway gabled terracotta roof perched at back/left so room stays wide open) ---
  const roofGroup = new THREE.Group();
  houseGroup.add(roofGroup);

  const roofMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.roofTile,
      roughness: 0.76,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  // Back slope full
  const backSlope = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(8.1, 0.18, 3.65)), roofMat);
  backSlope.position.set(0, 4.18, -1.78);
  backSlope.rotation.x = -0.46;
  backSlope.castShadow = true;
  backSlope.receiveShadow = true;
  roofGroup.add(backSlope);

  // Left-side partial front slope overhang so it looks architecturally complete from 3/4 view
  const frontLeftSlope = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.7, 0.18, 3.25)), roofMat);
  frontLeftSlope.position.set(-2.65, 4.24, 1.15);
  frontLeftSlope.rotation.x = 0.46;
  frontLeftSlope.castShadow = true;
  roofGroup.add(frontLeftSlope);

  // Ridge beam
  const ridge = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(8.2, 0.24, 0.24)), trimMat);
  ridge.position.set(0, 4.92, -0.2);
  roofGroup.add(ridge);

  // Gable triangle on left wall
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.75, 0);
  gableShape.lineTo(2.75, 0);
  gableShape.lineTo(0, 1.48);
  gableShape.closePath();
  const gableGeo = ctx.registerGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.24, bevelEnabled: false }));
  const leftGable = new THREE.Mesh(gableGeo, wallMat);
  leftGable.rotation.y = Math.PI / 2;
  leftGable.position.set(-3.44, 3.45, -0.2);
  roofGroup.add(leftGable);

  // Brick chimney
  const chimney = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.8, 1.9, 0.8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.brick, roughness: 0.9 }))
  );
  chimney.position.set(-2.2, 5.15, -1.9);
  chimney.castShadow = true;
  roofGroup.add(chimney);

  ctx.tagVocab(roofGroup, 'roof');
  ctx.tagVocab(backWall, 'house');
  ctx.tagVocab(leftWall, 'house');
  ctx.tagVocab(frontLeftWall, 'house');
  ctx.tagVocab(rightStub, 'house');

  // --- FURNITURE (composite groups, sitting flush on floor y = 0.4) ---
  // Sofa
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-1.35, 0.4, -1.55);
  const fabricMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x456078, roughness: 0.88 }));
  const pillowMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc9a67a, roughness: 0.82 }));
  const sofaLegGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.2, 8));
  [
    [-1.08, -0.35],
    [1.08, -0.35],
    [-1.08, 0.35],
    [1.08, 0.35],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(sofaLegGeo, trimMat);
    leg.position.set(lx, 0.1, lz);
    sofaGroup.add(leg);
  });
  const sofaBase = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.45, 0.32, 0.94)), fabricMat);
  sofaBase.position.y = 0.34;
  sofaGroup.add(sofaBase);
  const sofaBack = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.45, 0.72, 0.26)), fabricMat);
  sofaBack.position.set(0, 0.76, -0.34);
  sofaGroup.add(sofaBack);
  [-1.12, 1.12].forEach((ax) => {
    const arm = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.22, 0.48, 0.94)), fabricMat);
    arm.position.set(ax, 0.56, 0);
    sofaGroup.add(arm);
  });
  [-0.5, 0.5].forEach((cx) => {
    const cushion = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.96, 0.18, 0.72)), fabricMat);
    cushion.position.set(cx, 0.57, 0.08);
    sofaGroup.add(cushion);
  });
  const p1 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.36, 0.34, 0.14)), pillowMat);
  p1.position.set(-0.78, 0.82, -0.14);
  p1.rotation.set(-0.18, 0.22, 0.12);
  sofaGroup.add(p1);
  const p2 = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.36, 0.34, 0.14)), pillowMat);
  p2.position.set(0.78, 0.82, -0.14);
  p2.rotation.set(-0.15, -0.2, -0.08);
  sofaGroup.add(p2);
  ctx.enableShadows(sofaGroup, true, true);
  houseGroup.add(sofaGroup);
  ctx.tagVocab(sofaGroup, 'sofa');

  // Wooden dining/work table
  const tableGroup = new THREE.Group();
  tableGroup.position.set(1.55, 0.4, -0.55);
  const tableWoodMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x9c6e45, roughness: 0.56 }));
  const tTop = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.75, 0.1, 1.05)), tableWoodMat);
  tTop.position.y = 0.86;
  tableGroup.add(tTop);
  const tLegGeo = ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.84, 0.1));
  [
    [-0.76, -0.4],
    [0.76, -0.4],
    [-0.76, 0.4],
    [0.76, 0.4],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tLegGeo, tableWoodMat);
    leg.position.set(lx, 0.42, lz);
    tableGroup.add(leg);
  });
  // Ceramic vase + stack of books on table
  const vase = new THREE.Mesh(
    ctx.registerGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.08, 0),
          new THREE.Vector2(0.14, 0.14),
          new THREE.Vector2(0.11, 0.28),
          new THREE.Vector2(0.06, 0.36),
          new THREE.Vector2(0.08, 0.41),
        ],
        12
      )
    ),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xded6c5, roughness: 0.35 }))
  );
  vase.position.set(-0.35, 0.91, -0.1);
  tableGroup.add(vase);
  const book = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.32, 0.08, 0.24)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x8d4436, roughness: 0.8 }))
  );
  book.position.set(0.32, 0.95, 0.12);
  book.rotation.y = 0.35;
  tableGroup.add(book);
  ctx.enableShadows(tableGroup, true, true);
  houseGroup.add(tableGroup);
  ctx.tagVocab(tableGroup, 'table');

  // Small chair that tilts gently during/after the flood
  const chairGroup = new THREE.Group();
  chairGroup.position.set(1.45, 0.4, 0.65);
  const chairSeat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.56, 0.07, 0.56)), tableWoodMat);
  chairSeat.position.y = 0.5;
  const chairBack = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.56, 0.56, 0.07)), tableWoodMat);
  chairBack.position.set(0, 0.8, 0.25);
  chairGroup.add(chairSeat, chairBack);
  const cLegGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.03, 0.5, 6));
  [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(cLegGeo, tableWoodMat);
    leg.position.set(lx, 0.25, lz);
    chairGroup.add(leg);
  });
  ctx.enableShadows(chairGroup, true, true);
  houseGroup.add(chairGroup);

  // Stacked sandbags outside porch
  const sandbagsGroup = new THREE.Group();
  sandbagsGroup.position.set(-0.2, 0, 4.55);
  const bagMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc2ab7d, roughness: 0.94 }));
  const bagGeo = ctx.registerGeo(new THREE.CapsuleGeometry(0.18, 0.44, 5, 8));
  const bagSpecs: [number, number, number, number][] = [
    [-1.4, 0.14, 0.0, 0.08],
    [-0.65, 0.14, 0.04, -0.05],
    [0.65, 0.14, -0.02, 0.06],
    [1.4, 0.14, 0.05, -0.08],
    [-1.02, 0.36, 0.02, -0.04],
    [1.02, 0.36, 0.02, 0.04],
  ];
  bagSpecs.forEach(([bx, by, bz, ry]) => {
    const bag = new THREE.Mesh(bagGeo, bagMat);
    bag.rotation.z = Math.PI / 2;
    bag.rotation.y = ry;
    bag.scale.set(0.75, 1.0, 1.0);
    bag.position.set(bx, by, bz);
    sandbagsGroup.add(bag);
  });
  ctx.enableShadows(sandbagsGroup, true, true);
  root.add(sandbagsGroup);
  ctx.tagVocab(sandbagsGroup, 'sandbags');

  // Floating / stranded wooden crate
  const crateGroup = new THREE.Group();
  const crateMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0xc9a882, roughness: 0.8 }));
  const crateBox = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.86, 0.72, 0.86)), crateMat);
  crateBox.position.y = 0.36;
  crateGroup.add(crateBox);
  const slatGeo = ctx.registerGeo(new THREE.BoxGeometry(0.92, 0.1, 0.92));
  [0.12, 0.6].forEach((sy) => {
    const slat = new THREE.Mesh(slatGeo, trimMat);
    slat.position.y = sy;
    crateGroup.add(slat);
  });
  crateGroup.position.set(3.25, 0, 3.65);
  ctx.enableShadows(crateGroup, true, true);
  root.add(crateGroup);
  ctx.tagVocab(crateGroup, 'crate');

  // Trees around the yard
  const trees: THREE.Group[] = [];
  const treeSpecs: [number, number, number, number][] = [
    [-6.6, -2.5, 1.25, 0x4b7040],
    [-7.8, 3.8, 1.05, 0x5c7c48],
    [6.8, -3.4, 1.32, 0x436939],
    [8.2, 2.2, 1.0, 0x537645],
    [-3.2, -7.8, 1.38, 0x486d3e],
    [3.8, -8.4, 1.18, 0x597a4b],
  ];
  treeSpecs.forEach(([tx, tz, sc, col]) => {
    const t = buildLeafyTree(ctx, sc, col);
    t.position.set(tx, 0, tz);
    root.add(t);
    trees.push(t);
  });

  // Low garden fence on left flank
  const fenceMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xbda98e, roughness: 0.86 }));
  const fenceRailGeo = ctx.registerGeo(new THREE.BoxGeometry(0.1, 0.08, 4.6));
  const fencePostGeo = ctx.registerGeo(new THREE.BoxGeometry(0.14, 0.95, 0.14));
  const fRail1 = new THREE.Mesh(fenceRailGeo, fenceMat);
  fRail1.position.set(-5.2, 0.35, 3.0);
  const fRail2 = new THREE.Mesh(fenceRailGeo, fenceMat);
  fRail2.position.set(-5.2, 0.72, 3.0);
  root.add(fRail1, fRail2);
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(fencePostGeo, fenceMat);
    p.position.set(-5.2, 0.47, 0.9 + i * 1.4);
    p.castShadow = true;
    root.add(p);
  }

  // --- MUD LAYER (inside house & spilling onto porch/yard) ---
  const mudGroup = new THREE.Group();
  root.add(mudGroup);

  const mudMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      map: ctx.textures.mud,
      color: 0x624732,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })
  );

  // Undulating thick mud carpet filling the living room floor
  const mudFloorGeo = ctx.registerGeo(new THREE.PlaneGeometry(6.55, 4.95, 24, 18));
  mudFloorGeo.rotateX(-Math.PI / 2);
  const mudAttr = mudFloorGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < mudAttr.count; i++) {
    const x = mudAttr.getX(i);
    const z = mudAttr.getZ(i);
    const wave =
      Math.sin(x * 1.3 + z * 0.9) * 0.045 +
      Math.cos(x * 2.1 - z * 1.7) * 0.03 +
      Math.sin(x * 0.7) * 0.04;
    mudAttr.setY(i, 0.1 + wave);
  }
  mudFloorGeo.computeVertexNormals();
  const mudFloor = new THREE.Mesh(mudFloorGeo, mudMat);
  mudFloor.position.set(0, 0.41, -0.2);
  mudFloor.receiveShadow = true;
  mudGroup.add(mudFloor);

  // Organic mud mounds clustered around doorway, corners, and beneath furniture
  const moundGeo = ctx.registerGeo(new THREE.SphereGeometry(1, 14, 10));
  const mounds: [number, number, number, number, number][] = [
    [-0.9, 0.45, 1.5, 1.4, 0.28],
    [0.85, 0.45, 1.25, 1.55, 0.26],
    [2.15, 0.45, 1.65, 1.25, 0.3],
    [-2.05, 0.45, 0.25, 1.2, 0.26],
    [0.2, 0.44, -0.8, 1.35, 0.22],
    [-1.1, 0.26, 3.2, 1.2, 0.16],
    [1.4, 0.04, 3.4, 1.6, 0.18],
    [2.9, 0.04, 3.2, 1.9, 0.18],
  ];
  mounds.forEach(([mx, my, mz, sx, sy]) => {
    const m = new THREE.Mesh(moundGeo, mudMat);
    m.position.set(mx, my, mz);
    m.scale.set(sx, sy, sx * 0.78);
    m.receiveShadow = true;
    mudGroup.add(m);
  });

  // Glossy wet mud puddles for realistic post-flood reflection
  const puddleMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2c20,
      roughness: 0.06,
      metalness: 0.45,
      transparent: true,
      opacity: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const puddleGeo = ctx.registerGeo(new THREE.CircleGeometry(1, 20));
  puddleGeo.rotateX(-Math.PI / 2);
  [
    [0.15, 0.54, 0.75, 0.95],
    [-1.2, 0.53, 0.35, 0.65],
    [1.8, 0.53, 0.3, 0.72],
  ].forEach(([px, py, pz, r]) => {
    const p = new THREE.Mesh(puddleGeo, puddleMat);
    p.position.set(px, py, pz);
    p.scale.set(r * 1.25, 1, r * 0.82);
    mudGroup.add(p);
  });
  ctx.tagVocab(mudGroup, 'mud');

  // --- ANIMATED FLOOD WATERS (recedes smoothly with timeline progress!) ---
  const waterGeo = ctx.registerGeo(new THREE.PlaneGeometry(78, 78, 36, 36));
  waterGeo.rotateX(-Math.PI / 2);
  const waterBasePos = (waterGeo.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;
  const waterMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6f5a40,
      roughness: 0.16,
      metalness: 0.18,
      clearcoat: 0.8,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.82,
      bumpMap: ctx.textures.waterNormalLike,
      bumpScale: 0.06,
    })
  );
  const floodWater = new THREE.Mesh(waterGeo, waterMat);
  floodWater.position.y = 0.6;
  floodWater.receiveShadow = true;
  root.add(floodWater);
  ctx.tagVocab(floodWater, 'flood_waters');

  // Rain streaks (visible during storm phase)
  const rainCount = 260;
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 26;
    const ry = Math.random() * 14;
    const rz = (Math.random() - 0.5) * 26;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.12;
    rainPositions[i * 6 + 4] = ry - 0.85;
    rainPositions[i * 6 + 5] = rz;
  }
  const rainGeo = ctx.registerGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = ctx.registerMat(
    new THREE.LineBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.45,
    })
  );
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  root.add(rainLines);

  // Drifting sky clouds
  const cloudsGroup = new THREE.Group();
  root.add(cloudsGroup);
  const cloudMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.95, metalness: 0 })
  );
  const cloudGeo = ctx.registerGeo(new THREE.DodecahedronGeometry(1, 1));
  const clouds: THREE.Group[] = [];
  [
    [-8, 9.8, -9, 1.3],
    [6, 10.6, -12, 1.5],
    [10, 9.4, 2, 1.1],
  ].forEach(([cx, cy, cz, sc]) => {
    const cg = new THREE.Group();
    [
      [0, 0, 0, 1.2],
      [-1.1, -0.2, 0.2, 0.85],
      [1.15, -0.15, -0.1, 0.9],
      [0.35, 0.45, 0.1, 0.72],
    ].forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.position.set(px * sc, py * sc, pz * sc);
      m.scale.set(r * sc * 1.2, r * sc * 0.68, r * sc * 0.9);
      cg.add(m);
    });
    cg.position.set(cx, cy, cz);
    cloudsGroup.add(cg);
    clouds.push(cg);
  });

  // Update loop driven smoothly by timeline progress (0 -> 1)
  const update = (progress: number, elapsed: number, delta: number) => {
    const recedeT = smoothRange(progress, 0.22, 0.78);
    const mudReveal = smoothRange(progress, 0.34, 0.76);
    const stormFade = 1 - smoothRange(progress, 0.18, 0.56);

    // Water height: high flood inside living room (1.38) -> recedes down past porch (-0.08)
    const targetWaterY = THREE.MathUtils.lerp(1.38, -0.06, recedeT);
    floodWater.position.y = targetWaterY;
    floodWater.visible = targetWaterY > -0.15;

    // Gentle wave ripple on water vertices
    const wAttr = waterGeo.attributes.position as THREE.BufferAttribute;
    const waveAmp = THREE.MathUtils.lerp(0.085, 0.025, recedeT);
    for (let i = 0; i < wAttr.count; i++) {
      const bx = waterBasePos[i * 3];
      const bz = waterBasePos[i * 3 + 2];
      wAttr.setY(
        i,
        Math.sin(bx * 0.48 + elapsed * 1.8) * waveAmp +
          Math.cos(bz * 0.42 + elapsed * 1.3) * waveAmp * 0.7
      );
    }
    wAttr.needsUpdate = true;
    ctx.textures.waterNormalLike.offset.x = (elapsed * 0.045) % 1;
    ctx.textures.waterNormalLike.offset.y = (elapsed * 0.025) % 1;

    // Mud rises/thickens subtly as water exposes it
    mudGroup.scale.y = THREE.MathUtils.lerp(0.32, 1.0, mudReveal);
    mudGroup.position.y = THREE.MathUtils.lerp(-0.18, 0.0, mudReveal);
    stainMat.opacity = THREE.MathUtils.lerp(0.25, 0.76, recedeT);

    // Wooden crate floats when water is high, then strands tilted in mud
    const crateWaterFloat = Math.max(0, targetWaterY - 0.14);
    crateGroup.position.y = crateWaterFloat + (crateWaterFloat > 0.08 ? Math.sin(elapsed * 2.2) * 0.045 : 0);
    crateGroup.position.x = THREE.MathUtils.lerp(2.75, 3.3, recedeT);
    crateGroup.rotation.y = THREE.MathUtils.lerp(0.4 + Math.sin(elapsed * 0.9) * 0.08, 0.28, recedeT);
    crateGroup.rotation.z = THREE.MathUtils.lerp(Math.sin(elapsed * 1.6) * 0.06, -0.09, recedeT);

    // Chair tilts slightly from flood current
    chairGroup.rotation.z = THREE.MathUtils.lerp(0.0, -0.14, smoothRange(progress, 0.15, 0.65));
    chairGroup.rotation.y = THREE.MathUtils.lerp(-0.25, 0.42, recedeT);

    // Trees sway gently in storm wind
    const swayAmp = THREE.MathUtils.lerp(0.015, 0.065, stormFade);
    trees.forEach((tree, i) => {
      tree.rotation.z = Math.sin(elapsed * 1.7 + i * 1.2) * swayAmp;
    });

    // Rain falling animation
    rainLines.visible = stormFade > 0.02;
    if (rainLines.visible) {
      rainMat.opacity = stormFade * 0.48;
      const rAttr = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rainCount; i++) {
        let yTop = rAttr.getY(i * 2) - delta * 18;
        if (yTop < 0.2) yTop = 13.5;
        rAttr.setY(i * 2, yTop);
        rAttr.setY(i * 2 + 1, yTop - 0.85);
      }
      rAttr.needsUpdate = true;
    }

    // Atmosphere & lighting transitions from stormy slate to clearing amber post-rain sun
    _tempColor.copy(_stormBg).lerp(_clearBg, 1 - stormFade);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    fog.color.copy(_tempColor);
    sunLight.color.copy(_stormSun).lerp(_clearSun, 1 - stormFade);
    sunLight.intensity = THREE.MathUtils.lerp(1.35, 2.2, 1 - stormFade);

    cloudMat.color.setHex(0xffffff).lerp(new THREE.Color('#6b7a8c'), stormFade * 0.58);
    clouds.forEach((cg, i) => {
      cg.position.x += delta * (0.28 + i * 0.08);
      if (cg.position.x > 16) cg.position.x = -16;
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
