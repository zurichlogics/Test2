// Reads every 1D and 2D code off the main thread.
importScripts('zx.js');
let ready;
const OPT = { tryHarder: true, maxNumberOfSymbols: 12, textMode: 'Plain' };
const shape = x => ({ text: x.text, format: x.format === 'PDF417' && x.symbology === 'CompactPDF417' ? 'PDF417' : x.format, bytes: x.bytes && new Uint8Array(x.bytes), position: JSON.parse(JSON.stringify(x.position || null)) });
async function read(img, more) {
  let r = await ZXingWASM.readBarcodes(img, { ...OPT, ...more });
  // Plain text keeps line breaks and separators intact; product labels (GS1) are the one case that wants the "(01)..." form
  if (r.some(x => x.contentType === 'GS1')) { const h = await ZXingWASM.readBarcodes(img, { ...OPT, ...more, textMode: 'HRI' }); if (h.length === r.length) r = h.map((x, i) => x.contentType === 'GS1' ? x : r[i]); }
  return r.filter(x => x.isValid !== false && x.format && x.format !== 'None').map(shape);
}

/* Long stacked codes (PDF417 on licences and boarding passes) must lie straight for the reader.
   So: find areas full of fine edges, measure their direction, and cut them out upright and enlarged. */
function areas(g, W, H) {
  const S = Math.max(1, Math.round(Math.max(W, H) / 420)), w = Math.floor(W / S), h = Math.floor(H / S), E = new Float32Array(w * h), XX = new Float32Array(w * h), YY = new Float32Array(w * h), XY = new Float32Array(w * h);
  for (let y = 1; y < H - 1; y += S > 2 ? 2 : 1) { const cy = Math.min(h - 1, y / S | 0) * w; for (let x = 1; x < W - 1; x++) { const p = y * W + x, a = g[p + 1] - g[p - 1], b = g[p + W] - g[p - W], c = cy + Math.min(w - 1, x / S | 0), m = a * a + b * b; if (m < 500) continue; E[c] += Math.min(m, 9000); XX[c] += a * a; YY[c] += b * b; XY[c] += a * b; } }
  // smooth, then keep what is clearly busier than the rest
  const R = 5, I = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += E[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
  const B = new Float32Array(w * h); let top = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), y0 = Math.max(0, y - 3), y1 = Math.min(h, y + 4), v = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0)); B[y * w + x] = v; if (v > top) top = v; }
  const seen = new Uint8Array(w * h), out = [], st = [], T = top * .38;
  for (let i = 0; i < w * h; i++) { if (seen[i] || B[i] < T) continue; st.push(i); seen[i] = 1; const px = []; let xx = 0, yy = 0, xy = 0;
    while (st.length) { const p = st.pop(), x = p % w, y = p / w | 0; px.push(x, y); xx += XX[p]; yy += YY[p]; xy += XY[p]; if (x && !seen[p - 1] && B[p - 1] >= T) { seen[p - 1] = 1; st.push(p - 1); } if (x < w - 1 && !seen[p + 1] && B[p + 1] >= T) { seen[p + 1] = 1; st.push(p + 1); } if (y && !seen[p - w] && B[p - w] >= T) { seen[p - w] = 1; st.push(p - w); } if (y < h - 1 && !seen[p + w] && B[p + w] >= T) { seen[p + w] = 1; st.push(p + w); } }
    const n = px.length / 2; if (n < 220) continue;
    let mx = 0, my = 0, a = 0, b = 0, c = 0; for (let k = 0; k < px.length; k += 2) { mx += px[k]; my += px[k + 1]; } mx /= n; my /= n; for (let k = 0; k < px.length; k += 2) { const u = px[k] - mx, v = px[k + 1] - my; a += u * u; b += v * v; c += u * v; }
    const byShape = .5 * Math.atan2(2 * c, a - b), long = Math.sqrt((a + b + Math.hypot(a - b, 2 * c)) / Math.max(1e-6, a + b - Math.hypot(a - b, 2 * c))), byEdges = .5 * Math.atan2(2 * xy, xx - yy); // edges across the bars point along the rows
    const near = (p, q) => Math.abs(Math.atan2(Math.sin(2 * (p - q)), Math.cos(2 * (p - q)))) / 2, angles = long > 1.5 ? [byShape] : [byEdges]; if (long > 1.5 && near(byShape, byEdges) > .02 && near(byShape, byEdges) < .5) angles.push(byEdges);
    out.push({ n, angles, px, mx, my, S });
  }
  return out.sort((p, q) => q.n - p.n).slice(0, 3);
}
function upright(g, W, H, A, t) {
  const c = Math.cos(t), s = Math.sin(t); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let k = 0; k < A.px.length; k += 2) { const x = A.px[k] - A.mx, y = A.px[k + 1] - A.my, u = x * c + y * s, v = y * c - x * s; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
  const pad = 7, w = (u1 - u0 + 2 * pad) * A.S, h = (v1 - v0 + 2 * pad) * A.S, k = Math.max(1, Math.min(3, 1700 / w)), OW = Math.round(w * k), OH = Math.round(h * k); if (OW * OH > 4e6 || OW < 60 || OH < 20) return null;
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, X = (A.mx + cu * c - cv * s + .5) * A.S, Y = (A.my + cu * s + cv * c + .5) * A.S, d = new Uint8ClampedArray(OW * OH * 4).fill(255);
  for (let y = 0, i = 0; y < OH; y++) { const dy = (y + .5 - OH / 2) / k; for (let x = 0; x < OW; x++, i += 4) { const dx = (x + .5 - OW / 2) / k, fx = X + dx * c - dy * s - .5, fy = Y + dx * s + dy * c - .5; if (fx < 0 || fy < 0 || fx >= W - 1 || fy >= H - 1) continue; const a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, p = b * W + a; d[i] = d[i + 1] = d[i + 2] = (g[p] * (1 - u) + g[p + 1] * u) * (1 - v) + (g[p + W] * (1 - u) + g[p + W + 1] * u) * v; } }
  const back = q => ({ x: X + ((q.x - OW / 2) * c - (q.y - OH / 2) * s) / k, y: Y + ((q.x - OW / 2) * s + (q.y - OH / 2) * c) / k });
  return { img: new ImageData(d, OW, OH), back };
}
async function dense(img) {
  const { data, width: W, height: H } = img, g = new Uint8Array(W * H); for (let i = 0, p = 0; i < g.length; i++, p += 4) g[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
  for (const A of areas(g, W, H)) for (const t of A.angles) for (const extra of [0, .02, -.02]) {
    const U = upright(g, W, H, A, t + extra); if (!U) break;
    const r = await read(U.img, { formats: ['PDF417', 'MicroPDF417'].slice(0, 1), tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 2 });
    if (r.length) { for (const x of r) if (x.position) for (const k of ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']) x.position[k] = U.back(x.position[k]); return r; }
  }
  return [];
}
onmessage = async ({ data: d }) => {
  if (d.wasm) { ready = ZXingWASM.prepareZXingModule({ overrides: { wasmBinary: d.wasm }, fireImmediately: true }); await ready; return postMessage({ ready: true }); }
  try {
    await ready; const img = new ImageData(new Uint8ClampedArray(d.buf), d.w, d.h);
    let r = d.mode === 'dense' ? await dense(img) : await read(img); if (d.mode === 'dense' && !r.length) r = await read(img); /* codes wider than the screen */ if (d.mode === 'all' && !r.some(x => x.format === 'PDF417')) r = r.concat(await dense(img));
    postMessage({ id: d.id, value: r });
  } catch (e) { postMessage({ id: d.id, error: String(e && e.message || e) }); }
};
