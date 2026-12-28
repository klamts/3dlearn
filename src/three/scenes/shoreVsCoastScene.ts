import * as THREE from 'three';
import {
  addContactShadow,
  BuiltScenarioScene,
  buildLeafyTree,
  SceneBuildContext,
  smoothRange,
} from '../helpers';

/** Renders a crisp high-resolution 3D label sprite using CanvasTexture */
function makeLabelSprite(
  ctx: SceneBuildContext,
  localTextures: THREE.CanvasTexture[],
  title: string,
  subtitleVi: string,
  accentHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const g = canvas.getContext('2d');
  if (g) {
    // Clean matte obsidian rounded plate
    g.fillStyle = 'rgba(13, 18, 28, 0.90)';
    g.strokeStyle = accentHex;
    g.lineWidth = 6;
    const r = 24;
    const x = 14;
    const y = 14;
    const w = 484;
    const h = 112;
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

    // Accent dot
    g.fillStyle = accentHex;
    g.beginPath();
    g.arc(54, 70, 12, 0, Math.PI * 2);
    g.fill();

    // Word (EN)
    g.fillStyle = '#f8fafc';
    g.font = 'bold 46px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(title, 82, 54);

    // Concise Vietnamese gloss
    g.fillStyle = '#cbd5e1';
    g.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(subtitleVi, 82, 98);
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
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.45, 1.0, 1);
  sprite.renderOrder = 20;
  ctx.interactiveMeshes.push(sprite);
  return sprite;
}

/** Winding coastline curve Z(x) separating land (z < curve) from sea (z > curve) */
function coastlineZ(x: number): number {
  return Math.sin(x * 0.28) * 1.9 + Math.cos(x * 0.56 + 0.6) * 0.65;
}

