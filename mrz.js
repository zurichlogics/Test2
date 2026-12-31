// Finds and reads the machine readable lines of passports, ID cards and licences. Runs in its own worker, so it never waits for plates.
import * as ort from './ort.js';
const SIGNS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<', H = 32;
let net;

// Light, long text lines: groups of dark shapes of one height along a straight (possibly tilted) line
function rows(g, W, HH) {
  const n = W * HH, r = Math.round(W / 42), I = new Uint32Array((W + 1) * (HH + 1)), dark = new Uint8Array(n);
  for (let y = 0; y < HH; y++) { let s = 0; for (let x = 0; x < W; x++) { s += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s; } }
  for (let y = 0; y < HH; y++) { const a = Math.max(0, y - r), b = Math.min(HH, y + r + 1), A = a * (W + 1), B = b * (W + 1); for (let x = 0; x < W; x++) { const c = x > r ? x - r : 0, d = x + r + 1 < W ? x + r + 1 : W, m = (I[B + d] - I[A + d] - I[B + c] + I[A + c]) / ((b - a) * (d - c)); if (g[y * W + x] < m - (m * .13 > 9 ? m * .13 : 9)) dark[y * W + x] = 1; } }
  const st = new Int32Array(n), cs = [], hi = HH * .12;
  for (let i = 0; i < n; i++) { if (dark[i] !== 1) continue; let t = 0, x0 = W, x1 = 0, y0 = HH, y1 = 0, area = 0; st[t++] = i; dark[i] = 2;
    while (t) { const p = st[--t], x = p % W, y = (p - x) / W; area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x && dark[p - 1] === 1) { dark[p - 1] = 2; st[t++] = p - 1; } if (x < W - 1 && dark[p + 1] === 1) { dark[p + 1] = 2; st[t++] = p + 1; } if (y && dark[p - W] === 1) { dark[p - W] = 2; st[t++] = p - W; } if (y < HH - 1 && dark[p + W] === 1) { dark[p + W] = 2; st[t++] = p + W; } }
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (h < 5 || h > hi || w > h * 14 || w < h * .08 || area < w * h * .12) continue; cs.push({ x: x0, y: y0, w, h, cx: x0 + w / 2, cy: y0 + h / 2 }); }
  cs.sort((a, b) => a.x - b.x); const used = new Uint8Array(cs.length), out = [];
  for (let i = 0; i < cs.length; i++) { if (used[i]) continue; const row = [i]; let last = cs[i], cap = last.h, slope = 0;
    for (let j = i + 1; j < cs.length; j++) { const c = cs[j]; if (used[j] || c.x < last.x + last.w * .4) continue; const gap = c.x - last.x - last.w; if (c.x - last.x > cap * 9 + last.w) break; if (gap > 3.2 * cap) continue;
      const want = last.cy + slope * (c.cx - last.cx); if (Math.abs(c.cy - want) > .34 * cap || c.h > cap * 1.5 || c.h < cap * .45) continue;
      row.push(j); if (row.length > 3) { const a = cs[row[Math.max(0, row.length - 14)]]; slope = (c.cy - a.cy) / Math.max(1, c.cx - a.cx); slope = Math.max(-.35, Math.min(.35, slope)); } last = c; cap = cap * .85 + Math.max(c.h, cap * .7) * .15; }
    if (row.length < 6) continue; for (const j of row) used[j] = 1;
    const q = row.map(j => cs[j]), hs = q.map(c => c.h).sort((a, b) => a - b), h = hs[hs.length * .8 | 0], x0 = q[0].x, z = q.at(-1), x1 = z.x + z.w;
    let sx = 0, sy = 0, w = 0; for (const c of q) { sx += c.cx * c.w; sy += c.cy * c.w; w += c.w; } sx /= w; sy /= w; let a = 0, b = 0; for (const c of q) { a += (c.cx - sx) * (c.cy - sy) * c.w; b += (c.cx - sx) ** 2 * c.w; }
    const k = b ? a / b : 0; if ((x1 - x0) / h < 6) continue;
    // Machine lettering has one fixed pitch, ordinary text does not
    const ds = q.slice(1).map((c, i) => c.cx - q[i].cx).filter(d => d > h * .4), md = [...ds].sort((a, b) => a - b)[ds.length >> 1] || 1, even = ds.filter(d => { const t = d / md, k = Math.max(1, Math.round(t)); return Math.abs(t - k) < .17 && k < 5; }).length / Math.max(1, ds.length);
    out.push({ even, x0, x1, h, k, at: x => sy + k * (x - sx), n: row.length, y: sy + k * ((x0 + x1) / 2 - sx) }); }
  // A passport line can fall apart at a stain or a fold: join pieces that continue each other
  out.sort((a, b) => a.x0 - b.x0); for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const p = out[i], q = out[j], gap = q.x0 - p.x1; if (gap < -p.h || gap > p.h * 5 || q.h / p.h > 1.4 || q.h / p.h < .7) continue; const m = (p.x1 + q.x0) / 2; if (Math.abs(p.at(m) - q.at(m)) > p.h * .45) continue; const y0 = p.at(p.x0), y1 = q.at(q.x1), k = (y1 - y0) / (q.x1 - p.x0), x0 = p.x0; out[i] = { even: (p.even * p.n + q.even * q.n) / (p.n + q.n), x0, x1: q.x1, h: Math.max(p.h, q.h), k, at: x => y0 + k * (x - x0), n: p.n + q.n, y: (y0 + y1) / 2 }; out.splice(j, 1); j = i; }
  return out.filter(r => r.n >= 7);
}

