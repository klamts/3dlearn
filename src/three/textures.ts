import * as THREE from 'three';

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  plaster: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  mud: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  waterNormalLike: THREE.CanvasTexture;
  rug: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Warm interior plaster wall texture
  const [pCanvas, pCtx] = createCanvas(256);
  pCtx.fillStyle = '#e7dfd2';
  pCtx.fillRect(0, 0, 256, 256);
  const pr = seededRand(11);
  for (let i = 0; i < 2400; i++) {
    const x = pr() * 256;
    const y = pr() * 256;
    const a = 0.02 + pr() * 0.05;
    pCtx.fillStyle = pr() > 0.5 ? `rgba(180,164,142,${a})` : `rgba(255,250,240,${a})`;
    pCtx.fillRect(x, y, 2 + pr() * 4, 2 + pr() * 4);
  }
  const plaster = track(finalizeTexture(pCanvas, maxAnisotropy, 2, 1, true));

  // 2. Wood planks texture
  const [wCanvas, wCtx] = createCanvas(256);
  wCtx.fillStyle = '#8b6240';
  wCtx.fillRect(0, 0, 256, 256);
  const wr = seededRand(23);
  const plankCount = 8;
  const plankH = 256 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const shade = 115 + Math.floor(wr() * 34);
    wCtx.fillStyle = `rgb(${shade + 18}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.45)})`;
    wCtx.fillRect(0, y, 256, plankH - 1.5);
    // wood grain lines
    for (let g = 0; g < 16; g++) {
      wCtx.strokeStyle = `rgba(60,35,18,${0.08 + wr() * 0.14})`;
      wCtx.lineWidth = 1;
      wCtx.beginPath();
      const gy = y + wr() * plankH;
      wCtx.moveTo(0, gy);
      wCtx.bezierCurveTo(85, gy + (wr() - 0.5) * 6, 170, gy + (wr() - 0.5) * 6, 256, gy);
      wCtx.stroke();
    }
    wCtx.fillStyle = 'rgba(42,26,14,0.45)';
    wCtx.fillRect(0, y + plankH - 1.5, 256, 1.5);
  }
  const wood = track(finalizeTexture(wCanvas, maxAnisotropy, 2, 2, true));

  // 3. Terracotta roof tiles
  const [rCanvas, rCtx] = createCanvas(256);
  rCtx.fillStyle = '#7e3b2a';
  rCtx.fillRect(0, 0, 256, 256);
  const rr = seededRand(37);
  const rows = 8;
  const cols = 8;
  const cellW = 256 / cols;
  const cellH = 256 / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const offsetX = row % 2 === 0 ? 0 : cellW * 0.5;
      const x = (col * cellW + offsetX) % 256;
      const y = row * cellH;
      const baseR = 148 + Math.floor(rr() * 28);
      const baseG = 66 + Math.floor(rr() * 18);
      const baseB = 46 + Math.floor(rr() * 14);
      const grad = rCtx.createLinearGradient(x, y, x, y + cellH);
      grad.addColorStop(0, `rgb(${baseR + 18}, ${baseG + 12}, ${baseB + 8})`);
      grad.addColorStop(0.8, `rgb(${baseR}, ${baseG}, ${baseB})`);
      grad.addColorStop(1, `rgb(${baseR - 36}, ${baseG - 22}, ${baseB - 16})`);
      rCtx.fillStyle = grad;
      rCtx.beginPath();
      rCtx.roundRect(x + 1, y, cellW - 2, cellH - 1, [0, 0, 8, 8]);
      rCtx.fill();
      if (x + cellW > 256) {
        rCtx.beginPath();
        rCtx.roundRect(x - 256 + 1, y, cellW - 2, cellH - 1, [0, 0, 8, 8]);
        rCtx.fill();
      }
    }
  }
  const roofTile = track(finalizeTexture(rCanvas, maxAnisotropy, 3, 2, true));

  // 4. Wet organic mud texture
  const [mCanvas, mCtx] = createCanvas(256);
  mCtx.fillStyle = '#4a3524';
  mCtx.fillRect(0, 0, 256, 256);
  const mr = seededRand(53);
  for (let i = 0; i < 420; i++) {
    const x = mr() * 256;
    const y = mr() * 256;
    const rad = 6 + mr() * 26;
    const dark = mr() > 0.4;
    const grad = mCtx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, dark ? 'rgba(54,37,24,0.55)' : 'rgba(104,76,50,0.45)');
    grad.addColorStop(1, 'rgba(74,53,36,0)');
    mCtx.fillStyle = grad;
    mCtx.beginPath();
    mCtx.arc(x, y, rad, 0, Math.PI * 2);
    mCtx.fill();
  }
  for (let i = 0; i < 900; i++) {
    const x = mr() * 256;
    const y = mr() * 256;
    mCtx.fillStyle = mr() > 0.5 ? 'rgba(130,104,78,0.22)' : 'rgba(30,20,12,0.25)';
    mCtx.fillRect(x, y, 2, 2);
  }
  const mud = track(finalizeTexture(mCanvas, maxAnisotropy, 2, 2, true));

  // 5. Countryside grass texture
  const [gCanvas, gCtx] = createCanvas(256);
  gCtx.fillStyle = '#536d45';
  gCtx.fillRect(0, 0, 256, 256);
  const gr = seededRand(71);
  for (let i = 0; i < 1800; i++) {
    const x = gr() * 256;
    const y = gr() * 256;
    const shade = gr();
    if (shade < 0.35) gCtx.fillStyle = 'rgba(62,84,48,0.35)';
    else if (shade < 0.75) gCtx.fillStyle = 'rgba(98,128,74,0.3)';
    else gCtx.fillStyle = 'rgba(128,148,88,0.24)';
    gCtx.fillRect(x, y, 2 + gr() * 3, 2 + gr() * 4);
  }
  const grass = track(finalizeTexture(gCanvas, maxAnisotropy, 6, 6, true));

  // 6. Brick wall / fireplace texture
  const [bCanvas, bCtx] = createCanvas(256);
  bCtx.fillStyle = '#9c9286';
  bCtx.fillRect(0, 0, 256, 256);
  const br = seededRand(89);
  const bRows = 12;
  const bCols = 5;
  const bw = 256 / bCols;
  const bh = 256 / bRows;
  for (let r = 0; r < bRows; r++) {
    const ox = r % 2 === 0 ? 0 : bw * 0.5;
    for (let c = -1; c <= bCols; c++) {
      const x = c * bw + ox;
      const y = r * bh;
      const rrC = 135 + Math.floor(br() * 38);
      const ggC = 72 + Math.floor(br() * 24);
      const bbC = 58 + Math.floor(br() * 20);
      bCtx.fillStyle = `rgb(${rrC},${ggC},${bbC})`;
      bCtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }
  const brick = track(finalizeTexture(bCanvas, maxAnisotropy, 2, 2, true));

  // 7. Asphalt road texture
  const [aCanvas, aCtx] = createCanvas(256);
  aCtx.fillStyle = '#3a3f46';
  aCtx.fillRect(0, 0, 256, 256);
  const ar = seededRand(103);
  for (let i = 0; i < 3200; i++) {
    const x = ar() * 256;
    const y = ar() * 256;
    const v = 42 + Math.floor(ar() * 38);
    aCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    aCtx.fillRect(x, y, 2, 2);
  }
  const asphalt = track(finalizeTexture(aCanvas, maxAnisotropy, 4, 1, true));

  // 8. Hazard barricade stripe
  const [hCanvas, hCtx] = createCanvas(256);
  hCtx.fillStyle = '#f5f2eb';
  hCtx.fillRect(0, 0, 256, 256);
  hCtx.fillStyle = '#dc2626';
  for (let i = -256; i < 512; i += 64) {
    hCtx.beginPath();
    hCtx.moveTo(i, 0);
    hCtx.lineTo(i + 32, 0);
    hCtx.lineTo(i - 96, 256);
    hCtx.lineTo(i - 128, 256);
    hCtx.closePath();
    hCtx.fill();
  }
  const hazardStripe = track(finalizeTexture(hCanvas, maxAnisotropy, 1, 1, true));

  // 9. Subtle water ripple bump map (linear)
  const [wnCanvas, wnCtx] = createCanvas(256);
  wnCtx.fillStyle = '#808080';
  wnCtx.fillRect(0, 0, 256, 256);
  const wnr = seededRand(131);
  for (let i = 0; i < 200; i++) {
    const x = wnr() * 256;
    const y = wnr() * 256;
    const rx = 18 + wnr() * 44;
    const ry = 6 + wnr() * 14;
    const g = wnCtx.createRadialGradient(x, y, 0, x, y, rx);
    const bright = wnr() > 0.5;
    g.addColorStop(0, bright ? 'rgba(220,220,220,0.28)' : 'rgba(40,40,40,0.28)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    wnCtx.save();
    wnCtx.translate(x, y);
    wnCtx.scale(1, ry / rx);
    wnCtx.translate(-x, -y);
    wnCtx.fillStyle = g;
    wnCtx.beginPath();
    wnCtx.arc(x, y, rx, 0, Math.PI * 2);
    wnCtx.fill();
    wnCtx.restore();
  }
  const waterNormalLike = track(finalizeTexture(wnCanvas, maxAnisotropy, 4, 4, false));

  // 10. Woven living room rug
  const [rgCanvas, rgCtx] = createCanvas(256);
  rgCtx.fillStyle = '#9b4a3c';
  rgCtx.fillRect(0, 0, 256, 256);
  rgCtx.strokeStyle = '#e5cfad';
  rgCtx.lineWidth = 10;
  rgCtx.strokeRect(16, 16, 224, 224);
  rgCtx.strokeStyle = '#384654';
  rgCtx.lineWidth = 4;
  rgCtx.strokeRect(34, 34, 188, 188);
  // center diamond motif
  rgCtx.fillStyle = '#d4b288';
  rgCtx.beginPath();
  rgCtx.moveTo(128, 74);
  rgCtx.lineTo(182, 128);
  rgCtx.lineTo(128, 182);
  rgCtx.lineTo(74, 128);
  rgCtx.closePath();
  rgCtx.fill();
  rgCtx.fillStyle = '#2f3d4c';
  rgCtx.beginPath();
  rgCtx.moveTo(128, 96);
  rgCtx.lineTo(160, 128);
  rgCtx.lineTo(128, 160);
  rgCtx.lineTo(96, 128);
  rgCtx.closePath();
  rgCtx.fill();
  const rug = track(finalizeTexture(rgCanvas, maxAnisotropy, 1, 1, true));

  // 11. Soft radial contact shadow
  const [csCanvas, csCtx] = createCanvas(128);
  const csGrad = csCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.6)');
  csGrad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(finalizeTexture(csCanvas, maxAnisotropy, 1, 1, true));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    plaster,
    wood,
    roofTile,
    mud,
    grass,
    brick,
    asphalt,
    hazardStripe,
    waterNormalLike,
    rug,
    contactShadow,
    dispose: () => {
      for (const t of created) t.dispose();
    },
  };
}
