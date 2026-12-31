// Runs the four models off the main thread. Nothing here talks to a server.
import * as ort from './ort.js';

const CHARS = "'路208-7>:],田大13名水相日州!分藏世古多新青和小学会室宇|;云九本H部松成./*三所横高前富波54陕柏(吉子玉都南北领手旭形6)模京牧su宁鄂群[9品川SYFDA甘P神静浜警T沪晋口@八台岐山河使鲁屋金根浦%\"城取苏r谷=沼媛立歌q福澳石敷?香土桂王足Jl千良摩&挂佐x春黑港zet仙森b秋<L鹿wih辽+尾泉IBN^_M筑赣盛湘奈贵}札~Z野冀熊蒙越Co岩皖阜Ef闽\\豫Uapyng渝粤幌函QOk浙津$cvWRGdKX琼m茨`V#崎{j阪島葉豊館馬長愛張の橋見徳鳥倉賀帯 ";
const PLATE = 384;
const CAPS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<'].map(c => CHARS.indexOf(c) + 1);
const OWN = [" ", "-", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "Ё", "Ђ", "Ѓ", "Є", "Ѕ", "І", "Ї", "Ј", "Љ", "Њ", "Ћ", "Ќ", "Џ", "А", "Б", "В", "Г", "Д", "Е", "Ж", "З", "И", "Й", "К", "Л", "М", "Н", "О", "П", "Р", "С", "Т", "У", "Ф", "Х", "Ц", "Ч", "Ш", "Щ", "Ъ", "Ы", "Ь", "Э", "Ю", "Я", "Ү", "Ө", "أ", "إ", "ئ", "ا", "ب", "ة", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ى", "ي", "٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩", "پ", "ژ", "ک", "گ", "ی", "۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹", "अ", "इ", "उ", "ए", "क", "ख", "ग", "घ", "ङ", "च", "छ", "ज", "झ", "ञ", "ट", "ठ", "ड", "ढ", "ण", "त", "थ", "द", "ध", "न", "प", "फ", "ब", "भ", "म", "य", "र", "ल", "व", "श", "ष", "स", "ह", "ा", "ि", "ी", "ु", "े", "ो", "्", "०", "१", "२", "३", "४", "५", "६", "७", "८", "९", "ঁ", "ং", "অ", "ই", "উ", "এ", "ও", "ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "ঞ", "ট", "ঠ", "ড", "ঢ", "ণ", "ত", "থ", "দ", "ধ", "ন", "প", "ফ", "ব", "ভ", "ম", "য", "র", "ল", "শ", "ষ", "স", "হ", "়", "া", "ি", "ী", "ু", "ে", "ো", "ৌ", "্", "০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯", "ກ", "ຂ", "ຄ", "ງ", "ຈ", "ຊ", "ຍ", "ດ", "ຕ", "ຖ", "ທ", "ນ", "ບ", "ປ", "ຜ", "ຝ", "ພ", "ຟ", "ມ", "ຢ", "ຣ", "ລ", "ວ", "ສ", "ຫ", "ອ", "ຮ", "ະ", "ັ", "າ", "ຳ", "ິ", "ີ", "ື", "ຸ", "ູ", "ົ", "ຼ", "ຽ", "ເ", "ແ", "ໄ", "່", "້", "ໍ", "က", "ခ", "ဂ", "ဃ", "င", "စ", "ဆ", "ဇ", "ည", "ဋ", "တ", "ထ", "ဒ", "ဓ", "န", "ပ", "ဖ", "ဗ", "ဘ", "မ", "ယ", "ရ", "လ", "ဝ", "သ", "ဟ", "အ", "၀", "၁", "၂", "၃", "၄", "၅", "၆", "၇", "၈", "၉", "ሀ", "ለ", "ሊ", "ላ", "ሐ", "ሕ", "መ", "ማ", "ም", "ሠ", "ረ", "ሬ", "ሮ", "ሰ", "ሲ", "ስ", "ሶ", "ሸ", "ቀ", "በ", "ቤ", "ተ", "ት", "ቸ", "ነ", "ኘ", "አ", "ኢ", "ኦ", "ከ", "ወ", "ዐ", "ዕ", "ዘ", "የ", "ያ", "ደ", "ዳ", "ድ", "ጀ", "ገ", "ጉ", "ጋ", "ግ", "ጠ", "ፀ", "ፈ", "ፊ", "ፋ", "ፐ", "ፖ"];
const KO = "가강거경고공광교구국기나남너노누다대더도두라러로루마머모무바배버보부북사산서세소수시아어영오외우울원육인임자저전정제조종주준천충표하합해허협호!\"#$%&'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_`abcdefghijklmnopqrstuvwxyz{}\\|@^~ ";
const CJ = "八九三土大小口山千川子王云日水手分玉甘世古本石北田仙立宁辽台吉成会旭名多州宇形苏足佐谷沪良尾青取松奈岩牧和使所金京河沼波学陕函春挂城南相柏贵品香秋泉闽前津室神屋都晋桂根高部浙浦盛野鄂崎领鹿琼越森黑筑皖粤鲁港湘渝富蒙路幌新福群静模歌熊横敷摩澳豫冀藏警赣札阪岐阜茨浜媛潟埼馬岡見長倉葉鳥島張賀橋愛館釧あいうえおかきくけこさすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん広児堺姫宮帯徳沖沢縄豊!\"#$%&'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_`abcdefghijklmnopqrstuvwxyz{}\\|@^~· ";
const TH = "!\"#$%&'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_`abcdefghijklmnopqrstuvwxyz{}\\|@^~กขคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรฤลฦวศษสหฬอฮฯะัาำิีึืฺุู฿เแโใไๅๆ็่้๊๋์ํ๐๑๒๓๔๕๖๗๘๙๚ ";
const KANA = [...'あいうえおかきくけこさすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわを'].map(c => CJ.indexOf(c) + 1).filter(Boolean);
let own, ko, th, cj; // readers for other writing systems, loaded after the start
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
  self.make = make;
  postMessage({ type: 'ready' });
}

