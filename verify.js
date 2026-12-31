// node_modules/@noble/hashes/esm/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function abytes(b, ...lengths) {
  if (!isBytes(b))
    throw new Error("Uint8Array expected");
  if (lengths.length > 0 && !lengths.includes(b.length))
    throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
}
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("Hash instance has been destroyed");
  if (checkFinished && instance.finished)
    throw new Error("Hash#digest() has already been called");
}
function aoutput(out, instance) {
  abytes(out);
  const min = instance.outputLen;
  if (out.length < min) {
    throw new Error("digestInto() expects output buffer of length at least " + min);
  }
}
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
function rotl(word, shift) {
  return word << shift | word >>> 32 - shift >>> 0;
}
function utf8ToBytes(str) {
  if (typeof str !== "string")
    throw new Error("string expected");
  return new Uint8Array(new TextEncoder().encode(str));
}
function toBytes(data) {
  if (typeof data === "string")
    data = utf8ToBytes(data);
  abytes(data);
  return data;
}
var Hash = class {
};
function createHasher(hashCons) {
  const hashC = (msg) => hashCons().update(toBytes(msg)).digest();
  const tmp = hashCons();
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.create = () => hashCons();
  return hashC;
}

// node_modules/@noble/hashes/esm/_md.js
function setBigUint64(view, byteOffset, value, isLE) {
  if (typeof view.setBigUint64 === "function")
    return view.setBigUint64(byteOffset, value, isLE);
  const _32n2 = BigInt(32);
  const _u32_max = BigInt(4294967295);
  const wh = Number(value >> _32n2 & _u32_max);
  const wl = Number(value & _u32_max);
  const h = isLE ? 4 : 0;
  const l = isLE ? 0 : 4;
  view.setUint32(byteOffset + h, wh, isLE);
  view.setUint32(byteOffset + l, wl, isLE);
}
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD = class extends Hash {
  constructor(blockLen, outputLen, padOffset, isLE) {
    super();
    this.finished = false;
    this.length = 0;
    this.pos = 0;
    this.destroyed = false;
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    data = toBytes(data);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        continue;
      }
      buffer.set(data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
      }
    }
    this.length += data.length;
    this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    clean(this.buffer.subarray(pos));
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      pos = 0;
    }
    for (let i = pos; i < blockLen; i++)
      buffer[i] = 0;
    setBigUint64(view, blockLen - 8, BigInt(this.length * 8), isLE);
    this.process(view, 0);
    const oview = createView(out);
    const len = this.outputLen;
    if (len % 4)
      throw new Error("_sha2: outputLen should be aligned to 32bit");
    const outLen = len / 4;
    const state = this.get();
    if (outLen > state.length)
      throw new Error("_sha2: outputLen bigger than state");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneInto(to) {
    to || (to = new this.constructor());
    to.set(...this.get());
    const { blockLen, buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (length % blockLen)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);
var SHA224_IV = /* @__PURE__ */ Uint32Array.from([
  3238371032,
  914150663,
  812702999,
  4144912697,
  4290775857,
  1750603025,
  1694076839,
  3204075428
]);
var SHA384_IV = /* @__PURE__ */ Uint32Array.from([
  3418070365,
  3238371032,
  1654270250,
  914150663,
  2438529370,
  812702999,
  355462360,
  4144912697,
  1731405415,
  4290775857,
  2394180231,
  1750603025,
  3675008525,
  1694076839,
  1203062813,
  3204075428
]);
var SHA512_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  4089235720,
  3144134277,
  2227873595,
  1013904242,
  4271175723,
  2773480762,
  1595750129,
  1359893119,
  2917565137,
  2600822924,
  725511199,
  528734635,
  4215389547,
  1541459225,
  327033209
]);

// node_modules/@noble/hashes/esm/_u64.js
var U32_MASK64 = /* @__PURE__ */ BigInt(2 ** 32 - 1);
var _32n = /* @__PURE__ */ BigInt(32);
function fromBig(n, le = false) {
  if (le)
    return { h: Number(n & U32_MASK64), l: Number(n >> _32n & U32_MASK64) };
  return { h: Number(n >> _32n & U32_MASK64) | 0, l: Number(n & U32_MASK64) | 0 };
}
function split(lst, le = false) {
  const len = lst.length;
  let Ah = new Uint32Array(len);
  let Al = new Uint32Array(len);
  for (let i = 0; i < len; i++) {
    const { h, l } = fromBig(lst[i], le);
    [Ah[i], Al[i]] = [h, l];
  }
  return [Ah, Al];
}
var shrSH = (h, _l, s) => h >>> s;
var shrSL = (h, l, s) => h << 32 - s | l >>> s;
var rotrSH = (h, l, s) => h >>> s | l << 32 - s;
var rotrSL = (h, l, s) => h << 32 - s | l >>> s;
var rotrBH = (h, l, s) => h << 64 - s | l >>> s - 32;
var rotrBL = (h, l, s) => h >>> s - 32 | l << 64 - s;
function add(Ah, Al, Bh, Bl) {
  const l = (Al >>> 0) + (Bl >>> 0);
  return { h: Ah + Bh + (l / 2 ** 32 | 0) | 0, l: l | 0 };
}
var add3L = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
var add3H = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
var add4L = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
var add4H = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
var add5L = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
var add5H = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;

