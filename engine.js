// Runs the four models off the main thread. Nothing here talks to a server.
import * as ort from './ort.js';

const CHARS = "'路208-7>:],田大13名水相日州!分藏世古多新青和小学会室宇|;云九本H部松成./*三所横高前富波54陕柏(吉子玉都南北领手旭形6)模京牧su宁鄂群[9品川SYFDA甘P神静浜警T沪晋口@八台岐山河使鲁屋金根浦%\"城取苏r谷=沼媛立歌q福澳石敷?香土桂王足Jl千良摩&挂佐x春黑港zet仙森b秋<L鹿wih辽+尾泉IBN^_M筑赣盛湘奈贵}札~Z野冀熊蒙越Co岩皖阜Ef闽\\豫Uapyng渝粤幌函QOk浙津$cvWRGdKX琼m茨`V#崎{j阪島葉豊館馬長愛張の橋見徳鳥倉賀帯 ";
const PLATE = 384;
const CAPS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<'].map(c => CHARS.indexOf(c) + 1);
let find, read, tfind, tread;

// The page downloads the files and hands them over.
const files = new Promise(ok => { self.gotFiles = ok; });
async function boot() {
  const bytes = await files;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = bytes[0].buffer;
  const make = b => ort.InferenceSession.create(b, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  find = await make(bytes[1]);
  read = await make(bytes[2]);
  tfind = await make(bytes[3]);
  tread = await make(bytes[4]);
  postMessage({ type: 'ready' });
}

// Bilinear resample of a box of an RGBA image. put(i, r, g, b) stores a pixel.
function sample(img, x0, y0, x1, y1, W, H, put) {
  const { data, width: w, height: h } = img;
  const sx = (x1 - x0) / W, sy = (y1 - y0) / H;
  for (let y = 0, i = 0; y < H; y++) {
    const fy = Math.min(h - 1, Math.max(0, y0 + (y + .5) * sy - .5));
    const ya = fy | 0, yb = Math.min(h - 1, ya + 1), v = fy - ya;
    for (let x = 0; x < W; x++, i++) {
      const fx = Math.min(w - 1, Math.max(0, x0 + (x + .5) * sx - .5));
      const xa = fx | 0, xb = Math.min(w - 1, xa + 1), u = fx - xa;
      const a = (ya * w + xa) * 4, b = (ya * w + xb) * 4, c = (yb * w + xa) * 4, d = (yb * w + xb) * 4;
      const k0 = (1 - u) * (1 - v), k1 = u * (1 - v), k2 = (1 - u) * v, k3 = u * v;
      put(i,
        data[a] * k0 + data[b] * k1 + data[c] * k2 + data[d] * k3,
        data[a + 1] * k0 + data[b + 1] * k1 + data[c + 1] * k2 + data[d + 1] * k3,
        data[a + 2] * k0 + data[b + 2] * k1 + data[c + 2] * k2 + data[d + 2] * k3);
    }
  }
}

// Plates in one region of the image, as [x0, y0, x1, y1, score].
async function findIn(img, X0, Y0, X1, Y1) {
  const N = PLATE, w = X1 - X0, h = Y1 - Y0, r = Math.min(N / w, N / h);
  const nw = Math.round(w * r), nh = Math.round(h * r), px = (N - nw) >> 1, py = (N - nh) >> 1, n = N * N;
  const t = new Float32Array(n * 3).fill(114 / 255);
  sample(img, X0, Y0, X1, Y1, nw, nh, (i, a, b, c) => {
    const o = (((i / nw) | 0) + py) * N + (i % nw) + px;
    t[o] = a / 255; t[o + n] = b / 255; t[o + 2 * n] = c / 255;
  });
  const out = (await find.run({ images: new ort.Tensor('float32', t, [1, 3, N, N]) })).output0;
  const res = [];
  for (let i = 0; i < out.dims[0]; i++) {
    const p = out.data.subarray(i * 7, i * 7 + 7);
    if (p[6] < .4) continue;
    res.push([(p[1] - px) / r + X0, (p[2] - py) / r + Y0, (p[3] - px) / r + X0, (p[4] - py) / r + Y0, p[6]]);
  }
  return res;
}

const iou = (a, b) => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  if (w <= 0 || h <= 0) return 0;
  const s = w * h; return s / Math.min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]));
};