async function readRow(g, W, HH, r) {
  const h = r.h * 1.62, x0 = r.x0 - r.h * .35, x1 = r.x1 + r.h * .35, t = Math.atan(r.k), c = Math.cos(t), s = Math.sin(t), len = (x1 - x0) / c, w = Math.max(48, Math.min(720, Math.round(len / r.h * 13.2)));
  const cx = (x0 + x1) / 2, cy = r.at(cx), f = new Float32Array(H * w); let m = 0;
  // average over the source area when shrinking, so thin strokes survive
  const ay = Math.max(1, Math.min(3, Math.round(h / H))), ax = Math.max(1, Math.min(4, Math.round(len / w)));
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { let v = 0; for (let j = 0; j < ay; j++) for (let i = 0; i < ax; i++) { const dx = ((x + (i + .5) / ax) / w - .5) * len, dy = ((y + (j + .5) / ay) / H - .5) * h, fx = Math.max(0, Math.min(W - 1.01, cx + dx * c - dy * s - .5)), fy = Math.max(0, Math.min(HH - 1.01, cy + dx * s + dy * c - .5)), a = fx | 0, b = fy | 0, u = fx - a, q = fy - b, p = b * W + a; v += (g[p] * (1 - u) + g[p + 1] * u) * (1 - q) + (g[p + W] * (1 - u) + g[p + W + 1] * u) * q; } f[y * w + x] = v /= ax * ay * 255; m += v; }
  m /= f.length; let d = 0; for (const v of f) d += (v - m) ** 2; d = Math.sqrt(d / f.length) + .05; for (let i = 0; i < f.length; i++) f[i] = (f[i] - m) / d;
  const o = Object.values(await net.run({ x: new ort.Tensor('float32', f, [1, 1, H, w]) }))[0], C = o.dims[2], T = o.dims[1]; let text = '', ps = [], last = 0;
  for (let i = 0; i < T; i++) { let b = 0, v = -1; for (let k = 0; k < C; k++) { const q = o.data[i * C + k]; if (q > v) { v = q; b = k; } } if (b && b !== last) { text += SIGNS[b - 1]; ps.push(v); } else if (b) ps[ps.length - 1] = Math.max(ps.at(-1), v); last = b; }
  return { text, ps, r };
}