// node_modules/@noble/hashes/esm/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA256 = class extends HashMD {
  constructor(outputLen = 32) {
    super(64, outputLen, 8, false);
    this.A = SHA256_IV[0] | 0;
    this.B = SHA256_IV[1] | 0;
    this.C = SHA256_IV[2] | 0;
    this.D = SHA256_IV[3] | 0;
    this.E = SHA256_IV[4] | 0;
    this.F = SHA256_IV[5] | 0;
    this.G = SHA256_IV[6] | 0;
    this.H = SHA256_IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var SHA224 = class extends SHA256 {
  constructor() {
    super(28);
    this.A = SHA224_IV[0] | 0;
    this.B = SHA224_IV[1] | 0;
    this.C = SHA224_IV[2] | 0;
    this.D = SHA224_IV[3] | 0;
    this.E = SHA224_IV[4] | 0;
    this.F = SHA224_IV[5] | 0;
    this.G = SHA224_IV[6] | 0;
    this.H = SHA224_IV[7] | 0;
  }
};
var K512 = /* @__PURE__ */ (() => split([
  "0x428a2f98d728ae22",
  "0x7137449123ef65cd",
  "0xb5c0fbcfec4d3b2f",
  "0xe9b5dba58189dbbc",
  "0x3956c25bf348b538",
  "0x59f111f1b605d019",
  "0x923f82a4af194f9b",
  "0xab1c5ed5da6d8118",
  "0xd807aa98a3030242",
  "0x12835b0145706fbe",
  "0x243185be4ee4b28c",
  "0x550c7dc3d5ffb4e2",
  "0x72be5d74f27b896f",
  "0x80deb1fe3b1696b1",
  "0x9bdc06a725c71235",
  "0xc19bf174cf692694",
  "0xe49b69c19ef14ad2",
  "0xefbe4786384f25e3",
  "0x0fc19dc68b8cd5b5",
  "0x240ca1cc77ac9c65",
  "0x2de92c6f592b0275",
  "0x4a7484aa6ea6e483",
  "0x5cb0a9dcbd41fbd4",
  "0x76f988da831153b5",
  "0x983e5152ee66dfab",
  "0xa831c66d2db43210",
  "0xb00327c898fb213f",
  "0xbf597fc7beef0ee4",
  "0xc6e00bf33da88fc2",
  "0xd5a79147930aa725",
  "0x06ca6351e003826f",
  "0x142929670a0e6e70",
  "0x27b70a8546d22ffc",
  "0x2e1b21385c26c926",
  "0x4d2c6dfc5ac42aed",
  "0x53380d139d95b3df",
  "0x650a73548baf63de",
  "0x766a0abb3c77b2a8",
  "0x81c2c92e47edaee6",
  "0x92722c851482353b",
  "0xa2bfe8a14cf10364",
  "0xa81a664bbc423001",
  "0xc24b8b70d0f89791",
  "0xc76c51a30654be30",
  "0xd192e819d6ef5218",
  "0xd69906245565a910",
  "0xf40e35855771202a",
  "0x106aa07032bbd1b8",
  "0x19a4c116b8d2d0c8",
  "0x1e376c085141ab53",
  "0x2748774cdf8eeb99",
  "0x34b0bcb5e19b48a8",
  "0x391c0cb3c5c95a63",
  "0x4ed8aa4ae3418acb",
  "0x5b9cca4f7763e373",
  "0x682e6ff3d6b2b8a3",
  "0x748f82ee5defb2fc",
  "0x78a5636f43172f60",
  "0x84c87814a1f0ab72",
  "0x8cc702081a6439ec",
  "0x90befffa23631e28",
  "0xa4506cebde82bde9",
  "0xbef9a3f7b2c67915",
  "0xc67178f2e372532b",
  "0xca273eceea26619c",
  "0xd186b8c721c0c207",
  "0xeada7dd6cde0eb1e",
  "0xf57d4f7fee6ed178",
  "0x06f067aa72176fba",
  "0x0a637dc5a2c898a6",
  "0x113f9804bef90dae",
  "0x1b710b35131c471b",
  "0x28db77f523047d84",
  "0x32caab7b40c72493",
  "0x3c9ebe0a15c9bebc",
  "0x431d67c49c100d4c",
  "0x4cc5d4becb3e42b6",
  "0x597f299cfc657e2a",
  "0x5fcb6fab3ad6faec",
  "0x6c44198c4a475817"
].map((n) => BigInt(n))))();
var SHA512_Kh = /* @__PURE__ */ (() => K512[0])();
var SHA512_Kl = /* @__PURE__ */ (() => K512[1])();
var SHA512_W_H = /* @__PURE__ */ new Uint32Array(80);
var SHA512_W_L = /* @__PURE__ */ new Uint32Array(80);
var SHA512 = class extends HashMD {
  constructor(outputLen = 64) {
    super(128, outputLen, 16, false);
    this.Ah = SHA512_IV[0] | 0;
    this.Al = SHA512_IV[1] | 0;
    this.Bh = SHA512_IV[2] | 0;
    this.Bl = SHA512_IV[3] | 0;
    this.Ch = SHA512_IV[4] | 0;
    this.Cl = SHA512_IV[5] | 0;
    this.Dh = SHA512_IV[6] | 0;
    this.Dl = SHA512_IV[7] | 0;
    this.Eh = SHA512_IV[8] | 0;
    this.El = SHA512_IV[9] | 0;
    this.Fh = SHA512_IV[10] | 0;
    this.Fl = SHA512_IV[11] | 0;
    this.Gh = SHA512_IV[12] | 0;
    this.Gl = SHA512_IV[13] | 0;
    this.Hh = SHA512_IV[14] | 0;
    this.Hl = SHA512_IV[15] | 0;
  }
  // prettier-ignore
  get() {
    const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
    return [Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl];
  }
  // prettier-ignore
  set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
    this.Ah = Ah | 0;
    this.Al = Al | 0;
    this.Bh = Bh | 0;
    this.Bl = Bl | 0;
    this.Ch = Ch | 0;
    this.Cl = Cl | 0;
    this.Dh = Dh | 0;
    this.Dl = Dl | 0;
    this.Eh = Eh | 0;
    this.El = El | 0;
    this.Fh = Fh | 0;
    this.Fl = Fl | 0;
    this.Gh = Gh | 0;
    this.Gl = Gl | 0;
    this.Hh = Hh | 0;
    this.Hl = Hl | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4) {
      SHA512_W_H[i] = view.getUint32(offset);
      SHA512_W_L[i] = view.getUint32(offset += 4);
    }
    for (let i = 16; i < 80; i++) {
      const W15h = SHA512_W_H[i - 15] | 0;
      const W15l = SHA512_W_L[i - 15] | 0;
      const s0h = rotrSH(W15h, W15l, 1) ^ rotrSH(W15h, W15l, 8) ^ shrSH(W15h, W15l, 7);
      const s0l = rotrSL(W15h, W15l, 1) ^ rotrSL(W15h, W15l, 8) ^ shrSL(W15h, W15l, 7);
      const W2h = SHA512_W_H[i - 2] | 0;
      const W2l = SHA512_W_L[i - 2] | 0;
      const s1h = rotrSH(W2h, W2l, 19) ^ rotrBH(W2h, W2l, 61) ^ shrSH(W2h, W2l, 6);
      const s1l = rotrSL(W2h, W2l, 19) ^ rotrBL(W2h, W2l, 61) ^ shrSL(W2h, W2l, 6);
      const SUMl = add4L(s0l, s1l, SHA512_W_L[i - 7], SHA512_W_L[i - 16]);
      const SUMh = add4H(SUMl, s0h, s1h, SHA512_W_H[i - 7], SHA512_W_H[i - 16]);
      SHA512_W_H[i] = SUMh | 0;
      SHA512_W_L[i] = SUMl | 0;
    }
    let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
    for (let i = 0; i < 80; i++) {
      const sigma1h = rotrSH(Eh, El, 14) ^ rotrSH(Eh, El, 18) ^ rotrBH(Eh, El, 41);
      const sigma1l = rotrSL(Eh, El, 14) ^ rotrSL(Eh, El, 18) ^ rotrBL(Eh, El, 41);
      const CHIh = Eh & Fh ^ ~Eh & Gh;
      const CHIl = El & Fl ^ ~El & Gl;
      const T1ll = add5L(Hl, sigma1l, CHIl, SHA512_Kl[i], SHA512_W_L[i]);
      const T1h = add5H(T1ll, Hh, sigma1h, CHIh, SHA512_Kh[i], SHA512_W_H[i]);
      const T1l = T1ll | 0;
      const sigma0h = rotrSH(Ah, Al, 28) ^ rotrBH(Ah, Al, 34) ^ rotrBH(Ah, Al, 39);
      const sigma0l = rotrSL(Ah, Al, 28) ^ rotrBL(Ah, Al, 34) ^ rotrBL(Ah, Al, 39);
      const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
      const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
      Hh = Gh | 0;
      Hl = Gl | 0;
      Gh = Fh | 0;
      Gl = Fl | 0;
      Fh = Eh | 0;
      Fl = El | 0;
      ({ h: Eh, l: El } = add(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
      Dh = Ch | 0;
      Dl = Cl | 0;
      Ch = Bh | 0;
      Cl = Bl | 0;
      Bh = Ah | 0;
      Bl = Al | 0;
      const All = add3L(T1l, sigma0l, MAJl);
      Ah = add3H(All, T1h, sigma0h, MAJh);
      Al = All | 0;
    }
    ({ h: Ah, l: Al } = add(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
    ({ h: Bh, l: Bl } = add(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
    ({ h: Ch, l: Cl } = add(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
    ({ h: Dh, l: Dl } = add(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
    ({ h: Eh, l: El } = add(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
    ({ h: Fh, l: Fl } = add(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
    ({ h: Gh, l: Gl } = add(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
    ({ h: Hh, l: Hl } = add(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
    this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
  }
  roundClean() {
    clean(SHA512_W_H, SHA512_W_L);
  }
  destroy() {
    clean(this.buffer);
    this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  }
};
var SHA384 = class extends SHA512 {
  constructor() {
    super(48);
    this.Ah = SHA384_IV[0] | 0;
    this.Al = SHA384_IV[1] | 0;
    this.Bh = SHA384_IV[2] | 0;
    this.Bl = SHA384_IV[3] | 0;
    this.Ch = SHA384_IV[4] | 0;
    this.Cl = SHA384_IV[5] | 0;
    this.Dh = SHA384_IV[6] | 0;
    this.Dl = SHA384_IV[7] | 0;
    this.Eh = SHA384_IV[8] | 0;
    this.El = SHA384_IV[9] | 0;
    this.Fh = SHA384_IV[10] | 0;
    this.Fl = SHA384_IV[11] | 0;
    this.Gh = SHA384_IV[12] | 0;
    this.Gl = SHA384_IV[13] | 0;
    this.Hh = SHA384_IV[14] | 0;
    this.Hl = SHA384_IV[15] | 0;
  }
};
var sha256 = /* @__PURE__ */ createHasher(() => new SHA256());
var sha224 = /* @__PURE__ */ createHasher(() => new SHA224());
var sha512 = /* @__PURE__ */ createHasher(() => new SHA512());
var sha384 = /* @__PURE__ */ createHasher(() => new SHA384());

// node_modules/@noble/hashes/esm/legacy.js
var SHA1_IV = /* @__PURE__ */ Uint32Array.from([
  1732584193,
  4023233417,
  2562383102,
  271733878,
  3285377520
]);
var SHA1_W = /* @__PURE__ */ new Uint32Array(80);
var SHA1 = class extends HashMD {
  constructor() {
    super(64, 20, 8, false);
    this.A = SHA1_IV[0] | 0;
    this.B = SHA1_IV[1] | 0;
    this.C = SHA1_IV[2] | 0;
    this.D = SHA1_IV[3] | 0;
    this.E = SHA1_IV[4] | 0;
  }
  get() {
    const { A, B, C, D, E } = this;
    return [A, B, C, D, E];
  }
  set(A, B, C, D, E) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA1_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 80; i++)
      SHA1_W[i] = rotl(SHA1_W[i - 3] ^ SHA1_W[i - 8] ^ SHA1_W[i - 14] ^ SHA1_W[i - 16], 1);
    let { A, B, C, D, E } = this;
    for (let i = 0; i < 80; i++) {
      let F, K;
      if (i < 20) {
        F = Chi(B, C, D);
        K = 1518500249;
      } else if (i < 40) {
        F = B ^ C ^ D;
        K = 1859775393;
      } else if (i < 60) {
        F = Maj(B, C, D);
        K = 2400959708;
      } else {
        F = B ^ C ^ D;
        K = 3395469782;
      }
      const T = rotl(A, 5) + F + E + K + SHA1_W[i] | 0;
      E = D;
      D = C;
      C = rotl(B, 30);
      B = A;
      A = T;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    this.set(A, B, C, D, E);
  }
  roundClean() {
    clean(SHA1_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var sha1 = /* @__PURE__ */ createHasher(() => new SHA1());

// curves.js
var CURVES = {
  "1.3.36.3.3.2.8.1.1.1": ["brainpoolP160r1", "00e95e4a5f737059dc60dfc7ad95b3d8139515620f", "340e7be2a280eb74e2be61bada745d97e8f7c300", "1e589a8595423412134faa2dbdec95c8d8675e58", "00e95e4a5f737059dc60df5991d45029409e60fc09", "bed5af16ea3f6a4f62938c4631eb5af7bdbcdbc3", "1667cb477a1a8ec338f94741669c976316da6321"],
  "1.3.36.3.3.2.8.1.1.3": ["brainpoolP192r1", "00c302f41d932a36cda7a3463093d18db78fce476de1a86297", "6a91174076b1e0e19c39c031fe8685c1cae040e5c69a28ef", "469a28ef7c28cca3dc721d044f4496bcca7ef4146fbf25c9", "00c302f41d932a36cda7a3462f9e9e916b5be8f1029ac4acc1", "c0a0647eaab6a48753b033c56cb0f0900a2f5c4853375fd6", "14b690866abd5bb88b5f4828c1490002e6773fa2fa299b8f"],
  "1.3.36.3.3.2.8.1.1.5": ["brainpoolP224r1", "00d7c134aa264366862a18302575d1d787b09f075797da89f57ec8c0ff", "68a5e62ca9ce6c1c299803a6c1530b514e182ad8b0042a59cad29f43", "2580f63ccfe44138870713b1a92369e33e2135d266dbb372386c400b", "00d7c134aa264366862a18302575d0fb98d116bc4b6ddebca3a5a7939f", "0d9029ad2c7e5cf4340823b2a87dc68c9e4ce3174c1e6efdee12c07d", "58aa56f772c0726f24c6b89e4ecdac24354b9e99caa3f6d3761402cd"],
  "1.3.36.3.3.2.8.1.1.7": ["brainpoolP256r1", "00a9fb57dba1eea9bc3e660a909d838d726e3bf623d52620282013481d1f6e5377", "7d5a0975fc2c3057eef67530417affe7fb8055c126dc5c6ce94a4b44f330b5d9", "26dc5c6ce94a4b44f330b5d9bbd77cbf958416295cf7e1ce6bccdc18ff8c07b6", "00a9fb57dba1eea9bc3e660a909d838d718c397aa3b561a6f7901e0e82974856a7", "8bd2aeb9cb7e57cb2c4b482ffc81b7afb9de27e1e3bd23c23a4453bd9ace3262", "547ef835c3dac4fd97f8461a14611dc9c27745132ded8e545c1d54c72f046997"],
  "1.3.36.3.3.2.8.1.1.9": ["brainpoolP320r1", "00d35e472036bc4fb7e13c785ed201e065f98fcfa6f6f40def4f92b9ec7893ec28fcd412b1f1b32e27", "3ee30b568fbab0f883ccebd46d3f3bb8a2a73513f5eb79da66190eb085ffa9f492f375a97d860eb4", "520883949dfdbc42d3ad198640688a6fe13f41349554b49acc31dccd884539816f5eb4ac8fb1f1a6", "00d35e472036bc4fb7e13c785ed201e065f98fcfa5b68f12a32d482ec7ee8658e98691555b44c59311", "43bd7e9afb53d8b85289bcc48ee5bfe6f20137d10a087eb6e7871e2a10a599c710af8d0d39e20611", "14fdd05545ec1cc8ab4093247f77275e0743ffed117182eaa9c77877aaac6ac7d35245d1692e8ee1"],
  "1.3.36.3.3.2.8.1.1.11": ["brainpoolP384r1", "008cb91e82a3386d280f5d6f7e50e641df152f7109ed5456b412b1da197fb71123acd3a729901d1a71874700133107ec53", "7bc382c63d8c150c3c72080ace05afa0c2bea28e4fb22787139165efba91f90f8aa5814a503ad4eb04a8c7dd22ce2826", "04a8c7dd22ce28268b39b55416f0447c2fb77de107dcd2a62e880ea53eeb62d57cb4390295dbc9943ab78696fa504c11", "008cb91e82a3386d280f5d6f7e50e641df152f7109ed5456b31f166e6cac0425a7cf3ab6af6b7fc3103b883202e9046565", "1d1c64f068cf45ffa2a63a81b7c13f6b8847a3e77ef14fe3db7fcafe0cbd10e8e826e03436d646aaef87b2e247d4af1e", "8abe1d7520f9c2a45cb1eb8e95cfd55262b70b29feec5864e19c054ff99129280e4646217791811142820341263c5315"],
  "1.3.36.3.3.2.8.1.1.13": ["brainpoolP512r1", "00aadd9db8dbe9c48b3fd4e6ae33c9fc07cb308db3b3c9d20ed6639cca703308717d4d9b009bc66842aecda12ae6a380e62881ff2f2d82c68528aa6056583a48f3", "7830a3318b603b89e2327145ac234cc594cbdd8d3df91610a83441caea9863bc2ded5d5aa8253aa10a2ef1c98b9ac8b57f1117a72bf2c7b9e7c1ac4d77fc94ca", "3df91610a83441caea9863bc2ded5d5aa8253aa10a2ef1c98b9ac8b57f1117a72bf2c7b9e7c1ac4d77fc94cadc083e67984050b75ebae5dd2809bd638016f723", "00aadd9db8dbe9c48b3fd4e6ae33c9fc07cb308db3b3c9d20ed6639cca70330870553e5c414ca92619418661197fac10471db1d381085ddaddb58796829ca90069", "81aee4bdd82ed9645a21322e9c4c6a9385ed9f70b5d916c1b43b62eef4d0098eff3b1f78e2d0d48d50d1687b93b97d5f7c6d5047406a5e688b352209bcb9f822", "7dde385d566332ecc0eabfa9cf7822fdf209f70024a57b1aa000c55b881f8111b2dcde494a5f485e5bca4bd88a2763aed1ca2b2fa8f0540678cd1e0f3ad80892"],
  "1.2.840.10045.3.1.7": ["prime256v1", "00ffffffff00000001000000000000000000000000ffffffffffffffffffffffff", "00ffffffff00000001000000000000000000000000fffffffffffffffffffffffc", "5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b", "00ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551", "6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296", "4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"],
  "1.3.132.0.33": ["secp224r1", "00ffffffffffffffffffffffffffffffff000000000000000000000001", "00fffffffffffffffffffffffffffffffefffffffffffffffffffffffe", "00b4050a850c04b3abf54132565044b0b7d7bfd8ba270b39432355ffb4", "00ffffffffffffffffffffffffffff16a2e0b8f03e13dd29455c5c2a3d", "b70e0cbd6bb4bf7f321390b94a03c1d356c21122343280d6115c1d21", "bd376388b5f723fb4c22dfe6cd4375a05a07476444d5819985007e34"],
  "1.3.132.0.34": ["secp384r1", "00fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffeffffffff0000000000000000ffffffff", "00fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffeffffffff0000000000000000fffffffc", "00b3312fa7e23ee7e4988e056be3f82d19181d9c6efe8141120314088f5013875ac656398d8a2ed19d2a85c8edd3ec2aef", "00ffffffffffffffffffffffffffffffffffffffffffffffffc7634d81f4372ddf581a0db248b0a77aecec196accc52973", "aa87ca22be8b05378eb1c71ef320ad746e1d3b628ba79b9859f741e082542a385502f25dbf55296c3a545e3872760ab7", "3617de4a96262c6f5d9e98bf9292dc29f8f41dbd289a147ce9da3113b5f0b8c00a60b1ce1d7e819d7a431d7c90ea0e5f"],
  "1.3.132.0.35": ["secp521r1", "01ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", "01fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffc", "51953eb9618e1c9a1f929a21a0b68540eea2da725b99b315f3b8b489918ef109e156193951ec7e937b1652c0bd3bb1bf073573df883d2c34f1ef451fd46b503f00", "01fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffa51868783bf2f966b7fcc0148f709a5d03bb5c9b8899c47aebb6fb71e91386409", "00c6858e06b70404e9cd9e3ecb662395b4429c648139053fb521f828af606b4d3dbaa14b5e77efe75928fe1dc127a2ffa8de3348b3c1856a429bf97e7e31c2e5bd66", "011839296a789a3bc0045c8a5fb42c7d1bd998f54449579b446817afbd17273e662c97ee72995ef42640c550b9013fad0761353c7086a272c24088be94769fd16650"]
};

// src.js
var hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
var big = (b) => BigInt("0x" + (hex(b) || "0"));
var cat = (...a) => {
  const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0));
  let p = 0;
  for (const x of a) {
    o.set(x, p);
    p += x.length;
  }
  return o;
};
var b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").replace(/[^A-Za-z0-9+/]/g, "")), (c) => c.charCodeAt(0));
var made = {};
function curveOf(oid2) {
  if (made[oid2]) return made[oid2];
  const q = CURVES[oid2];
  if (!q) return null;
  const [name, ...v] = q, [p, a, b, n, x, y] = v.map((x2) => BigInt("0x" + x2));
  return made[oid2] = { name, p, a, b, n, G: [x, y, 1n], bits: p.toString(2).length };
}
var mod = (a, m) => {
  const r = a % m;
  return r < 0n ? r + m : r;
};
var inv = (a, m) => {
  let x = mod(a, m), y = m, u = 1n, v = 0n;
  if (!x) throw Error("inverse");
  while (x !== 1n) {
    const q = y / x;
    [y, x] = [x, y - q * x];
    [v, u] = [u, v - q * u];
    if (!x) throw Error("inverse");
  }
  return mod(u, m);
};
function twice(c, [X, Y, Z]) {
  const { p } = c;
  if (!Z || !Y) return [0n, 1n, 0n];
  const Y2 = Y * Y % p, S = 4n * X * Y2 % p, Z2 = Z * Z % p, M = (3n * X * X + c.a * Z2 % p * Z2) % p, x = mod(M * M - 2n * S, p);
  return [x, mod(M * (S - x) - 8n * Y2 * Y2, p), 2n * Y * Z % p];
}
function plus(c, A, B) {
  const { p } = c;
  if (!A[2]) return B;
  if (!B[2]) return A;
  const za = A[2] * A[2] % p, zb = B[2] * B[2] % p, u = A[0] * zb % p, v = B[0] * za % p, s = A[1] * zb % p * B[2] % p, t = B[1] * za % p * A[2] % p;
  if (u === v) return s === t ? twice(c, A) : [0n, 1n, 0n];
  const h = mod(v - u, p), r = mod(t - s, p), h2 = h * h % p, h3 = h2 * h % p, w = u * h2 % p, x = mod(r * r - h3 - 2n * w, p);
  return [x, mod(r * (w - x) - s * h3, p), h * A[2] % p * B[2] % p];
}
function ecVerify(c, point, digest, r, s) {
  const { n, p } = c;
  if (r <= 0n || s <= 0n || r >= n || s >= n || point[0] !== 4) return false;
  const h = (point.length - 1) / 2, Q = [big(point.subarray(1, 1 + h)), big(point.subarray(1 + h)), 1n];
  if (mod(Q[1] * Q[1] - Q[0] * Q[0] * Q[0] - c.a * Q[0] - c.b, p)) return false;
  const nb = n.toString(2).length;
  let e = big(digest);
  if (digest.length * 8 > nb) e >>= BigInt(digest.length * 8 - nb);
  const w = inv(s, n), u = mod(e * w, n), v = mod(r * w, n), both = plus(c, c.G, Q);
  let R = [0n, 1n, 0n];
  for (let i = BigInt(nb); i-- > 0n; ) {
    R = twice(c, R);
    const k = (u >> i & 1n) + 2n * (v >> i & 1n);
    if (k) R = plus(c, R, k === 1n ? c.G : k === 2n ? Q : both);
  }
  if (!R[2]) return false;
  const z = inv(R[2], p);
  return mod(R[0] * (z * z % p), p) % n === r;
}
function der(b, at = 0) {
  const tag = b[at];
  let p = at + 1, len = b[p++];
  if (len === void 0) throw Error("der");
  if (len > 127) {
    let k = len & 127;
    if (!k || k > 4) throw Error("der");
    len = 0;
    while (k--) len = len * 256 + b[p++];
  }
  if (p + len > b.length) throw Error("der");
  return { tag, all: b.subarray(at, p + len), body: b.subarray(p, p + len), end: p + len };
}
var kids = (b) => {
  const o = [];
  let p = 0;
  while (p < b.length) {
    const x = der(b, p);
    o.push(x);
    p = x.end;
  }
  return o;
};
var oid = (b) => {
  const o = [Math.min(2, b[0] / 40 | 0)];
  o.push(b[0] - o[0] * 40);
  let v = 0;
  for (const x of b.subarray(1)) {
    v = v * 128 + (x & 127);
    if (x < 128) {
      o.push(v);
      v = 0;
    }
  }
  return o.join(".");
};
var time = (t) => {
  const s = String.fromCharCode(...t.body), y = t.tag === 23 ? (+s.slice(0, 2) < 50 ? "20" : "19") + s.slice(0, 2) : s.slice(0, 4), r = s.slice(t.tag === 23 ? 2 : 4);
  return Date.UTC(+y, +r.slice(0, 2) - 1, +r.slice(2, 4), +r.slice(4, 6), +r.slice(6, 8));
};
var names = (b) => {
  const o = {};
  for (const set of kids(b)) for (const a of kids(set.body)) {
    const [k, v] = kids(a.body);
    o[{ "2.5.4.6": "C", "2.5.4.3": "CN", "2.5.4.10": "O", "2.5.4.11": "OU" }[oid(k.body)] || oid(k.body)] = new TextDecoder().decode(v.body);
  }
  return o;
};
function cert(raw2) {
  const [tbs, alg, sig] = kids(der(raw2).body);
  let t = kids(tbs.body);
  if (t[0].tag === 160) t = t.slice(1);
  const [serial, , issuer, valid, subject, spki] = t, [ka, kb] = kids(spki.body), [ko, kp] = kids(ka.body), key = { oid: oid(ko.body), bits: kb.body.subarray(1) }, val = kids(valid.body);
  if (key.oid === "1.2.840.10045.2.1") {
    if (kp.tag === 6) key.curve = oid(kp.body);
    else {
      const p = big(kids(kids(kp.body)[1].body)[1].body);
      key.curve = Object.keys(CURVES).find((k) => BigInt("0x" + CURVES[k][1]) === p);
    }
  } else {
    const [n, e] = kids(der(key.bits).body);
    key.n = big(n.body);
    key.e = big(e.body);
  }
  const ext = {};
  for (const x of t) if (x.tag === 163) for (const y of kids(der(x.body).body)) {
    const z = kids(y.body);
    ext[oid(z[0].body)] = z.at(-1).body;
  }
  let ski = "", aki = "";
  try {
    ski = hex(der(ext["2.5.29.14"]).body);
  } catch {
  }
  try {
    aki = hex(kids(der(ext["2.5.29.35"]).body).find((x) => x.tag === 128).body);
  } catch {
  }
  return { raw: raw2, tbs: tbs.all, alg, sig: sig.body.subarray(1), serial: hex(serial.body).replace(/^0+/, ""), issuer: names(issuer.body), subject: names(subject.body), iraw: hex(issuer.all), sraw: hex(subject.all), from: time(val[0]), to: time(val[1]), key, ski, aki };
}
var HASH = { "1.3.14.3.2.26": sha1, "2.16.840.1.101.3.4.2.1": sha256, "2.16.840.1.101.3.4.2.2": sha384, "2.16.840.1.101.3.4.2.3": sha512, "2.16.840.1.101.3.4.2.4": sha224 };
var SIGALG = { "1.2.840.10045.4.1": sha1, "1.2.840.10045.4.3.1": sha224, "1.2.840.10045.4.3.2": sha256, "1.2.840.10045.4.3.3": sha384, "1.2.840.10045.4.3.4": sha512, "1.2.840.113549.1.1.5": sha1, "1.2.840.113549.1.1.14": sha224, "1.2.840.113549.1.1.11": sha256, "1.2.840.113549.1.1.12": sha384, "1.2.840.113549.1.1.13": sha512 };
var pow = (b, e, m) => {
  let r = 1n;
  b %= m;
  while (e) {
    if (e & 1n) r = r * b % m;
    b = b * b % m;
    e >>= 1n;
  }
  return r;
};
function rsaVerify(key, msg, sig, h, pss, salt) {
  const bits = key.n.toString(2).length, k = Math.ceil(bits / 8), em = Uint8Array.from(pow(big(sig), key.e, key.n).toString(16).padStart(k * 2, "0").match(/../g), (x) => parseInt(x, 16)), d = h(msg), hl = d.length;
  if (!pss) {
    let p = 2;
    if (em[0] || em[1] !== 1) return false;
    while (em[p] === 255) p++;
    if (em[p++] || p < 11) return false;
    try {
      const [a, v] = kids(der(em.subarray(p)).body);
      return HASH[oid(kids(a.body)[0].body)] === h && hex(v.body) === hex(d) && der(em.subarray(p)).end === k - p;
    } catch {
      return false;
    }
  }
  const mb = bits - 1, el = Math.ceil(mb / 8), E = em.subarray(k - el);
  if (E[el - 1] !== 188) return false;
  const db = E.slice(0, el - hl - 1), H = E.subarray(el - hl - 1, el - 1);
  let mask = new Uint8Array(0);
  for (let i = 0; mask.length < db.length; i++) mask = cat(mask, h(cat(H, new Uint8Array([i >>> 24, i >>> 16 & 255, i >>> 8 & 255, i & 255]))));
  for (let i = 0; i < db.length; i++) db[i] ^= mask[i];
  db[0] &= 255 >> 8 * el - mb;
  const s = db.indexOf(1);
  if (s < 0 || db.subarray(0, s).some((x) => x)) return false;
  const S = db.subarray(s + 1);
  return (salt === void 0 || S.length === salt) && hex(h(cat(new Uint8Array(8), d, S))) === hex(H);
}
function signedBy(c, ca) {
  try {
    const [a, prm] = kids(c.alg.body), id = oid(a.body);
    if (ca.key.curve) {
      const h = SIGALG[id], cv = curveOf(ca.key.curve), [r, s] = kids(der(c.sig).body);
      return !!h && !!cv && ecVerify(cv, ca.key.bits, h(c.tbs), big(r.body), big(s.body));
    }
    if (id === "1.2.840.113549.1.1.10") {
      let h = sha1, salt = 20;
      for (const x of kids(prm.body)) {
        if (x.tag === 160) h = HASH[oid(kids(der(x.body).body)[0].body)];
        if (x.tag === 162) salt = Number(big(der(x.body).body));
      }
      return rsaVerify(ca.key, c.tbs, c.sig, h, true, salt);
    }
    return !!SIGALG[id] && rsaVerify(ca.key, c.tbs, c.sig, SIGALG[id], false);
  } catch {
    return false;
  }
}
var roots = [];
var mine = [];
var OFFICIAL = /* @__PURE__ */ new Map([["cae96fd31c89acb5197a8784cfb462e8d301b2471a232624cdc16ba1e719470f", "arrival attestation"], ["3fc234fa1f341b1d3375312dc4b628b803f9180236a9b91e6d052710fb31af9c", "arrival attestation"], ["1919ce115a63d35d2672adc673f79ccd8bc804cac122a2bc915e74b109a5ee40", "arrival attestation"], ["67259eda64d55f685e240e8a216cd29b8477ae8a254f4418be495ff6e48f13ad", "visa"], ["830e3ac2aa5c026f648e9c9fbf76af8094a80abdd03a120f3217fbfd300fa87d", "visa"], ["41051d023d012dadaed6c07c77cd5549ae9bca67cda07881a18a85adc1a213da", "visa"], ["089796a828c035d024c6df9678a673109f5352383751f2d568c08c83a84ed114", "visa"], ["1107cc3978259d5765b80d1beb4349c6ee6ae43458c10409f450764a48409c83", "visa"], ["ea416b266ae44dc3081a7b8a034bac9021ac6db10947f6885b35dc8b6d355fed", "address sticker"], ["270e034c0f76049ae968a4c6174c1b2b2c1033f3826cae8a4680da2521113b47", "address sticker"], ["2f2a55b0e3ef8e4c46e414d51e765fef315d323475de4f19cd0c88f8e2d80762", "address sticker"], ["36207701ed36e944602b3b9cf676d5abda23c11e9efc8998bd19ae4d0ebc8c94", "address sticker"], ["cd28ed13cee470dd3121555 6e1464073b8d056ab1071b6907e362d2bc32c7870".replace(" ", ""), "address sticker"]]);
function setRoots(bytes) {
  roots = [];
  let p = 0;
  while (p + 3 < bytes.length) {
    const n = bytes[p] * 65536 + bytes[p + 1] * 256 + bytes[p + 2];
    try {
      roots.push(cert(bytes.subarray(p + 3, p + 3 + n)));
    } catch {
    }
    p += 3 + n;
  }
  return roots.length;
}
var selfSigned = (c) => c.iraw === c.sraw && signedBy(c, c);
async function readCerts(bytes) {
  const out = /* @__PURE__ */ new Map(), put = (b) => {
    try {
      const c = cert(b);
      if (c.key.bits.length > 20) {
        out.set(hex(sha256(b)), c);
        return true;
      }
    } catch {
    }
    return false;
  };
  const walk = (b, depth) => {
    if (depth > 9) return;
    let p = 0;
    while (p < b.length) {
      let x;
      try {
        x = der(b, p);
      } catch {
        return;
      }
      p = x.end;
      if (x.tag === 48 && x.all.length > 250 && put(x.all.slice())) continue;
      if (x.tag & 32 || x.tag === 4 && x.body.length > 250) walk(x.body, depth + 1);
    }
  };
  const text = () => new TextDecoder("latin1").decode(bytes);
  if (bytes[0] === 80 && bytes[1] === 75) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    let e = bytes.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 101010256) e--;
    if (e < 0) return [];
    let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i--; ) {
      const m = v.getUint16(p + 10, true), z = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
      let d = bytes.subarray(s, s + z);
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      if (m === 8) d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      if (d.length > 100) for (const c of await readCerts(d)) out.set(hex(sha256(c.raw)), c);
    }
  } else if (bytes[0] === 48) walk(bytes, 0);
  else {
    const t = text();
    for (const m of t.matchAll(/-----BEGIN [A-Z0-9 ]+-----([^-]+)-----END/g)) walk(b64(m[1]), 0);
    if (/^dn:/m.test(t)) for (const m of t.replace(/\r?\n /g, "").matchAll(/(?:MasterListContent|userCertificate;binary)::\s*(\S+)/g)) walk(b64(m[1]), 0);
    else if (!out.size && /^[A-Za-z0-9+/=\s]+$/.test(t)) walk(b64(t), 0);
  }
  return [...out.values()];
}
var addCerts = (list) => {
  for (const c of list) if (!mine.some((m) => hex(m.raw) === hex(c.raw))) mine.push(c);
  return mine.length;
};
var parse = (raw2) => cert(raw2);
var describe = (c) => ({ name: [c.subject.C, c.subject.CN || c.subject.O].filter(Boolean).join(" "), serial: c.serial, to: c.to });
var count = () => roots.length;
function standing(c, when) {
  const known = OFFICIAL.get(hex(sha256(c.raw))), over = when && (when < c.from - 864e5 || when > c.to + 864e5) ? " It was not valid on the day of signing." : "";
  if (known) return { trusted: !over, by: `Listed by the German BSI as a signer (${known}).` + over };
  const C = (c.issuer.C || "").toUpperCase();
  const ca = roots.concat(mine.filter((m) => m !== c && selfSigned(m))).find((r) => r !== c && (r.sraw === c.iraw || c.aki && r.ski === c.aki || (r.subject.C || "").toUpperCase() === C) && signedBy(c, r));
  if (ca) return roots.includes(ca) ? { trusted: !over, by: `Certified by the root authority of ${C} (${ca.subject.CN || ca.subject.O}).` + over } : { trusted: false, by: `Certified by ${ca.subject.CN}, a root you added yourself.` + over };
  return { trusted: false, by: "The signer certificate was added by hand and no known country root vouches for it." + over };
}
var verdict = (ok, c, when) => {
  if (!ok) return { state: "bad", text: "WRONG. The content was changed or the seal is forged." };
  const s = standing(c, when);
  return s.trusted ? { state: "ok", text: "Genuine. The signature is correct. " + s.by } : { state: "half", text: "The signature is correct, but the signer is not confirmed. " + s.by };
};
var NOCERT = (ref) => ({ state: "none", text: `Not checked: the certificate of signer ${ref} is missing. Add it under Options.` });
var digestFor = (bits) => bits <= 224 ? sha224 : bits <= 256 ? sha256 : bits <= 384 ? sha384 : sha512;
function raw(c, data, sig) {
  const cv = curveOf(c.key.curve);
  if (!cv) return null;
  const h = sig.length / 2;
  return ecVerify(cv, c.key.bits, digestFor(cv.bits)(data), big(sig.subarray(0, h)), big(sig.subarray(h)));
}
var all = () => mine.concat(roots);
function vds(data, sig, signer, ref, when) {
  const s = ref.toLowerCase().replace(/^0+/, ""), hit = all().filter((c) => c.key.curve && c.serial === s && ((c.subject.C || "") + (c.subject.CN || "")).toUpperCase() === signer.toUpperCase());
  if (!hit.length) return NOCERT(signer + " " + ref);
  const good = hit.find((c) => raw(c, data, sig));
  return verdict(!!good, good || hit[0], when);
}
function idb(data, sig, ref, own, when) {
  let c = null;
  try {
    if (own) c = cert(own);
  } catch {
  }
  if (c && hex(sha1(c.raw).slice(-5)) !== ref) c = null;
  c ||= all().find((x) => hex(sha1(x.raw).slice(-5)) === ref);
  if (!c?.key.curve) return NOCERT(ref);
  return verdict(raw(c, data, sig), c, when);
}
var canon = (v) => Array.isArray(v) ? "[" + v.map(canon).join() + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join() + "}" : JSON.stringify(v);
function nc(j) {
  const s = j.sig || {}, when = Date.parse(j.data?.hdr?.dt || j.data?.msg?.iat || "") || 0;
  if (!s.sigvl && !s.sigVl) return { state: "none", text: "This seal has no signature." };
  let c = null;
  try {
    if (s.cer) c = cert(b64(s.cer));
  } catch {
  }
  c ||= null;
  if (!c && s.cid) c = all().find((x) => hex(sha256(x.raw)).endsWith(String(s.cid).toLowerCase())) || null;
  if (!c?.key.curve) return NOCERT("in this seal");
  const v = verdict(raw(c, new TextEncoder().encode(canon(j.data)), b64(s.sigvl || s.sigVl)), c, when);
  if (v.state === "half") v.text = v.text.replace("The signer certificate was added by hand and no", "The certificate comes with the seal, but no");
  return v;
}
export {
  addCerts,
  count,
  describe,
  idb,
  nc,
  parse,
  readCerts,
  setRoots,
  vds
};
/*! Bundled license information:

@noble/hashes/esm/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)
*/