async function readPlate(img, b, margins) {
  const w = b[2] - b[0], h = b[3] - b[1], n = margins.length;
  const t = new Uint8Array(n * 64 * 128 * 3);
  margins.forEach((m, k) => sample(img, b[0] - w * m, b[1] - h * m, b[2] + w * m, b[3] + h * m, 128, 64, (i, r, g, bl) => {
    const o = (k * 64 * 128 + i) * 3; t[o] = r + .5; t[o + 1] = g + .5; t[o + 2] = bl + .5;
  }));
  const out = await read.run({ input: new ort.Tensor('uint8', t, [n, 64, 128, 3]) });
  const probs = new Float32Array(370);
  for (let k = 0; k < n; k++) for (let i = 0; i < 370; i++) probs[i] += Math.log(out.plate.data[k * 370 + i] + 1e-4) / n;
  const region = new Float32Array(66);
  for (let k = 0; k < n; k++) for (let i = 0; i < 66; i++) region[i] += out.region.data[k * 66 + i] / n;
  return { probs, region };
}

async function plates(img, photo) {
  const { width: w, height: h } = img;
  let bs = await findIn(img, 0, 0, w, h);
  if (photo && !bs.some(b => b[4] > .6)) {
    // Nothing clear: look again at overlapping quarters, for a small plate far away.
    for (const [x, y] of [[0, 0], [.4, 0], [0, .4], [.4, .4], [.2, .2]])
      bs.push(...await findIn(img, x * w, y * h, (x + .6) * w, (y + .6) * h));
  }
  // And with a wide border, for a photo that is only the plate.
  if (photo && !bs.length) bs = await findIn(img, -w * .6, -h * .6, w * 1.6, h * 1.6);
  bs.sort((a, b) => b[4] - a[4]);
  bs = bs.filter((b, i) => !bs.slice(0, i).some(c => iou(b, c) > .5)).filter(b => b[2] - b[0] > 24);
  if (!photo) bs = bs.sort((a, b) => (b[2] - b[0]) * b[4] - (a[2] - a[0]) * a[4]).slice(0, 1);
  const res = [];
  for (const b of bs.slice(0, 8)) res.push({ box: b, ...await readPlate(img, b, photo ? [0, .02, .04, .06] : [.01, .04]) });
  return res;
}

