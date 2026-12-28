import * as THREE from 'three';
import {
  BuiltScenarioScene,
  buildCompositeCar,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

export function buildBridgeScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#9bb2c5', 0.015);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#9bb2c5');

  const hemi = new THREE.HemisphereLight('#c8dff2', '#4c544b', 0.85);
  root.add(hemi);

  const sunLight = new THREE.DirectionalLight('#ffecd2', 2.0);
  sunLight.position.set(14, 18, 12);
  if (!ctx.isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 48;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  root.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#a8c8e8', 0.6);
  rimLight.position.set(-12, 8, -10);
  root.add(rimLight);

  // Extended terrain carved with a river gorge along X = 0
  const terrainGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 48, 40));
  terrainGeo.rotateX(-Math.PI / 2);
  const tAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tAttr.count; i++) {
    const x = tAttr.getX(i);
    const z = tAttr.getZ(i);
    const riverDist = Math.abs(x + Math.sin(z * 0.09) * 1.1);
    const bank = smoothRange(riverDist, 3.8, 6.2);
    const hill = Math.abs(z) > 6 ? smoothRange(Math.abs(z), 6, 28) * 2.2 : 0;
    const h = -0.7 + bank * 2.6 + hill;
    tAttr.setY(i, h);
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrainGeo,
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        map: ctx.textures.grass,
        color: 0x7c8f6b,
        roughness: 0.94,
      })
    )
  );
  terrain.receiveShadow = true;
  root.add(terrain);

  // Flowing river water in the gorge
  const riverGeo = ctx.registerGeo(new THREE.PlaneGeometry(12, 110, 10, 24));
  riverGeo.rotateX(-Math.PI / 2);
  const riverMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2c667a,
      roughness: 0.14,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      bumpMap: ctx.textures.waterNormalLike,
      bumpScale: 0.05,
    })
  );
  const river = new THREE.Mesh(riverGeo, riverMat);
  river.position.set(0, 0.0, 0);
  river.receiveShadow = true;
  root.add(river);
  ctx.tagVocab(river, 'river');

  // Trees framing the two river banks
  [
    [-8.5, -5.2, 1.2],
    [-10.2, 4.8, 1.05],
    [8.2, -5.6, 1.15],
    [11.4, -4.6, 1.3],
    [10.2, 5.2, 1.08],
    [-7.4, 5.5, 1.18],
  ].forEach(([tx, tz, sc]) => {
    const t = buildLeafyTree(ctx, sc, 0x4b7444);
    t.position.set(tx, 1.9, tz);
    root.add(t);
  });

  // Approach highways on both sides of the gorge
  const roadMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.asphalt, roughness: 0.88 }));
  const stripeMat = ctx.registerMat(new THREE.MeshBasicMaterial({ color: 0xf1d06c }));
  const buildApproach = (xCenter: number, len: number) => {
    const r = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(len, 0.14, 3.6)), roadMat);
    r.position.set(xCenter, 1.95, 0);
    r.receiveShadow = true;
    root.add(r);
    for (let dx = -len / 2 + 1; dx < len / 2 - 0.5; dx += 2.2) {
      const dash = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(1.1, 0.12)), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(xCenter + dx, 2.035, 0);
      root.add(dash);
    }
  };
  buildApproach(-16.5, 22);
  buildApproach(16.5, 22);

  // Concrete bridge abutments & river piers
  const concreteMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.88 }));
  const abutmentGeo = ctx.registerGeo(new THREE.BoxGeometry(2.0, 3.2, 4.2));
  [-5.6, 5.6].forEach((ax) => {
    const ab = new THREE.Mesh(abutmentGeo, concreteMat);
    ab.position.set(ax, 0.65, 0);
    ab.castShadow = true;
    ab.receiveShadow = true;
    root.add(ab);
  });

  // Steel truss bridge group (two halves pivot and slump into the river on collapse!)
  const bridgeGroup = new THREE.Group();
  root.add(bridgeGroup);
  const steelMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0x48627a, metalness: 0.72, roughness: 0.34 })
  );

  const buildHalfSpan = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 4.8, 1.95, 0);

    const len = 4.9;
    const xOff = -side * (len / 2);

    const deck = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(len, 0.22, 3.6)), roadMat);
    deck.position.set(xOff, 0, 0);
    pivot.add(deck);

    // Side steel beams + vertical posts + diagonal truss struts
    [-1.72, 1.72].forEach((zSide) => {
      const bottomChord = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(len, 0.2, 0.16)), steelMat);
      bottomChord.position.set(xOff, 0.14, zSide);
      pivot.add(bottomChord);

      const topChord = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(len * 0.9, 0.16, 0.16)), steelMat);
      topChord.position.set(xOff, 1.55, zSide);
      pivot.add(topChord);

      for (let i = 0; i < 3; i++) {
        const px = -side * (0.4 + i * 1.9);
        const post = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.14, 1.48, 0.14)), steelMat);
        post.position.set(px, 0.85, zSide);
        pivot.add(post);

        if (i < 2) {
          const diag = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(2.35, 0.11, 0.11)), steelMat);
          diag.position.set(-side * (1.35 + i * 1.9), 0.85, zSide);
          diag.rotation.z = side * (i % 2 === 0 ? 0.66 : -0.66);
          pivot.add(diag);
        }
      }
    });

    // Overhead cross-braces
    [-side * 1.5, -side * 3.6].forEach((bx) => {
      const cross = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.16, 0.14, 3.55)), steelMat);
      cross.position.set(bx, 1.55, 0);
      pivot.add(cross);
    });

    ctx.enableShadows(pivot, true, true);
    bridgeGroup.add(pivot);
    return pivot;
  };

  const leftSpan = buildHalfSpan(-1);
  const rightSpan = buildHalfSpan(1);
  ctx.tagVocab(bridgeGroup, 'bridge');

  // Splash ripple ring at water surface where span hits river
  const splashMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  const splashRing = new THREE.Mesh(ctx.registerGeo(new THREE.RingGeometry(0.8, 1.65, 24)), splashMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.position.set(0, 0.06, 0);
  root.add(splashRing);

  // Hazard barricade + traffic cones on right approach
  const barrierGroup = new THREE.Group();
  barrierGroup.position.set(4.5, 2.02, 0);
  const bBoard = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.16, 0.42, 3.1)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.hazardStripe, roughness: 0.55 }))
  );
  bBoard.position.y = 0.7;
  const bLegMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }));
  [-1.2, 1.2].forEach((lz) => {
    const leg = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.12, 0.9, 0.12)), bLegMat);
    leg.position.set(0, 0.45, lz);
    barrierGroup.add(leg);
  });
  const warnLightMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.8 })
  );
  const warnLamp = new THREE.Mesh(ctx.registerGeo(new THREE.SphereGeometry(0.14, 10, 10)), warnLightMat);
  warnLamp.position.set(0, 1.02, 0);
  barrierGroup.add(bBoard, warnLamp);
  // Cones
  const coneMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 }));
  const coneGeo = ctx.registerGeo(new THREE.ConeGeometry(0.16, 0.44, 10));
  [-0.9, 0, 0.9].forEach((cz) => {
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(0.65, 0.22, cz);
    barrierGroup.add(cone);
  });
  ctx.enableShadows(barrierGroup, true, true);
  root.add(barrierGroup);
  ctx.tagVocab(barrierGroup, 'barrier');

  // --- TRAFFIC QUEUE (composite cars + delivery truck) ---
  const carsGroup = new THREE.Group();
  root.add(carsGroup);
  const vehicleSpecs: { color: number; isTruck?: boolean; laneZ: number; stopX: number; startX: number }[] = [
    { color: 0xc94a3d, laneZ: -0.78, stopX: 6.4, startX: 1.0 },
    { color: 0x3b6e8c, laneZ: 0.82, stopX: 7.4, startX: 3.4 },
    { color: 0xd9a13a, laneZ: -0.78, stopX: 9.2, startX: 6.8 },
    { color: 0x4b7454, isTruck: true, laneZ: 0.82, stopX: 10.9, startX: 9.2 },
    { color: 0x5c6670, laneZ: -0.78, stopX: 12.1, startX: 11.4 },
    { color: 0xe8edf2, laneZ: 0.82, stopX: 14.2, startX: 13.6 },
  ];
  const vehicles = vehicleSpecs.map((spec) => {
    const built = buildCompositeCar(ctx, spec.color, spec.isTruck);
    built.group.position.set(spec.stopX, 2.02, spec.laneZ);
    carsGroup.add(built.group);
    if (spec.isTruck) {
      ctx.tagVocab(built.group, 'truck');
    } else {
      ctx.tagVocab(built.group, 'cars');
    }
    return { ...built, spec };
  });

  const update = (progress: number, elapsed: number) => {
    const collapseT = smoothRange(progress, 0.25, 0.56);
    const jamT = smoothRange(progress, 0.34, 0.88);
    const tremor = progress > 0.2 && progress < 0.3 ? Math.sin(elapsed * 55) * 0.05 : 0;

    // River ripple scroll
    ctx.textures.waterNormalLike.offset.y = (elapsed * 0.09) % 1;

    // Two halves pivot downward into the river gorge
    leftSpan.rotation.z = -collapseT * 0.58 + tremor;
    rightSpan.rotation.z = collapseT * 0.64 - tremor;

    // Splash ripple expands at collapse moment
    const splashPhase = THREE.MathUtils.clamp((progress - 0.42) / 0.28, 0, 1);
    splashRing.visible = splashPhase > 0 && splashPhase < 1;
    if (splashRing.visible) {
      const sc = 0.6 + splashPhase * 3.4;
      splashRing.scale.set(sc, sc, 1);
      splashMat.opacity = (1 - splashPhase) * 0.72;
    }

    // Hazard barrier rises into position once bridge collapses
    barrierGroup.visible = collapseT > 0.15;
    barrierGroup.position.y = THREE.MathUtils.lerp(1.2, 2.02, smoothRange(progress, 0.45, 0.65));
    warnLightMat.emissiveIntensity = Math.sin(elapsed * 9) > 0 ? 2.8 : 0.25;

    // Traffic queues up with bright red brake lights
    vehicles.forEach(({ group, brakeMat, spec }, idx) => {
      if (progress < 0.25) {
        // Flowing freely before collapse
        const flow = ((elapsed * 1.4 + idx * 3.4) % 24) - 10;
        group.position.x = -flow;
        brakeMat.emissiveIntensity = 0.12;
      } else {
        // Smoothly gather bumper-to-bumper behind the hazard barrier
        group.position.x = THREE.MathUtils.lerp(spec.stopX + 2.6, spec.stopX, jamT);
        brakeMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 2.6, jamT);
      }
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