async function moreScripts([a, b, c, d]) { const x = await self.make(a); ko = await self.make(b); th = await self.make(c); cj = await self.make(d); own = x; return true; }

// Bilinear resample of a box of an RGBA image. put(i, r, g, b) stores a pixel.
// With an angle, the box is turned around its centre.
function sample(img, x0, y0, x1, y1, W, H, put, angle = 0) {
  if (angle) return turned(img, x0, y0, x1, y1, W, H, put, angle);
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

function turned({ data, width: w, height: h }, x0, y0, x1, y1, W, H, put, angle) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = Math.cos(angle), s = Math.sin(angle), sx = (x1 - x0) / W, sy = (y1 - y0) / H;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const dx = (x + .5 - W / 2) * sx, dy = (y + .5 - H / 2) * sy, fx = Math.min(w - 1.001, Math.max(0, cx + dx * c - dy * s - .5)), fy = Math.min(h - 1.001, Math.max(0, cy + dx * s + dy * c - .5));
    const xa = fx | 0, ya = fy | 0, u = fx - xa, v = fy - ya, a = (ya * w + xa) * 4, b = a + (xa < w - 1 ? 4 : 0), d = a + (ya < h - 1 ? w * 4 : 0), q = d + (b - a), k0 = (1 - u) * (1 - v), k1 = u * (1 - v), k2 = (1 - u) * v, k3 = u * v;
    put(i, data[a] * k0 + data[b] * k1 + data[d] * k2 + data[q] * k3, data[a + 1] * k0 + data[b + 1] * k1 + data[d + 1] * k2 + data[q + 1] * k3, data[a + 2] * k0 + data[b + 2] * k1 + data[d + 2] * k2 + data[q + 2] * k3);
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

// Reads one prepared line. Returns the characters and their average certainty.
async function ctc(session, tensor, chars) {
  const o = Object.values(await session.run({ [session.inputNames[0]]: tensor }))[0], C = o.dims.at(-1), T = o.data.length / C;
  let t = '', last = 0, sum = 0, n = 0, peak = 0;
  for (let i = 0; i < T; i++) {
    let best = 0, bv = -1; for (let c = 0; c < C; c++) { const v = o.data[i * C + c]; if (v > bv) { bv = v; best = c; } }
    if (best && best !== last) { t += chars[best - 1]; sum += bv; peak = bv; n++; } else if (best && bv > peak) { sum += bv - peak; peak = bv; }
    last = best;
  }
  return { t, p: n ? sum / n : 0, o };
}
const same = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O|Q|D/g, '0').replace(/I|L/g, '1').replace(/Z/g, '2').replace(/S/g, '5').replace(/B/g, '8').replace(/G/g, '6');