// All other lettering on a plate: state name, slogan, web address.
async function lettering(img, b) {
  const w = b[2] - b[0], h = b[3] - b[1], W = 480;
  const x0 = b[0] - w * .06, y0 = b[1] - h * .08, cw = w * 1.12, ch = h * 1.16;
  const H = Math.max(64, Math.min(480, Math.round(W * ch / cw / 32) * 32)), n = W * H;
  const t = new Float32Array(n * 3);
  sample(img, x0, y0, x0 + cw, y0 + ch, W, H, (i, r, g, bl) => {
    t[i] = (bl / 255 - .485) / .229; t[i + n] = (g / 255 - .456) / .224; t[i + 2 * n] = (r / 255 - .406) / .225;
  });
  const m = Object.values(await tfind.run({ x: new ort.Tensor('float32', t, [1, 3, H, W]) }))[0].data;
  const seen = new Uint8Array(n), stack = new Int32Array(n), boxes = [];
  for (let s = 0; s < n; s++) {
    if (seen[s] || m[s] <= .25) continue;
    let top = 0, area = 0, sum = 0, xa = W, xb = 0, ya = H, yb = 0;
    stack[top++] = s; seen[s] = 1;
    while (top) {
      const p = stack[--top], x = p % W, y = (p / W) | 0;
      area++; sum += m[p];
      if (x < xa) xa = x; if (x > xb) xb = x; if (y < ya) ya = y; if (y > yb) yb = y;
      for (const [q, ok] of [[p - 1, x > 0], [p + 1, x < W - 1], [p - W, y > 0], [p + W, y < H - 1]])
        if (ok && !seen[q] && m[q] > .25) { seen[q] = 1; stack[top++] = q; }
    }
    if (area < 30 || sum / area < .4 || yb - ya < 3) continue;
    const e = area * 1.6 / (2 * (xb - xa + yb - ya + 2)) + 1;
    boxes.push([Math.max(0, xa - e), Math.max(0, ya - e), Math.min(W, xb + 1 + e), Math.min(H, yb + 1 + e)]);
  }
  const lines = [];
  for (const q of boxes.slice(0, 12)) {
    const lw = q[2] - q[0], lh = q[3] - q[1], RW = Math.max(48, Math.min(640, Math.round(48 * lw / lh))), k = RW * 48;
    const f = new Float32Array(k * 3), gx = cw / W, gy = ch / H;
    sample(img, x0 + q[0] * gx, y0 + q[1] * gy, x0 + q[2] * gx, y0 + q[3] * gy, RW, 48, (i, r, g, bl) => {
      f[i] = bl / 127.5 - 1; f[i + k] = g / 127.5 - 1; f[i + 2 * k] = r / 127.5 - 1;
    });
    const o = Object.values(await tread.run({ x: new ort.Tensor('float32', f, [1, 3, 48, RW]) }))[0];
    const [, T, C] = o.dims; let text = '', last = 0;
    for (let i = 0; i < T; i++) {
      let best = 0, bv = -1;
      for (let c = 0; c < C; c++) { const v = o.data[i * C + c]; if (v > bv) { bv = v; best = c; } }
      if (best && best !== last) text += CHARS[best - 1];
      last = best;
    }
    if (text.trim()) lines.push({ text, x: q[0] / W, y: (q[1] + q[3]) / 2 / H, h: lh / H });
  }
  return lines;
}

let chain = boot().catch(e => { postMessage({ type: 'failed', message: String(e && e.message || e) }); throw e; });
// One prepared line of capitals and digits (a passport line). Returns each character with its x position.
async function line(img) {
  const y0 = 28, y1 = 116, W = Math.min(1900, Math.round(img.width * 48 / (y1 - y0))), n = W * 48, f = new Float32Array(n * 3);
  sample(img, 0, y0, img.width, y1, W, 48, (i, r, g, b) => { f[i] = b / 127.5 - 1; f[i + n] = g / 127.5 - 1; f[i + 2 * n] = r / 127.5 - 1; });
  const o = Object.values(await tread.run({ x: new ort.Tensor('float32', f, [1, 3, 48, W]) }))[0], [, T, C] = o.dims, out = [];
  let last = 0, peak = 0;
  for (let i = 0; i < T; i++) {
    let best = 0, bv = o.data[i * C];
    for (const c of CAPS) if (o.data[i * C + c] > bv) { bv = o.data[i * C + c]; best = c; }
    if (best && best !== last) { out.push({ ch: CHARS[best - 1], x: (i + .5) / T * img.width, p: bv }); peak = bv; }
    else if (best && bv > peak) { out.at(-1).x = (i + .5) / T * img.width; out.at(-1).p = peak = bv; }
    last = best;
  }
  return out;
}

onmessage = ({ data: d }) => {
  if (d.type === 'files') return self.gotFiles(d.bytes);
  chain = chain.then(async () => {
    try {
      const value = d.type === 'plates' ? await plates(d.img, d.photo) : d.type === 'line' ? await line(d.img) : await lettering(d.img, d.box);
      postMessage({ type: 'result', id: d.id, value });
    } catch (e) { postMessage({ type: 'result', id: d.id, error: String(e) }); }
  }, () => {});
};
