import * as THREE from 'three';
import { addContactShadow, BuiltScenarioScene, SceneBuildContext, smoothRange } from '../helpers';

const _litBg = new THREE.Color('#273242');
const _darkBg = new THREE.Color('#0c1320');
const _tempColor = new THREE.Color();

export function buildBlackoutScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  ctx.scene.background = new THREE.Color('#161e2c');
  ctx.scene.fog = new THREE.FogExp2('#161e2c', 0.025);

  const hemi = new THREE.HemisphereLight('#8fb0dc', '#3d2f24', 0.45);
  root.add(hemi);

  // Subtle cool moonlight coming from the window
  const moonLight = new THREE.DirectionalLight('#8bb2e8', 0.72);
  moonLight.position.set(-7, 6.5, -5);
  root.add(moonLight);

  // Electric room lights (go out during blackout phase!)
  const ceilingLight = new THREE.PointLight('#ffe6be', 18, 16, 1.5);
  ceilingLight.position.set(0.2, 3.3, 0);
  root.add(ceilingLight);

  const floorLampLight = new THREE.PointLight('#ffdca0', 10, 11, 1.6);
  floorLampLight.position.set(-2.2, 2.1, -1.6);
  root.add(floorLampLight);

  // Floor & cutaway living room shell
  const floorMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.wood, roughness: 0.58 }));
  const floor = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.6, 0.24, 5.6)), floorMat);
  floor.position.set(0, 0.12, -0.2);
  floor.receiveShadow = true;
  root.add(floor);

  const rug = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(3.4, 2.4)),
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        map: ctx.textures.rug,
        roughness: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.25, 0.15);
  rug.receiveShadow = true;
  root.add(rug);

  const wallMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ map: ctx.textures.plaster, color: 0xe7dfd1, roughness: 0.88 })
  );
  const trimMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x4e3727, roughness: 0.7 }));

  const backWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(6.6, 3.6, 0.24)), wallMat);
  backWall.position.set(0, 1.92, -2.9);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.24, 3.6, 5.6)), wallMat);
  leftWall.position.set(-3.2, 1.92, -0.2);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  // Night window on left wall showing moonlit sky
  const winPane = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(1.9, 1.4)),
    ctx.registerMat(
      new THREE.MeshBasicMaterial({ color: 0x263f66 })
    )
  );
  winPane.rotation.y = Math.PI / 2;
  winPane.position.set(-3.06, 2.15, -0.35);
  root.add(winPane);
  const wFrame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.1, 1.56, 2.06)), trimMat);
  wFrame.position.set(-3.08, 2.15, -0.35);
  root.add(wFrame);
  // Subtle crescent moon glow disc outside window
  const moonDisc = new THREE.Mesh(
    ctx.registerGeo(new THREE.CircleGeometry(0.22, 16)),
    ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xe8f1ff }))
  );
  moonDisc.rotation.y = Math.PI / 2;
  moonDisc.position.set(-3.04, 2.48, -0.78);
  root.add(moonDisc);

  // Brick fireplace on back wall
  const fireplaceGroup = new THREE.Group();
  fireplaceGroup.position.set(-0.2, 0.24, -2.45);
  const brickMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.brick, roughness: 0.9 }));
  const fpBody = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.1, 1.7, 0.72)), brickMat);
  fpBody.position.y = 0.85;
  const fpHole = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.05, 0.82, 0.35)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.95 }))
  );
  fpHole.position.set(0, 0.42, 0.22);
  const mantel = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.38, 0.16, 0.88)), trimMat);
  mantel.position.y = 1.76;
  const chimney = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.3, 1.85, 0.56)), brickMat);
  chimney.position.set(0, 2.65, -0.05);
  fireplaceGroup.add(fpBody, fpHole, mantel, chimney);
  ctx.enableShadows(fireplaceGroup, true, true);
  root.add(fireplaceGroup);
  ctx.tagVocab(fireplaceGroup, 'fireplace');

  // Bookshelf packed with colorful books
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(2.1, 0.24, -2.42);
  const sFrame = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.6, 2.5, 0.48)), trimMat);
  sFrame.position.y = 1.25;
  shelfGroup.add(sFrame);
  const bookColors = [0x9e3f35, 0x3f657d, 0x5c7c48, 0xc79948, 0x6b4f6e, 0xd4c8b4];
  for (let row = 0; row < 4; row++) {
    const sy = 0.4 + row * 0.55;
    for (let b = 0; b < 6; b++) {
      const bm = ctx.registerMat(new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.78 }));
      const book = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.16, 0.34 + ((b * 7) % 3) * 0.05, 0.3)), bm);
      book.position.set(-0.56 + b * 0.22, sy + 0.12, 0.14);
      shelfGroup.add(book);
    }
  }
  ctx.enableShadows(shelfGroup, true, true);
  root.add(shelfGroup);
  ctx.tagVocab(shelfGroup, 'bookshelf');

  // Floor lamp next to armchair
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-2.2, 0.24, -1.65);
  const brassMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc9a04c, metalness: 0.9, roughness: 0.24 }));
  const lampBase = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 16)), brassMat);
  lampBase.position.y = 0.04;
  const lampPole = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.04, 1.95, 10)), brassMat);
  lampPole.position.y = 1.02;
  const shadeMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4e8d2,
      emissive: 0xffd28a,
      emissiveIntensity: 0.9,
      roughness: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const shade = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.24, 0.42, 0.54, 16, 1, true)), shadeMat);
  shade.position.y = 2.02;
  lampGroup.add(lampBase, lampPole, shade);
  ctx.enableShadows(lampGroup, true, true);
  root.add(lampGroup);
  ctx.tagVocab(lampGroup, 'floor_lamp');

  // Ceiling pendant shade
  const pendantMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffd27a, emissiveIntensity: 1.2, roughness: 0.3 })
  );
  const pendant = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.24, 14, 12)), pendantMat);
  pendant.position.set(0.2, 3.35, 0);
  const cord = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6)), trimMat);
  cord.position.set(0.2, 3.7, 0);
  root.add(pendant, cord);

  // Cozy armchair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-1.5, 0.24, 0.2);
  chairGroup.rotation.y = 0.65;
  const chairMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x456078, roughness: 0.88 }));
  const seat = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.05, 0.34, 0.96)), chairMat);
  seat.position.y = 0.36;
  const back = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.05, 0.78, 0.26)), chairMat);
  back.position.set(0, 0.78, -0.35);
  [-0.46, 0.46].forEach((ax) => {
    const arm = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.18, 0.44, 0.92)), chairMat);
    arm.position.set(ax, 0.54, 0);
    chairGroup.add(arm);
  });
  chairGroup.add(seat, back);
  ctx.enableShadows(chairGroup, true, true);
  addContactShadow(ctx, chairGroup, 1.5, 1.5, 0, 0, 0, 0.4);
  root.add(chairGroup);
  ctx.tagVocab(chairGroup, 'armchair');

  // Coffee table in center
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0.15, 0.24, 0.22);
  const tableTop = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.75, 0.1, 1.05)), trimMat);
  tableTop.position.y = 0.52;
  tableGroup.add(tableTop);
  const legGeo = ctx.registerGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.5, 8));
  [
    [-0.72, -0.38],
    [0.72, -0.38],
    [-0.72, 0.38],
    [0.72, 0.38],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, trimMat);
    leg.position.set(lx, 0.25, lz);
    tableGroup.add(leg);
  });
  ctx.enableShadows(tableGroup, true, true);
  addContactShadow(ctx, tableGroup, 2.2, 1.4, 0, 0, 0, 0.42);
  root.add(tableGroup);

  // Open storybook on coffee table
  const bookGroup = new THREE.Group();
  bookGroup.position.set(-0.38, 0.81, 0.3);
  bookGroup.rotation.y = 0.25;
  const pageMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.88 }));
  const coverMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7c342b, roughness: 0.72 }));
  const cover = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.68, 0.03, 0.44)), coverMat);
  const leftPage = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.31, 0.03, 0.39)), pageMat);
  leftPage.position.set(-0.155, 0.03, 0);
  leftPage.rotation.z = 0.08;
  const rightPage = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.31, 0.03, 0.39)), pageMat);
  rightPage.position.set(0.155, 0.03, 0);
  rightPage.rotation.z = -0.08;
  bookGroup.add(cover, leftPage, rightPage);
  root.add(bookGroup);
  ctx.tagVocab(bookGroup, 'open_book');

  // --- THREE CANDLES WITH WARM FLICKERING POINT LIGHTS ---
  const candlesGroup = new THREE.Group();
  root.add(candlesGroup);
  const waxMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf5ebd6, roughness: 0.45 }));
  const flameMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  const flameMeshes: THREE.Mesh[] = [];
  const candleLights: THREE.PointLight[] = [];

  const candleSpots: [number, number, number, number][] = [
    [0.24, 0.81, 0.14, 0.38],
    [0.54, 0.81, 0.02, 0.28],
    [-0.2, 2.08, -2.35, 0.32], // mantel candle
  ];
  candleSpots.forEach(([cx, cy, cz, h]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const holder = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 12)), brassMat);
    holder.position.y = 0.02;
    const wax = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.055, 0.06, h, 10)), waxMat);
    wax.position.y = 0.04 + h / 2;
    const flame = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.042, 0.14, 8)), flameMat);
    flame.position.y = 0.04 + h + 0.08;
    cg.add(holder, wax, flame);
    candlesGroup.add(cg);
    flameMeshes.push(flame);

    const pt = new THREE.PointLight('#ffaa48', 0, 9.5, 1.6);
    pt.position.set(cx, cy + h + 0.22, cz);
    root.add(pt);
    candleLights.push(pt);
  });
  ctx.tagVocab(candlesGroup, 'candles');

  const update = (progress: number, elapsed: number) => {
    // Power goes out sharply between 0.30 and 0.42 (with a quick realistic flicker)
    let powerOn = 1;
    if (progress > 0.28 && progress < 0.44) {
      powerOn = Math.sin(progress * 110) > 0.15 ? 0.8 : 0.05;
    } else if (progress >= 0.44) {
      powerOn = 0;
    }

    ceilingLight.intensity = 18 * powerOn;
    floorLampLight.intensity = 10 * powerOn;
    shadeMat.emissiveIntensity = 0.9 * powerOn;
    pendantMat.emissiveIntensity = 1.2 * powerOn;
    hemi.intensity = THREE.MathUtils.lerp(0.18, 0.52, powerOn);

    // Candles softly ignite after power outage
    const candleLit = smoothRange(progress, 0.54, 0.72);
    flameMeshes.forEach((fm, i) => {
      fm.visible = candleLit > 0.05;
      const flick = 0.85 + Math.sin(elapsed * 11 + i * 2.1) * 0.15;
      fm.scale.set(candleLit * flick, candleLit * (0.9 + Math.sin(elapsed * 16 + i) * 0.16), candleLit * flick);
    });
    candleLights.forEach((pt, i) => {
      const flick = 0.88 + Math.sin(elapsed * 10 + i * 1.9) * 0.12;
      pt.intensity = candleLit * (i === 2 ? 4.5 : 6.2) * flick;
    });

    // Background subtly deepens to moody blue-black when power goes out
    _tempColor.copy(_darkBg).lerp(_litBg, powerOn);
    (ctx.scene.background as THREE.Color).copy(_tempColor);
    if (ctx.scene.fog) ctx.scene.fog.color.copy(_tempColor);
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