export function buildShoreVsCoastScene(ctx: SceneBuildContext): BuiltScenarioScene {
  const root = new THREE.Group();
  const localTextures: THREE.CanvasTexture[] = [];
  ctx.scene.add(root);

  const fog = new THREE.FogExp2('#8ec5e6', 0.011);
  ctx.scene.fog = fog;
  ctx.scene.background = new THREE.Color('#8ec5e6');

  const hemi = new THREE.HemisphereLight('#e4f3ff', '#5d7a55', 0.95);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#fff4d8', 2.15);
  sun.position.set(-10, 17, 12);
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

  const fill = new THREE.DirectionalLight('#b4d8f5', 0.6);
  fill.position.set(12, 8, -10);
  root.add(fill);

  // --- OCEAN BASE (Open Sea on +Z side) ---
  const waterGeo = ctx.registerGeo(new THREE.PlaneGeometry(110, 110, 28, 28));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = ctx.registerMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e739e,
      roughness: 0.18,
      metalness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })
  );
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.receiveShadow = true;
  root.add(water);
  ctx.tagVocab(water, 'waves');

  // --- SCULPTED TERRAIN FOLLOWING THE WINDING COASTLINE ---
  const landGeo = ctx.registerGeo(new THREE.PlaneGeometry(34, 24, 68, 48));
  landGeo.rotateX(-Math.PI / 2);
  const lPos = landGeo.attributes.position as THREE.BufferAttribute;
  const lCol = new Float32Array(lPos.count * 3);
  const cSand = new THREE.Color('#e0c48c');
  const cWetSand = new THREE.Color('#c2a169');
  const cGrass = new THREE.Color('#5a8f4c');
  const cHill = new THREE.Color('#44733d');
  const cTmp = new THREE.Color();

  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const z = lPos.getZ(i) - 4.2; // shift land mostly toward -Z
    const cz = coastlineZ(x);
    const distInland = cz - z; // > 0 on land, < 0 under sea

    let y = -0.8;
    if (distInland > -2.0) {
      if (distInland < 0) {
        y = (distInland / 2.0) * 0.45; // gentle seabed sloping up
        cTmp.copy(cWetSand);
      } else if (distInland < 1.8) {
        y = 0.05 + (distInland / 1.8) * 0.42; // SHORE: narrow sandy strip
        cTmp.copy(cWetSand).lerp(cSand, distInland / 1.8);
      } else {
        // COAST: broad green hills rising inland
        const inlandT = smoothRange(distInland, 1.8, 9.5);
        const ridge = Math.sin(x * 0.36 + 1.0) * 0.55 + Math.cos(z * 0.38) * 0.45;
        y = 0.47 + inlandT * 2.5 + Math.max(0, ridge) * inlandT * 0.85;
        cTmp.copy(cSand).lerp(cGrass, smoothRange(distInland, 1.8, 3.2)).lerp(cHill, inlandT * 0.65);
      }
    } else {
      cTmp.copy(cWetSand);
    }

    lPos.setZ(i, z);
    lPos.setY(i, y);
    lCol[i * 3] = cTmp.r;
    lCol[i * 3 + 1] = cTmp.g;
    lCol[i * 3 + 2] = cTmp.b;
  }
  landGeo.setAttribute('color', new THREE.BufferAttribute(lCol, 3));
  landGeo.computeVertexNormals();
  const landMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
  );
  const landMesh = new THREE.Mesh(landGeo, landMat);
  landMesh.receiveShadow = true;
  root.add(landMesh);
  ctx.tagVocab(landMesh, 'coast');

  // --- ZONE 1: COASTLINE (Glowing golden-orange contour line tracing the exact shape!) ---
  const linePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 52; i++) {
    const x = -14.5 + (i / 52) * 29;
    linePts.push(new THREE.Vector3(x, 0.14, coastlineZ(x)));
  }
  const coastCurve = new THREE.CatmullRomCurve3(linePts);
  const coastlineGroup = new THREE.Group();
  const coastlineTube = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(coastCurve, 72, 0.14, 8, false)),
    ctx.registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xffa733,
        emissive: 0xff7b00,
        emissiveIntensity: 1.15,
        roughness: 0.3,
      })
    )
  );
  coastlineGroup.add(coastlineTube);
  root.add(coastlineGroup);

  const lblCoastline = makeLabelSprite(ctx, localTextures, 'COASTLINE', 'đường bờ biển (hình dạng)', '#ff9f2e');
  lblCoastline.position.set(5.6, 2.2, coastlineZ(5.6));
  root.add(lblCoastline);
  ctx.tagVocab(coastlineGroup, 'coastline');
  ctx.tagVocab(lblCoastline, 'coastline');

  // Animated gentle foam wave ribbon hugging the shoreline
  const foamPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const x = -14 + (i / 48) * 28;
    foamPts.push(new THREE.Vector3(x, 0.06, coastlineZ(x) + 0.55));
  }
  const foamCurve = new THREE.CatmullRomCurve3(foamPts);
  const foamMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0xeff8ff, transparent: true, opacity: 0.72 })
  );
  const foamRibbon = new THREE.Mesh(
    ctx.registerGeo(new THREE.TubeGeometry(foamCurve, 64, 0.16, 6, false)),
    foamMat
  );
  root.add(foamRibbon);

  // --- ZONE 2: COAST (Broad green coastal region: houses, roads, trees) ---
  const coastLabel = makeLabelSprite(ctx, localTextures, 'COAST', 'vùng ven biển rộng lớn', '#34d399');
  coastLabel.position.set(-4.6, 4.15, -5.8);
  root.add(coastLabel);
  ctx.tagVocab(coastLabel, 'coast');

  // Soft green translucent boundary outline showcasing the wide "COAST" land zone
  const coastZoneMat = ctx.registerMat(
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  const coastZone = new THREE.Mesh(ctx.registerGeo(new THREE.PlaneGeometry(11.5, 6.2)), coastZoneMat);
  coastZone.rotation.x = -Math.PI / 2;
  coastZone.position.set(-4.8, 1.55, -6.2);
  coastZone.visible = false; // keep terrain natural; buildings + trees + label read much cleaner!
  root.add(coastZone);

  // Coastal houses & trees along the wide green land region
  const roofMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.roofTile, color: 0xb64b3a, roughness: 0.78 }));
  const houseSpecs: [number, number, number, number][] = [
    [-5.8, -5.6, 1.32, 0xe8e0d2],
    [-3.6, -6.0, 1.44, 0xd8e4ec],
    [-2.0, -5.4, 1.24, 0xf0e6d2],
    [1.8, -6.2, 1.52, 0xe4dcd0],
    [4.2, -5.8, 1.46, 0xdbe6dc],
  ];
  houseSpecs.forEach(([hx, hz, hy, col]) => {
    const h = new THREE.Group();
    h.position.set(hx, hy, hz);
    const body = new THREE.Mesh(
      ctx.registerGeo(new THREE.BoxGeometry(1.1, 0.76, 0.9)),
      ctx.registerMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }))
    );
    body.position.y = 0.38;
    const roof = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.88, 0.54, 4)), roofMat);
    roof.position.y = 1.02;
    roof.rotation.y = Math.PI / 4;
    h.add(body, roof);
    ctx.enableShadows(h, true, true);
    addContactShadow(ctx, h, 1.4, 1.2, 0, 0.02, 0, 0.35);
    root.add(h);
    ctx.tagVocab(h, 'coast');
  });

  // Trees across the wide coastal hills
  [
    [-7.6, 1.5, -5.2, 0.95],
    [-4.6, 1.45, -4.4, 0.86],
    [-0.6, 1.45, -5.8, 0.98],
    [3.0, 1.5, -4.8, 0.9],
    [6.6, 1.65, -5.4, 1.0],
    [-1.8, 1.9, -7.8, 1.1],
    [5.2, 2.0, -7.6, 1.05],
  ].forEach(([tx, ty, tz, sc]) => {
    const t = buildLeafyTree(ctx, sc, 0x41743c);
    t.position.set(tx, ty, tz);
    root.add(t);
  });

  // --- LIGHTHOUSE ON THE ROCKY HEADLAND ---
  const lhGroup = new THREE.Group();
  const lhx = -8.4;
  const lhz = coastlineZ(lhx) - 1.2;
  lhGroup.position.set(lhx, 0.45, lhz);
  const wMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.72 }));
  const rMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xc93b2e, roughness: 0.65 }));
  const b1 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.45, 0.62, 1.2, 14)), wMat);
  b1.position.y = 0.6;
  const b2 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.38, 0.45, 0.8, 14)), rMat);
  b2.position.y = 1.6;
  const b3 = new THREE.Mesh(ctx.registerGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.8, 14)), wMat);
  b3.position.y = 2.4;
  const top = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.38, 0.42, 12)), rMat);
  top.position.y = 3.0;
  lhGroup.add(b1, b2, b3, top);
  ctx.enableShadows(lhGroup, true, true);
  root.add(lhGroup);
  ctx.tagVocab(lhGroup, 'lighthouse');

  // --- HEADLAND ROCKS ---
  const headlandGroup = new THREE.Group();
  const rockMat = ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x7b7f82, roughness: 0.9 }));
  [
    [-8.9, 0.25, coastlineZ(-8.9) - 0.1, 0.95],
    [-7.7, 0.2, coastlineZ(-7.7) + 0.1, 0.72],
    [8.6, 0.25, coastlineZ(8.6) - 0.2, 1.05],
  ].forEach(([rx, ry, rz, sc]) => {
    const r = new THREE.Mesh(ctx.registerGeo(new THREE.DodecahedronGeometry(sc, 0)), rockMat);
    r.position.set(rx, ry, rz);
    r.scale.set(1.2, 0.65, 1.0);
    headlandGroup.add(r);
  });
  ctx.enableShadows(headlandGroup, true, true);
  root.add(headlandGroup);
  ctx.tagVocab(headlandGroup, 'headland');

  // --- ZONE 3: SHORE (Narrow sandy strip right at the water's edge + umbrella & towel!) ---
  const shoreX = -3.8;
  const shoreZ = coastlineZ(shoreX) - 0.78;

  const shoreHighlight = new THREE.Mesh(
    ctx.registerGeo(new THREE.PlaneGeometry(5.2, 1.75)),
    ctx.registerMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  shoreHighlight.rotation.x = -Math.PI / 2;
  shoreHighlight.rotation.z = -0.35;
  shoreHighlight.position.set(shoreX, 0.34, shoreZ);
  root.add(shoreHighlight);

  const lblShore = makeLabelSprite(ctx, localTextures, 'SHORE', 'bờ biển (dải cát sát nước)', '#38bdf8');
  lblShore.position.set(shoreX - 0.4, 2.35, shoreZ + 0.2);
  root.add(lblShore);
  ctx.tagVocab(shoreHighlight, 'shore');
  ctx.tagVocab(lblShore, 'shore');

  // Beach umbrella & striped towel sitting right on the SHORE
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.position.set(shoreX - 0.3, 0.25, shoreZ - 0.15);
  const pole = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4 }))
  );
  pole.position.y = 0.75;
  pole.rotation.z = 0.18;
  const canopy = new THREE.Mesh(
    ctx.registerGeo(new THREE.ConeGeometry(0.85, 0.38, 12)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.65 }))
  );
  canopy.position.set(-0.14, 1.44, 0);
  canopy.rotation.z = 0.18;
  const towel = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(0.75, 0.03, 1.15)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.92 }))
  );
  towel.position.set(0.65, 0.06, 0.1);
  towel.rotation.y = 0.3;
  umbrellaGroup.add(pole, canopy, towel);
  ctx.enableShadows(umbrellaGroup, true, true);
  root.add(umbrellaGroup);
  ctx.tagVocab(umbrellaGroup, 'beach_umbrella');

  // --- ZONE 4: ASHORE (Action! Boat + Sailor moving FROM SEA → ONTO LAND!) ---
  const ashoreX = 1.65;
  const ashoreLandZ = coastlineZ(ashoreX) - 0.95;
  const ashoreSeaZ = coastlineZ(ashoreX) + 5.8;

  const ashoreGroup = new THREE.Group();
  root.add(ashoreGroup);

  // Wooden rowboat gliding ashore
  const boat = new THREE.Group();
  const hullMat = ctx.registerMat(new THREE.MeshStandardMaterial({ map: ctx.textures.wood, color: 0x8d5832, roughness: 0.76 }));
  const hull = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(1.15, 0.42, 2.25)), hullMat);
  hull.position.y = 0.21;
  const bow = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.78, 0.95, 4)), hullMat);
  bow.rotation.order = 'YXZ';
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.02, 1, 0.45);
  bow.position.set(0, 0.23, -1.55);
  const trim = new THREE.Mesh(
    ctx.registerGeo(new THREE.BoxGeometry(1.0, 0.08, 1.85)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 }))
  );
  trim.position.y = 0.42;
  // Tiny sailor stepping out when ashore
  const sailor = new THREE.Group();
  const sBody = new THREE.Mesh(
    ctx.registerGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.56, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 }))
  );
  sBody.position.y = 0.58;
  const sHead = new THREE.Mesh(
    ctx.registerGeo(new THREE.SphereGeometry(0.15, 10, 8)),
    ctx.registerMat(new THREE.MeshStandardMaterial({ color: 0xe8be9b, roughness: 0.7 }))
  );
  sHead.position.y = 1.0;
  sailor.add(sBody, sHead);
  boat.add(hull, bow, trim, sailor);
  ctx.enableShadows(boat, true, true);
  ashoreGroup.add(boat);

  // Glowing coral directional arrow showing motion: Sea → Land ("ASHORE"!)
  const arrowMat = ctx.registerMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 0.95,
      roughness: 0.35,
    })
  );
  const arrowShaft = new THREE.Mesh(ctx.registerGeo(new THREE.BoxGeometry(0.28, 0.1, 3.6)), arrowMat);
  arrowShaft.position.set(ashoreX + 1.45, 0.36, (ashoreLandZ + ashoreSeaZ) * 0.5);
  const arrowTip = new THREE.Mesh(ctx.registerGeo(new THREE.ConeGeometry(0.55, 0.95, 4)), arrowMat);
  arrowTip.rotation.x = -Math.PI / 2;
  arrowTip.position.set(ashoreX + 1.45, 0.36, ashoreLandZ + 0.35);
  ashoreGroup.add(arrowShaft, arrowTip);

  const lblAshore = makeLabelSprite(ctx, localTextures, 'ASHORE →', 'lên bờ (từ nước vào đất)', '#fb7185');
  lblAshore.position.set(ashoreX + 1.65, 2.55, ashoreLandZ + 2.2);
  root.add(lblAshore);
  ctx.tagVocab(ashoreGroup, 'ashore');
  ctx.tagVocab(lblAshore, 'ashore');

  const update = (progress: number, elapsed: number) => {
    // Boat glides smoothly from open sea ASHORE onto the wet sand!
    const comeAshoreT = smoothRange(progress, 0.08, 0.76);
    const stepOutT = smoothRange(progress, 0.72, 1.0);

    const bz = THREE.MathUtils.lerp(ashoreSeaZ, ashoreLandZ, comeAshoreT);
    const by = comeAshoreT > 0.7 ? (comeAshoreT - 0.7) * 0.75 : Math.sin(elapsed * 2.4) * 0.06;
    boat.position.set(ashoreX, Math.max(0, by), bz);
    boat.rotation.x = (1 - comeAshoreT) * Math.sin(elapsed * 1.9) * 0.045 - stepOutT * 0.04;

    // Sailor hops slightly onto the sand once boat is ashore
    sailor.position.set(stepOutT * 0.82, Math.sin(stepOutT * Math.PI) * 0.25, -stepOutT * 1.1);

    // Subtle pulsing coral arrow emphasizing Sea -> Land movement
    const pulse = (elapsed * 1.1) % 1;
    arrowTip.position.z = ashoreLandZ + 1.6 - pulse * 1.5;
    arrowShaft.position.z = (ashoreLandZ + ashoreSeaZ) * 0.5 - pulse * 0.35;

    // Gentle lapping foam tide movement along the shoreline
    foamRibbon.position.z = Math.sin(elapsed * 1.6) * 0.28;
    foamMat.opacity = 0.52 + Math.sin(elapsed * 1.6) * 0.22;

    // Slight gentle highlight pulse on shore label/strip
    lblCoastline.position.y = 2.2 + Math.sin(elapsed * 1.5) * 0.08;
    lblShore.position.y = 2.35 + Math.sin(elapsed * 1.5 + 1.0) * 0.08;
    lblAshore.position.y = 2.55 + Math.sin(elapsed * 1.5 + 2.0) * 0.08;
    coastLabel.position.y = 4.15 + Math.sin(elapsed * 1.5 + 3.0) * 0.08;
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
