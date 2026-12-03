import * as THREE from 'three';

/**
 * Generates high-density triangulated Space Grotesk 700 mesh geometry and
 * surface vertex particles directly from the exact rendered "Ezhaar Shariff" glyphs.
 * Supports crisp 2-line stacking on mobile viewports (< 640px).
 */
export async function buildTypographyGeometries({
  text = 'Ezhaar Shariff',
  twoLine = false,
  cols = 230,
  rows = 54,
  particleTarget = 16000
} = {}) {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const cw = twoLine ? 680 : 1024;
  const ch = twoLine ? 310 : 220;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (twoLine) {
    const parts = text.split(' ');
    const line1 = parts[0] || text;
    const line2 = parts.slice(1).join(' ') || '';
    ctx.font = '700 132px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(line1, cw / 2, ch * 0.30);
    if (line2) {
      ctx.fillText(line2, cw / 2, ch * 0.72);
    }
  } else {
    ctx.font = '700 132px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(text, cw / 2, ch / 2 + 4);
  }

  const imgData = ctx.getImageData(0, 0, cw, ch).data;

  const sampleAlpha = (u, v) => {
    const px = Math.min(cw - 1, Math.max(0, Math.round(u * (cw - 1))));
    const py = Math.min(ch - 1, Math.max(0, Math.round((1 - v) * (ch - 1))));
    return imgData[(py * cw + px) * 4 + 3] / 255;
  };

  const sampleEdge = (u, v) => {
    const du = 2 / cw;
    const dv = 2 / ch;
    const aC = sampleAlpha(u, v);
    const aX = Math.abs(sampleAlpha(u + du, v) - sampleAlpha(u - du, v));
    const aY = Math.abs(sampleAlpha(u, v + dv) - sampleAlpha(u, v - dv));
    return Math.min(1, (aX + aY) * 1.4 + (aC > 0.2 && aC < 0.85 ? 0.5 : 0));
  };

  const triUvs = [];
  const triBary = [];
  const triSeeds = [];
  const triEdges = [];

  for (let r = 0; r < rows; r++) {
    const v0 = r / rows;
    const v1 = (r + 1) / rows;
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols;
      const u1 = (c + 1) / cols;

      const jitter = (ix, iy) => {
        const s = Math.sin(ix * 12.9898 + iy * 78.233) * 43758.5453;
        return ((s - Math.floor(s)) - 0.5) * 0.1;
      };

      const p00 = [u0 + jitter(c, r) / cols, v0 + jitter(r, c) / rows];
      const p10 = [u1 + jitter(c + 1, r) / cols, v0 + jitter(r, c + 1) / rows];
      const p01 = [u0 + jitter(c, r + 1) / cols, v1 + jitter(r + 1, c) / rows];
      const p11 = [u1 + jitter(c + 1, r + 1) / cols, v1 + jitter(r + 1, c + 1) / rows];

      const triangles = [
        [p00, p10, p11],
        [p00, p11, p01]
      ];

      for (let t = 0; t < 2; t++) {
        const tri = triangles[t];
        const cu = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
        const cv = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;

        if (sampleAlpha(cu, cv) < 0.45) continue;

        const seed = Math.abs(Math.sin(cu * 91.7 + cv * 37.3) * 19341.21) % 1;
        const baryCoords = [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1]
        ];

        for (let k = 0; k < 3; k++) {
          const [tu, tv] = tri[k];
          triUvs.push(tu, tv);
          triBary.push(baryCoords[k][0], baryCoords[k][1], baryCoords[k][2]);
          triSeeds.push(seed);
          triEdges.push(sampleEdge(tu, tv));
        }
      }
    }
  }

  const vertCount = triUvs.length / 2;
  const meshPos = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    meshPos[i * 3] = triUvs[i * 2] - 0.5;
    meshPos[i * 3 + 1] = triUvs[i * 2 + 1] - 0.5;
    meshPos[i * 3 + 2] = 0;
  }

  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute('position', new THREE.BufferAttribute(meshPos, 3));
  meshGeo.setAttribute('aGlyphUv', new THREE.BufferAttribute(new Float32Array(triUvs), 2));
  meshGeo.setAttribute('aBarycentric', new THREE.BufferAttribute(new Float32Array(triBary), 3));
  meshGeo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(triSeeds), 1));
  meshGeo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(triEdges), 1));

  const ptUvs = [];
  const ptSeeds = [];
  const ptEdges = [];

  for (let py = 0; py < ch; py += 2) {
    for (let px = 0; px < cw; px += 2) {
      const a = imgData[(py * cw + px) * 4 + 3] / 255;
      if (a < 0.25) continue;

      const u = px / (cw - 1);
      const v = 1 - py / (ch - 1);
      const edge = sampleEdge(u, v);
      const s = Math.abs(Math.sin(px * 12.9898 + py * 78.233) * 43758.5453) % 1;

      if (s > 0.58 + edge * 0.42) continue;
      ptUvs.push(u, v);
      ptSeeds.push(s);
      ptEdges.push(edge);
      if (ptSeeds.length >= particleTarget) break;
    }
    if (ptSeeds.length >= particleTarget) break;
  }

  const pCount = ptSeeds.length;
  const ptPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    ptPos[i * 3] = ptUvs[i * 2] - 0.5;
    ptPos[i * 3 + 1] = ptUvs[i * 2 + 1] - 0.5;
    ptPos[i * 3 + 2] = 0;
  }

  const particlesGeo = new THREE.BufferGeometry();
  particlesGeo.setAttribute('position', new THREE.BufferAttribute(ptPos, 3));
  particlesGeo.setAttribute('aGlyphUv', new THREE.BufferAttribute(new Float32Array(ptUvs), 2));
  particlesGeo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(ptSeeds), 1));
  particlesGeo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(ptEdges), 1));

  return { meshGeo, particlesGeo, aspectRatio: cw / ch, twoLine };
}