// One plate uses one writing system. Each allows its own signs, some with 0-9.
const span = (a, b) => c => c >= a && c <= b, digit = span('0', '9'), dash = c => c === '-';
const SYSTEMS = Object.entries({
  bn: c => span('\u0980', '\u09ff')(c) || dash(c), ar: c => span('\u0600', '\u06ff')(c), arl: c => (span('\u0621', '\u06d5')(c) && !/[٠-٩]/.test(c)) || digit(c),
  hi: c => span('\u0900', '\u097f')(c), lo: c => span('\u0e80', '\u0eff')(c) || digit(c), et: c => span('\u1200', '\u137f')(c) || digit(c) || span('A', 'Z')(c),
  my: c => span('\u1000', '\u109f')(c) || dash(c), cy: c => span('\u0400', '\u04ff')(c) || digit(c), la: c => digit(c) || span('A', 'Z')(c) || dash(c),
}).map(([k, ok]) => [k, [...OWN].map((c, i) => ok(c) ? i + 1 : 0).filter(Boolean)]);
const LETTER = [...OWN].map((c, i) => /[\u0621-\u064a\u067e-\u06cc]/.test(c) ? i + 1 : 0).filter(Boolean);
// outs: the raw output for every line of one plate. Fills l.read.plates with the text in the plate's most likely system.
function settle(outs) {
  let best = null, arabic = null;
  for (const [k, set] of SYSTEMS) {
    let ll = 0; const res = [];
    for (const { l, o } of outs) {
      const C = o.dims.at(-1), T = o.data.length / C; let t = '', alt = [], last = 0, sum = 0, n = 0, peak = 0;
      for (let i = 0; i < T; i++) {
        const at = i * C; const none = o.data[at]; let b = 0, bv = 0, all = 0; for (const c of set) { const v = o.data[at + c]; all += v; if (v > bv) { bv = v; b = c; } }
        // A sign is here when "nothing" is less likely than all signs together, also when a look-alike of another system scored best
        if (none >= .5) { b = 0; ll += Math.log(none); last = 0; continue; }
        ll += Math.log(bv + 1e-4); const p = bv / (all + none * .5 + .02);
        if (b && b !== last) { t += OWN[b - 1]; n++; sum += p; peak = p; alt.push(''); }
        else if (b && p > peak) { sum += p - peak; peak = p; }
        if (b && k === 'ar') { let m = 0, mv = 0; for (const c of LETTER) if (o.data[at + c] > mv) { mv = o.data[at + c]; m = c; } if (!alt.at(-1) || mv > alt.at(-1)[1]) alt[alt.length - 1] = [OWN[m - 1], mv]; }
        last = b;
      }
      res.push([l, { t, p: n ? sum / n : 0, alt: alt.map(a => a && a[0]) }]);
    }
    if (k === 'ar') arabic = res;
    if (!best || ll > best.ll) best = { ll, res, k };
  }
  for (const [l, x] of arabic) l.read.ar = x;
  for (const [l, x] of best.res) l.read.plates = best.k === 'la' ? { t: '', p: 0 } : x;
  return best.k;
}