// Fillers in a long run are easy to miscount: bring a line to its fixed length by adjusting its longest run
function fit(l, n) {
  let { text: t, ps } = l, d = n - t.length; if (!d) return l; if (Math.abs(d) > 5 + (n > 40 ? 3 : 0)) return null; const runs = [...t.matchAll(/<{2,}/g)].sort((a, b) => b[0].length - a[0].length || b.index - a.index), q = runs[0]; if (!q) return null;
  if (d > 0) { const at = q.index + q[0].length; return { ...l, text: t.slice(0, at) + '<'.repeat(d) + t.slice(at), ps: [...ps.slice(0, at), ...Array(d).fill(.9), ...ps.slice(at)] }; }
  if (q[0].length + d < 1) return null; return { ...l, text: t.slice(0, q.index) + t.slice(q.index - d), ps: [...ps.slice(0, q.index), ...ps.slice(q.index - d)] };
}

async function look(img) {
  const { data, width: W, height: HH } = img, g = new Uint8Array(W * HH); for (let i = 0, p = 0; i < g.length; i++, p += 4) g[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
  let R = rows(g, W, HH).sort((a, b) => b.n - a.n).slice(0, 12); if (!R.length) return null;
  // Machine readable lines are the longest ones and share edge and size. Take the best partners first.
  const long = R.filter(r => (r.x1 - r.x0) / r.h > 14 && r.n > 11); if (!long.length) return null;
  const score = r => Math.min(50, (r.x1 - r.x0) / r.h) + Math.min(44, r.n) * .6 + r.even * 60 + r.y / HH * 12 + long.filter(q => q !== r && Math.abs(q.x0 - r.x0) < r.h * 3 && Math.abs(q.h / r.h - 1) < .3 && Math.abs(q.y - r.y) < r.h * 6).length * 25;
  const pick = long.map(r => [score(r), r]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(x => x[1]), got = [];
  for (const r of pick) { const l = await readRow(g, W, HH, r); if (l.text.length > 24 && l.text.length < 52 && (/<</.test(l.text) || /^[A-Z0-9<]{28,46}$/.test(l.text)) && l.ps.reduce((a, b) => a + b, 0) / l.ps.length > .8) got.push(l); else if (!got.length && pick.indexOf(r) > 3) return null; if (got.length === 3) break; }
  if (!got.length) return null; got.sort((a, b) => a.r.y - b.r.y);
  const sets = [], near = (a, b) => b.r.y - a.r.y < a.r.h * 4.6 && b.r.y - a.r.y > a.r.h * .9;
  for (let i = 0; i < got.length; i++) { const a = got[i], b = got[i + 1], c = got[i + 2];
    if (b && c && near(a, b) && near(b, c)) { const s = [a, b, c].map(l => fit(l, 30)); if (s.every(Boolean)) sets.push(s); }
    if (b && near(a, b)) for (const n of [44, 36, 30]) { const s = [a, b].map(l => fit(l, n)); if (s.every(Boolean)) sets.push(s); }
    if (!b || i === got.length - 1) { const s = fit(a, 30); if (s) sets.push([s]); } }
  const x0 = Math.min(...got.map(l => l.r.x0)), x1 = Math.max(...got.map(l => l.r.x1)), y0 = Math.min(...got.map(l => l.r.y - l.r.h)), y1 = Math.max(...got.map(l => l.r.y + l.r.h));
  return { sets: sets.map(s => ({ lines: s.map(l => l.text), ps: s.map(l => l.ps) })), box: [x0, y0, x1, y1], raw: got.map(l => l.text) };
}

onmessage = async ({ data: d }) => {
  if (d.type === 'files') { try { ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = d.bytes[0].buffer; net = await ort.InferenceSession.create(d.bytes[1], { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }); await net.run({ x: new ort.Tensor('float32', new Float32Array(H * 400), [1, 1, H, 400]) }); postMessage({ ready: true }); } catch (e) { postMessage({ failed: String(e && e.message || e) }); } return; }
  try { postMessage({ id: d.id, value: await look(d.img) }); } catch (e) { postMessage({ id: d.id, error: String(e && e.message || e) }); }
};