// All lettering on a plate: state name, slogan, and the number itself. When the number model and the text model
// do not agree on a Latin number, the plate is read again in the other writing systems.
async function lettering(img, b, number, trust, page) {
  const w = b[2] - b[0], h = b[3] - b[1], W = page ? 960 : 480;
  const [x0, y0, cw, ch] = page ? [b[0], b[1], w, h] : [b[0] - w * .06, b[1] - h * .08, w * 1.12, h * 1.16];
  const H = Math.max(64, Math.min(page ? 1280 : 480, Math.round(W * ch / cw / 32) * 32)), n = W * H;
  const t = new Float32Array(n * 3);
  sample(img, x0, y0, x0 + cw, y0 + ch, W, H, (i, r, g, bl) => {
    t[i] = (bl / 255 - .485) / .229; t[i + n] = (g / 255 - .456) / .224; t[i + 2 * n] = (r / 255 - .406) / .225;
  });
  const m = Object.values(await tfind.run({ x: new ort.Tensor('float32', t, [1, 3, H, W]) }))[0].data;
  const seen = new Uint8Array(n), stack = new Int32Array(n), boxes = [];
  for (let s = 0; s < n; s++) {
    if (seen[s] || m[s] <= .25) continue;
    let top = 0, area = 0, sum = 0, xa = W, xb = 0, ya = H, yb = 0; const px = [];
    stack[top++] = s; seen[s] = 1;
    while (top) {
      const p = stack[--top], x = p % W, y = (p / W) | 0;
      area++; sum += m[p]; px.push(x, y);
      if (x < xa) xa = x; if (x > xb) xb = x; if (y < ya) ya = y; if (y > yb) yb = y;
      for (const [q, ok] of [[p - 1, x > 0], [p + 1, x < W - 1], [p - W, y > 0], [p + W, y < H - 1]])
        if (ok && !seen[q] && m[q] > .25) { seen[q] = 1; stack[top++] = q; }
    }
    if (area < 30 || sum / area < .4 || yb - ya < 3) continue;
    const e = area * 1.6 / (2 * (xb - xa + yb - ya + 2)) + 1;
    const q = [Math.max(0, xa - e), Math.max(0, ya - e), Math.min(W, xb + 1 + e), Math.min(H, yb + 1 + e)]; q.turn = 0; boxes.push(q);
    if (xb - xa > 2.2 * (yb - ya) || (xb - xa > 1.6 * (yb - ya) && area < .75 * (xb - xa) * (yb - ya))) { // a tilted line: measure its angle and its box along that angle
      let mx = 0, my = 0, xx = 0, yy = 0, xy = 0; for (let i = 0; i < px.length; i += 2) { mx += px[i]; my += px[i + 1]; } mx /= area; my /= area;
      for (let i = 0; i < px.length; i += 2) { const u = px[i] - mx, v = px[i + 1] - my; xx += u * u; yy += v * v; xy += u * v; }
      const t = .5 * Math.atan2(2 * xy, xx - yy); if (Math.abs(t) < .025 || Math.abs(t) > .6) continue;
      const c = Math.cos(t), s2 = Math.sin(t); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < px.length; i += 2) { const u = (px[i] - mx) * c + (px[i + 1] - my) * s2, v = -(px[i] - mx) * s2 + (px[i + 1] - my) * c; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, X = mx + cu * c - cv * s2 + .5, Y = my + cu * s2 + cv * c + .5, hw = (u1 - u0 + 1) / 2 + e, hh = (v1 - v0 + 1) / 2 + e;
      q[0] = X - hw; q[1] = Y - hh; q[2] = X + hw; q[3] = Y + hh; q.turn = t;
    }
  }
  const lines = [];
  const list = boxes.sort((p, q) => (q[3] - q[1]) * (q[2] - q[0]) - (p[3] - p[1]) * (p[2] - p[0])).slice(0, page ? 60 : 10), preps = [];
  if (!page && own && cw / ch > 2.3) { const t = boxes.map(q => q.turn).filter(Boolean).sort((p, q) => p - q), q = [W * .05, H * .1, W * .95, H * .9]; q.turn = t[t.length >> 1] || 0; list.push(q); }
  for (const q of list) {
    const lw = q[2] - q[0], lh = q[3] - q[1], RW = Math.max(48, Math.min(640, Math.round(48 * lw / lh))), k = RW * 48;
    const f = new Float32Array(k * 3), gx = cw / W, gy = ch / H;
    sample(img, x0 + q[0] * gx, y0 + q[1] * gy, x0 + q[2] * gx, y0 + q[3] * gy, RW, 48, (i, r, g, bl) => {
      f[i] = bl / 127.5 - 1; f[i + k] = g / 127.5 - 1; f[i + 2 * k] = r / 127.5 - 1;
    }, q.turn);
    const g = ctc(tread, new ort.Tensor('float32', f, [1, 3, 48, RW]), CHARS), base = await g, whole = q === list.at(-1) && list.length > boxes.length;
    const l = { text: whole ? '' : base.t, x: q[0] / W, y: (q[1] + q[3]) / 2 / H, h: lh / H, w: lw / W, read: { base: { t: base.t, p: base.p } } };
    lines.push(l); preps.push([l, f, RW, q]);
  }
  if (page) { // everything printed in view, in reading order; pieces on one height become one line
    const good = lines.filter(l => l.read.base.p > .8 && /[\p{L}\p{N}]{2}/u.test(l.text) && !/<{2}/.test(l.text)).sort((p, q) => p.y - q.y), rows = [];
    for (const l of good) { const last = rows.at(-1); last && Math.abs(last[0].y - l.y) < Math.min(last[0].h, l.h) * .5 ? last.push(l) : rows.push([l]); }
    return rows.map(r => r.sort((p, q) => p.x - q.x).reduce((a, l, k) => { const t = l.text.trim(); k && l.x - r[k - 1].x - r[k - 1].w <= .03 ? a.at(-1).t += ' ' + t : a.push({ t, x: l.x, h: l.h }); return a; }, []));
  }
  const agree = lines.some(l => l.read.base.p > .85 && same(l.read.base.t) === same(number || '')) && trust > .8 && !lines.some(l => /[^\x00-\x7f]/.test(l.read.base.t));
  if (!own || agree || !number && !preps.length) return { lines: lines.filter(l => l.text.trim()), agree, foreign: false };
  let kana = null; const outs = [];
  for (const [l, f, RW, q] of preps) {
    const t = new ort.Tensor('float32', f, [1, 3, 48, RW]);
    for (const [k, s, c] of [['base', cj, CJ], ['ko', ko, KO], ['th', th, TH]]) { const { t: text, p } = await ctc(s, t, c); l.read[k] = { t: text, p }; }
    const w = Math.max(32, Math.min(320, Math.round(48 * (q[2] - q[0]) / (q[3] - q[1])))), g = new Float32Array(48 * w), gx = cw / W, gy = ch / H; let m = 0, v = 0;
    sample(img, x0 + q[0] * gx, y0 + q[1] * gy, x0 + q[2] * gx, y0 + q[3] * gy, w, 48, (i, r, gr, bl) => { g[i] = (r * .299 + gr * .587 + bl * .114) / 255; m += g[i]; }, q.turn);
    m /= g.length; for (const x of g) v += (x - m) ** 2; v = Math.sqrt(v / g.length) + .05; for (let i = 0; i < g.length; i++) g[i] = (g[i] - m) / v;
    outs.push({ l, o: (await ctc(own, new ort.Tensor('float32', g, [1, 1, 48, w]), OWN)).o });
  }
  const system = outs.length ? settle(outs) : 'la';
  const top = preps.find(([l]) => /[\u4e00-\u9fff]\d{2,3}$/.test(l.read.base.t.replace(/\s/g, '')));
  if (top) { // the small hiragana sign left of a Japanese number
    const n = preps.filter(([l]) => l.y > top[0].y + .1 && /\d/.test(l.read.base.t)).sort((p, q) => q[0].h - p[0].h)[0];
    if (n && n[3][0] > W * .08) {
      const [nx, ny, , nb] = n[3], h2 = Math.min(nb - ny, (nx - W * .055) * 1.25), yc = (ny + nb) / 2, sc = {};
      const tries = [[W * .055, yc - h2 / 2, nx, yc + h2 / 2], ...preps.map(q => q[3]).filter(q => q[2] < nx + 8 && q[3] > ny && q[1] < nb && q[3] - q[1] > (nb - ny) * .25)];
      for (const [xa, ya, xb, yb] of tries) for (const grow of [0, .12]) {
        const gx = cw / W, gy = ch / H, mx = (xb - xa) * grow, my = (yb - ya) * grow, RW = 64, k = RW * 48, f = new Float32Array(k * 3);
        sample(img, x0 + (xa - mx) * gx, y0 + (ya - my) * gy, x0 + (xb + mx) * gx, y0 + (yb + my) * gy, RW, 48, (i, r, g, bl) => { f[i] = bl / 127.5 - 1; f[i + k] = g / 127.5 - 1; f[i + 2 * k] = r / 127.5 - 1; });
        const { o } = await ctc(cj, new ort.Tensor('float32', f, [1, 3, 48, RW]), CJ), C = o.dims.at(-1);
        for (const c of KANA) { let top = 0; for (let i = 0; i < o.data.length; i += C) top = Math.max(top, o.data[i + c]); sc[c] = (sc[c] || 0) + top; }
      }
      const s = Object.entries(sc).sort((a, b) => b[1] - a[1]); kana = { t: CJ[s[0][0] - 1], p: s[0][1] / (s[0][1] + s[1][1] + .1) };
    }
  }
  return { lines: lines.filter(l => l.text.trim() || l.read.plates?.t || l.read.ko?.t), agree, foreign: true, kana, system };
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
      const value = d.type === 'plates' ? await plates(d.img, d.photo) : d.type === 'line' ? await line(d.img) : d.type === 'scripts' ? await moreScripts(d.bytes) : d.type === 'page' ? await lettering(d.img, [0, 0, d.img.width, d.img.height], '', 0, true) : await lettering(d.img, d.box, d.number, d.trust ?? 0);
      postMessage({ type: 'result', id: d.id, value });
    } catch (e) { postMessage({ type: 'result', id: d.id, error: String(e) }); }
  }, () => {});
};
